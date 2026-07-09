import { NextResponse } from 'next/server';
import { createPendingDonation, completeDonation, isSimulationEnabled } from '@/lib/db';
import crypto from 'crypto';

// Local database fallback seeds
const THAI_NAMES = [
  "นนท์", "ครูมีนา", "ผู้กองท็อป", "แอนนา", "หมอเก่ง", "น้ำหวาน", "พีท", "ณัฐชา",
  "เบียร์", "ปองพล", "อิงดาว", "โบว์ วิชุดา", "กิตติพงษ์", "แอม", "มิกซ์", "K. Wittawat",
  "Piyabutr", "น้องออม", "ป้าจง", "พี่เสก", "ดนัย", "เกศรา", "สมชาย", "Chayanon",
  "วิภา", "วรุตม์", "เจมส์", "ตั้ม", "มายด์", "เนย", "Anonymous", "Anonymous"
];

const MESSAGES = [
  "ฟังเรื่อง Flow State แล้วตาสว่างเลยครับ นำมาใช้กับการทำงานมีสมาธิขึ้นมาก",
  "จิตวิทยาขั้นสูงในคลิปช่วยให้ผมเข้าใจคนรอบข้างมากขึ้นเยอะเลย ขอบคุณครับ",
  "ชอบเนื้อหาแนวคิดดึงดูดความสำเร็จมากครับ ช่วยปลุกพลังใจในการทำงานได้ดีมาก",
  "ดูคลิปของคุณมาเกือบครึ่งปี Mindset ผมเปลี่ยนไปเยอะมาก ชีวิตดีขึ้นจริงๆ ครับ",
  "จิตวิทยาการวิเคราะห์คนคลิปล่าสุดดีมากครับ เอาไปปรับใช้ในที่ทำงานได้จริง",
  "ขอบคุณที่ทำคลิปดีๆ แบบนี้ออกมาแบ่งปันความรู้นะครับ เป็นกำลังใจให้ทีมงาน",
  "ขอบคุณสำหรับเรื่องจิตวิทยาการจูงใจคนครับ เข้าใจง่ายและนำมาประยุกต์ใช้ได้ทันที",
  "ฟังทุกเช้าเลยครับ ช่วยเซตสมองให้พร้อมสู้กับงานและมีทัศนคติที่ดีขึ้นมาก",
  "เรื่อง Sixth Sense และ intuition อธิบายได้มีเหตุผลและเข้าใจง่ายมากครับชอบๆ",
  "ชอบสไตล์การวิเคราะห์จิตวิทยาการแสดงออกและภาษากายครับ ละเอียดมาก",
  "ฟังแล้วตระหนักรู้ในตัวเอง (Self-awareness) ได้เยอะขึ้นมากครับ ขอบคุณมากๆ ครับ",
  "ความรู้จิตวิทยาเรื่องการดึงดูดของจักรวาลทำให้มองเป้าหมายชัดเจนขึ้นเยอะเลยค่ะ",
  "เนื้อหา Sigma personality วิเคราะห์ได้ตรงจุดมาก ทำให้เข้าใจพฤติกรรมคนแบบนี้เลย",
  "สุดยอดช่องพัฒนาตนเองอันดับหนึ่งในใจเลยครับ ขอให้ผลิตผลงานดีๆ ต่อไปนะครับ",
  "โอนเงินเพื่อสนับสนุนค่ากาแฟและช่องจิตวิทยาดีๆ แบบนี้นะครับ ติดตามทุกคลิป",
  "ฟังแล้วมีสมาธิและปรับพลังงานภายในตัวเราให้คิดบวกขึ้นเยอะเลย ขอบคุณมากค่ะ"
];

// Weighted amount generator
function generateWeightedAmount() {
  const rand = Math.random() * 100;
  if (rand < 70) return 99;      // 70%
  if (rand < 90) return 199;     // 20%
  if (rand < 97) return 499;     // 7%
  if (rand < 99) return 999;     // 2%
  return Math.random() > 0.5 ? 1999 : 4999; // 1%
}

export async function GET() {
  try {
    // Check if simulation is enabled
    const enabled = await isSimulationEnabled();
    if (!enabled) {
      return NextResponse.json({
        success: false,
        error: 'Simulation is currently disabled',
        simulationEnabled: false,
      }, { status: 403 });
    }

    // Generate donor name and message
    const name = THAI_NAMES[Math.floor(Math.random() * THAI_NAMES.length)];
    const message = Math.random() > 0.15 
      ? MESSAGES[Math.floor(Math.random() * MESSAGES.length)] 
      : "";
    const amount = generateWeightedAmount();
    const isAnon = name === 'Anonymous';

    const donationId = crypto.randomUUID();
    const sessionId = `sim_${crypto.randomBytes(8).toString('hex')}`;

    // Create a pending donation with source: 'simulation'
    await createPendingDonation({
      id: donationId,
      donor_name: name,
      amount,
      message,
      avatar_url: '',
      is_anonymous: isAnon,
      stripe_session_id: sessionId,
      source: 'simulation',
    });

    // Mark as completed immediately
    const donation = await completeDonation(sessionId);

    return NextResponse.json({
      success: true,
      trigger: "manual_simulation",
      source: "simulation",
      donation: {
        id: donation?.id,
        name: donation?.is_anonymous ? 'ผู้สนับสนุนนิรนาม' : donation?.donor_name,
        amount: donation?.amount,
        message: donation?.message,
        source: donation?.source,
        created_at: donation?.created_at
      }
    });
  } catch (error) {
    console.error('Trigger Fake Donation Error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
