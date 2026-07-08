import { NextRequest, NextResponse } from 'next/server';
import { createPendingDonation, getDonationBySessionId, completeDonation } from '@/lib/db';
import crypto from 'crypto';
import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
let stripe: Stripe | null = null;

if (stripeSecretKey) {
  stripe = new Stripe(stripeSecretKey, {
    apiVersion: '2024-12-18.accredited' as any, // fallback or omit
  });
}

export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get('session_id');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'Missing session_id' },
        { status: 400 }
      );
    }

    const donation = await getDonationBySessionId(sessionId);

    if (!donation) {
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      );
    }

    // Auto-verify with Stripe on success redirection
    if (donation.status === 'pending' && stripe && !sessionId.startsWith('mock_')) {
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.payment_status === 'paid') {
          await completeDonation(sessionId);
          donation.status = 'completed';
        }
      } catch (stripeErr) {
        console.error('Failed to auto-verify Stripe session:', stripeErr);
      }
    }

    return NextResponse.json({
      success: true,
      donation,
    });
  } catch (error) {
    console.error('Get Session API Error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { donor_name, amount, message, avatar_url, is_anonymous } = await req.json();

    if (!donor_name || !amount || isNaN(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'ข้อมูลไม่ครบถ้วน หรือจำนวนเงินไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    const donationId = crypto.randomUUID();
    const origin = req.nextUrl.origin;

    // 1. If Stripe is configured
    if (stripe) {
      try {
        const session = await stripe.checkout.sessions.create({
          payment_method_types: ['card', 'promptpay'],
          line_items: [
            {
              price_data: {
                currency: 'thb',
                product_data: {
                  name: 'บริจาคสนับสนุนผู้สร้างสรรค์ (Donation Support)',
                  description: message ? `ข้อความ: "${message}"` : 'ขอบพระคุณสำหรับการสนับสนุนของคุณ!',
                },
                unit_amount: Math.round(amount * 100), // Stripe accepts amount in Satangs (cents) for THB
              },
              quantity: 1,
            },
          ],
          mode: 'payment',
          success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/`,
          metadata: {
            donation_id: donationId,
          },
        });

        // Save pending donation
        await createPendingDonation({
          id: donationId,
          donor_name,
          amount,
          message: message || '',
          avatar_url: avatar_url || '',
          is_anonymous: !!is_anonymous,
          stripe_session_id: session.id,
        });

        return NextResponse.json({
          success: true,
          url: session.url,
          stripe_active: true,
        });
      } catch (stripeError: any) {
        console.error('Stripe Session Creation Error:', stripeError);
        // Fallback to mock session if Stripe fails to initialize properly
      }
    }

    // 2. Mock Flow (If Stripe is not configured or fails)
    const mockSessionId = `mock_sess_${crypto.randomBytes(16).toString('hex')}`;
    
    await createPendingDonation({
      id: donationId,
      donor_name,
      amount,
      message: message || '',
      avatar_url: avatar_url || '',
      is_anonymous: !!is_anonymous,
      stripe_session_id: mockSessionId,
    });

    const mockCheckoutUrl = `/checkout/mock?session_id=${mockSessionId}`;

    return NextResponse.json({
      success: true,
      url: mockCheckoutUrl,
      stripe_active: false,
    });
  } catch (error) {
    console.error('Checkout Session API Error:', error);
    return NextResponse.json(
      { success: false, error: 'เกิดข้อผิดพลาดในการประมวลผลข้อมูล' },
      { status: 500 }
    );
  }
}
