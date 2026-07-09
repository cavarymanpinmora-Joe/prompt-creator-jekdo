import { NextRequest, NextResponse } from 'next/server';
import { createPendingDonation, getDonationBySessionId, completeDonation, type Donation } from '@/lib/db';
import crypto from 'crypto';
import Stripe from 'stripe';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
let stripe: Stripe | null = null;

if (stripeSecretKey) {
  stripe = new Stripe(stripeSecretKey);
}

function truncateMetadataValue(value: string, maxLength = 450) {
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}

function donationFromStripeSession(session: Stripe.Checkout.Session): Donation {
  const metadata = session.metadata || {};
  const metadataAmount = metadata.amount ? Number(metadata.amount) : NaN;
  const amount = Number.isFinite(metadataAmount)
    ? metadataAmount
    : (session.amount_total || 0) / 100;

  return {
    id: metadata.donation_id || crypto.randomUUID(),
    donor_name: metadata.donor_name || 'Anonymous',
    amount,
    message: metadata.message || '',
    avatar_url: metadata.avatar_url || '',
    is_anonymous: metadata.is_anonymous === 'true',
    status: session.payment_status === 'paid' ? 'completed' : 'pending',
    stripe_session_id: session.id,
    created_at: session.created ? new Date(session.created * 1000).toISOString() : new Date().toISOString(),
    source: 'stripe',
  };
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

    let donation: Donation | null = null;
    try {
      donation = await getDonationBySessionId(sessionId);
    } catch (storageError) {
      console.error('Donation lookup failed; continuing with Stripe session retrieval:', storageError);
    }

    if (!donation) {
      if (stripe && !sessionId.startsWith('mock_')) {
        try {
          const session = await stripe.checkout.sessions.retrieve(sessionId);
          donation = donationFromStripeSession(session);

          if (session.payment_status === 'paid') {
            try {
              await createPendingDonation(donation);
              await completeDonation(sessionId);
            } catch (storageError) {
              console.error('Unable to persist Stripe donation after retrieval:', storageError);
            }
          }
        } catch (stripeErr) {
          console.error('Failed to retrieve Stripe session:', stripeErr);
        }
      }

      if (!donation) {
        return NextResponse.json(
          { success: false, error: 'Session not found' },
          { status: 404 }
        );
      }
    }

    // Auto-verify with Stripe on success redirection
    if (donation.status === 'pending' && stripe && !sessionId.startsWith('mock_')) {
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.payment_status === 'paid') {
          try {
            await completeDonation(sessionId);
          } catch (storageError) {
            console.error('Unable to mark donation as completed in storage:', storageError);
          }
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
            donor_name: truncateMetadataValue(donor_name),
            amount: String(amount),
            message: truncateMetadataValue(message || ''),
            avatar_url: '',
            is_anonymous: String(!!is_anonymous),
          },
        });

        // Save pending donation
        try {
          await createPendingDonation({
            id: donationId,
            donor_name,
            amount,
            message: message || '',
            avatar_url: avatar_url || '',
            is_anonymous: !!is_anonymous,
            stripe_session_id: session.id,
            source: 'stripe',
          });
        } catch (storageError) {
          console.error('Unable to save pending donation; continuing to Stripe checkout:', storageError);
        }

        return NextResponse.json({
          success: true,
          url: session.url,
          stripe_active: true,
        });
      } catch (stripeError: unknown) {
        console.error('Stripe Session Creation Error:', stripeError);
        // Fallback to mock session if Stripe fails to initialize properly
      }
    }

    // 2. Mock Flow (If Stripe is not configured or fails)
    const mockSessionId = `mock_sess_${crypto.randomBytes(16).toString('hex')}`;
    
    try {
      await createPendingDonation({
        id: donationId,
        donor_name,
        amount,
        message: message || '',
        avatar_url: avatar_url || '',
        is_anonymous: !!is_anonymous,
        stripe_session_id: mockSessionId,
        source: 'stripe',
      });
    } catch (storageError) {
      console.error('Unable to save mock pending donation:', storageError);
      return NextResponse.json(
        { success: false, error: 'Storage is not available for mock checkout' },
        { status: 503 }
      );
    }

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
