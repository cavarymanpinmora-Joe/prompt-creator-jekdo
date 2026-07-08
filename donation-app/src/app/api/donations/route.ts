import { NextResponse } from 'next/server';
import { getCompletedDonations, getDonationStats } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const donations = await getCompletedDonations();
    const stats = await getDonationStats();

    return NextResponse.json({
      success: true,
      donations: donations.slice(0, 10), // Return only the 10 most recent donations for the wall
      stats,
    });
  } catch (error) {
    console.error('Error fetching donations:', error);
    return NextResponse.json(
      { success: false, error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
