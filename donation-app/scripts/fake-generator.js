/* eslint-disable @typescript-eslint/no-require-imports */
const crypto = require('crypto');
const { createClient } = require('redis');

const DB_KEY = 'genius_king_donations';
let redisClient = null;

async function getRedisClient() {
  if (!process.env.REDIS_URL) {
    throw new Error('REDIS_URL is not configured');
  }

  if (redisClient?.isOpen) {
    return redisClient;
  }

  redisClient = createClient({ url: process.env.REDIS_URL });
  redisClient.on('error', (error) => {
    console.error('[Redis] Client error:', error);
  });
  await redisClient.connect();
  return redisClient;
}

// Configuration
const CONFIG = {
  minIntervalMinutes: 45,
  maxIntervalMinutes: 180,
  testIntervalSeconds: 15, // Delay when running in --test mode
  silenceStartHour: 1, // 1:00 AM
  silenceEndHour: 5,   // 5:00 AM
};

// Built-in pool of realistic Thai names (for fallback)
const THAI_NAMES = [
  "นนท์", "ครูมีนา", "ผู้กองท็อป", "แอนนา", "หมอเก่ง", "น้ำหวาน", "พีท", "ณัฐชา",
  "เบียร์", "ปองพล", "อิงดาว", "โบว์ วิชุดา", "กิตติพงษ์", "แอม", "มิกซ์", "K. Wittawat",
  "Piyabutr", "น้องออม", "ป้าจง", "พี่เสก", "ดนัย", "เกศรา", "สมชาย", "Chayanon",
  "วิภา", "วรุตม์", "เจมส์", "ตั้ม", "มายด์", "เนย", "Anonymous", "Anonymous", "Anonymous"
];

// Built-in pool of realistic self-improvement/psychology comments (for fallback)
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

// Helper to write completed donation to Redis
async function insertFakeDonation(donation) {
  try {
    const client = await getRedisClient();
    let db = { donations: [] };
    const fileData = await client.get(DB_KEY);
    if (fileData) {
      db = JSON.parse(fileData);
    }

    db.donations.push(donation);
    await client.set(DB_KEY, JSON.stringify(db));
    console.log(`[Success] Inserted fake donation: ${donation.donor_name} - ฿${donation.amount} ("${donation.message}")`);
  } catch (error) {
    console.error('[Error] Failed to insert fake donation:', error);
  }
}

// Generate Name and Message using Gemini API if key is present, otherwise fallback
async function generateDonorData() {
  const geminiKey = process.env.GEMINI_API_KEY;

  if (geminiKey) {
    try {
      console.log("[Gemini] Requesting dynamic donor data from Gemini API...");
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`;
      
      const payload = {
        contents: [{
          parts: [{
            text: 'คุณคือผู้ช่วยระบบจำลองข้อมูลผู้สนับสนุนสำหรับช่อง The Genius King (ช่องเกี่ยวกับการวิเคราะห์จิตวิทยาขั้นสูง การพัฒนาความคิด ปรับ Mindset และดึงดูดความสำเร็จ) กรุณาสุ่มสร้างข้อมูลผู้บริจาคชาวไทยมา 1 คน ในรูปแบบ JSON วัตถุเดียว (Single JSON object) ที่มีฟิลด์ดังนี้:\n- name: ชื่อเล่นภาษาไทยหรือชื่อสมมุติทั่วไปภาษาไทย/อังกฤษ (เช่น "น้องนนท์", "แอนนา", "วิภา", "ครูท็อป", "Anonymous")\n- message: ข้อความสั้นๆ เขียนสนับสนุน ชื่นชมเนื้อหาเรื่องจิตวิทยาขั้นสูง, จิตวิทยาอ่านคน, กฎแรงดึงดูด หรือขอบคุณที่เปลี่ยน Mindset (ภาษาไทยดูจริงใจ สั้นกระชับไม่เกิน 1 ประโยค เช่น "ฟังเรื่องจิตวิทยาอ่านคนแล้วเอาไปใช้ได้จริงครับ", "ชอบคลิปปรับพลังงานมากค่ะ", "ขอบคุณสำหรับข้อคิดพัฒนาชีวิตค่ะ")\n\nตอบกลับเป็นข้อมูล JSON แท้ๆ เท่านั้น ห้ามเขียนคำอธิบายหรือใส่ markdown block (```json) ใดๆ ทั้งสิ้น'
          }]
        }]
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const resData = await response.json();
        const rawText = resData.candidates[0].content.parts[0].text.trim();
        // Extract JSON block if Gemini returned markdown anyway
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        const cleanJson = jsonMatch ? jsonMatch[0] : rawText;
        const parsed = JSON.parse(cleanJson);
        if (parsed.name && parsed.message) {
          return {
            name: parsed.name,
            message: parsed.message
          };
        }
      } else {
        console.warn("[Gemini] API returned error, falling back to local database...");
      }
    } catch (err) {
      console.warn("[Gemini] Error calling API, falling back to local database:", err.message);
    }
  }

  // Fallback: Random selection from local pool
  const name = THAI_NAMES[Math.floor(Math.random() * THAI_NAMES.length)];
  const message = Math.random() > 0.15 
    ? MESSAGES[Math.floor(Math.random() * MESSAGES.length)] 
    : ""; // 15% chance of no message
  return { name, message };
}

// Determine amount based on weighted probabilities
function generateWeightedAmount() {
  const rand = Math.random() * 100;
  
  if (rand < 70) {
    return 99; // 70% chance
  } else if (rand < 90) {
    return 199; // 20% chance
  } else if (rand < 97) {
    return 499; // 7% chance
  } else if (rand < 99) {
    return 999; // 2% chance
  } else {
    // 1% chance for elite donations
    return Math.random() > 0.5 ? 1999 : 4999;
  }
}

// Single cycle execution
async function runCycle(isTestMode) {
  // Check Time-window Silencer if NOT in test mode
  if (!isTestMode) {
    const localHour = new Date().getHours();
    if (localHour >= CONFIG.silenceStartHour && localHour <= CONFIG.silenceEndHour) {
      // 90% chance to sleep during silence window (1:00 AM - 5:00 AM)
      if (Math.random() < 0.9) {
        console.log(`[Silencer] Currently ${localHour}:00 - Entering deep sleep window. Skipping donation generation.`);
        return;
      }
    }
  }

  const donor = await generateDonorData();
  const amount = generateWeightedAmount();
  const donationId = crypto.randomUUID();

  const isAnon = donor.name === 'Anonymous';

  const newDonation = {
    id: donationId,
    donor_name: donor.name,
    amount: amount,
    message: donor.message,
    avatar_url: '',
    is_anonymous: isAnon,
    status: 'completed',
    stripe_session_id: `sim_${crypto.randomBytes(8).toString('hex')}`,
    created_at: new Date().toISOString(),
    source: 'simulation'
  };

  await insertFakeDonation(newDonation);
}

// Main Loop
async function main() {
  const args = process.argv.slice(2);
  const isTestMode = args.includes('--test');

  console.log("=========================================");
  console.log(" The Genius King - Fake Donation Generator");
  console.log("=========================================");
  console.log(`Mode: ${isTestMode ? 'FAST TESTING' : 'NORMAL PRODUCTION'}`);
  console.log(`Redis Key: ${DB_KEY}`);
  
  if (process.env.GEMINI_API_KEY) {
    console.log("Status: Gemini API Dynamic Generation Active");
  } else {
    console.log("Status: Local Seed Database Active (No GEMINI_API_KEY env detected)");
  }
  console.log("=========================================\n");

  // Run immediately on start
  await runCycle(isTestMode);

  // Set up loop
  function scheduleNext() {
    let delayMs = 0;
    if (isTestMode) {
      delayMs = CONFIG.testIntervalSeconds * 1000;
    } else {
      // Random interval between min and max minutes
      const randomMinutes = Math.random() * (CONFIG.maxIntervalMinutes - CONFIG.minIntervalMinutes) + CONFIG.minIntervalMinutes;
      delayMs = Math.round(randomMinutes * 60 * 1000);
    }

    const nextRunTime = new Date(Date.now() + delayMs).toLocaleTimeString('th-TH');
    console.log(`[Scheduler] Next simulation scheduled in ${(delayMs / 1000 / 60).toFixed(1)} minutes (at ${nextRunTime})`);

    setTimeout(async () => {
      await runCycle(isTestMode);
      scheduleNext();
    }, delayMs);
  }

  scheduleNext();
}

main().catch(console.error);
