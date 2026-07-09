import { NextRequest, NextResponse } from 'next/server';
import { completeDonation } from '@/lib/db';
import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey)
  : null;

export async function POST(req: NextRequest) {
  if (!stripe || !webhookSecret) {
    console.warn('Stripe or Webhook Secret is not configured. Webhook request skipped.');
    return NextResponse.json(
      { success: false, error: 'Stripe webhook is not active' },
      { status: 400 }
    );
  }

  try {
    const rawBody = await req.text();
    const signature = req.headers.get('stripe-signature');

    if (!signature) {
      return NextResponse.json(
        { success: false, error: 'Missing stripe-signature header' },
        { status: 400 }
      );
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown webhook error';
      console.error('Webhook signature verification failed:', message);
      return NextResponse.json(
        { success: false, error: 'Webhook signature verification failed' },
        { status: 400 }
      );
    }

    // Handle the checkout.session.completed event
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      
      console.log(`Payment received for session: ${session.id}`);
      
      try {
        // Update status in Redis. Stripe delivery should still be acknowledged if analytics storage fails.
        const completedRecord = await completeDonation(session.id);
        if (completedRecord) {
          console.log(`Donation ${completedRecord.id} successfully marked as completed.`);
        } else {
          console.warn(`No donation record found for session: ${session.id}`);
        }
      } catch (storageError) {
        console.error('Unable to persist completed Stripe donation:', storageError);
      }
    }

    return NextResponse.json({ success: true, received: true });
  } catch (error) {
    console.error('Stripe Webhook Handler Error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
