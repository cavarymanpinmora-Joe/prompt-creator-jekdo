import { NextRequest, NextResponse } from 'next/server';
import { completeDonation, getDonationBySessionId } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { session_id } = await req.json();

    if (!session_id) {
      return NextResponse.json(
        { success: false, error: 'ข้อมูลเซสชันไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    // Only allow simulating payment for mock sessions
    if (!session_id.startsWith('mock_sess_')) {
      return NextResponse.json(
        { success: false, error: 'ระบบไม่อนุญาตให้ใช้จำลองการจ่ายเงินกับเซสชันจริงของ Stripe' },
        { status: 400 }
      );
    }

    const donation = await getDonationBySessionId(session_id);
    if (!donation) {
      return NextResponse.json(
        { success: false, error: 'ไม่พบรายการบริจาคที่ตรงกับเซสชันนี้' },
        { status: 404 }
      );
    }

    // Complete the donation
    await completeDonation(session_id);

    return NextResponse.json({
      success: true,
      message: 'จำลองการชำระเงินพร้อมเพย์/บัตรเครดิตสำเร็จ!',
      donation: {
        donor_name: donation.donor_name,
        amount: donation.amount,
        message: donation.message
      }
    });
  } catch (error) {
    console.error('Simulate Payment Error:', error);
    return NextResponse.json(
      { success: false, error: 'เกิดข้อผิดพลาดในการจำลองการชำระเงิน' },
      { status: 500 }
    );
  }
}
