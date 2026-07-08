import { createClient } from 'redis';

export interface Donation {
  id: string;
  donor_name: string;
  amount: number;
  message?: string;
  avatar_url?: string;
  is_anonymous: boolean;
  status: 'pending' | 'completed' | 'failed';
  stripe_session_id: string;
  created_at: string;
}

// สร้างตัวแปร global ไว้เก็บ instance
let redisClient: any = null;

async function getRedis() {
  if (!redisClient) {
    // ดึง URL มาสร้างตรงนี้ เพื่อมั่นใจว่าค่าใน env ถูกโหลดมาแล้วชัวร์ ๆ
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      throw new Error("Missing REDIS_URL environment variable");
    }
    
    redisClient = createClient({ url: redisUrl });
    redisClient.on('error', (err: any) => console.error('Redis Client Error', err));
    await redisClient.connect();
  } else if (!redisClient.isOpen) {
    await redisClient.connect();
  }
  return redisClient;
}

const REDIS_KEY = 'donation_app:database';

// 🔄 ย้ายจากเขียนไฟล์เปลี่ยนมาดึง/เซฟ บน Cloud แทน
async function readDb(): Promise<{ donations: Donation[] }> {
  try {
    const client = await getRedis();
    const data = await client.get(REDIS_KEY);
    if (!data) {
      return { donations: [] };
    }
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading from Redis:', error);
    return { donations: [] };
  }
}

async function writeDb(data: { donations: Donation[] }): Promise<void> {
  try {
    const client = await getRedis();
    await client.set(REDIS_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Error writing to Redis:', error);
  }
}

// 📊 ส่วนประมวลผล สถิติ และการจัดอันดับทำงานเหมือนเดิม 100%
export async function getCompletedDonations(): Promise<Donation[]> {
  const db = await readDb();
  return db.donations
    .filter((d) => d.status === 'completed')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function getDonationStats() {
  const completed = await getCompletedDonations();

  const totalRaised = completed.reduce((sum, d) => sum + d.amount, 0);
  const totalDonors = completed.length;

  let topDonor: { name: string; amount: number } | null = null;
  if (completed.length > 0) {
    const sortedByAmount = [...completed].sort((a, b) => b.amount - a.amount);
    const top = sortedByAmount[0];
    topDonor = {
      name: top.is_anonymous ? 'ผู้สนับสนุนนิรนาม' : top.donor_name,
      amount: top.amount
    };
  }

  return {
    totalRaised,
    totalDonors,
    topDonor
  };
}

export async function createPendingDonation(donation: Omit<Donation, 'status' | 'created_at'>): Promise<Donation> {
  const db = await readDb();
  const newDonation: Donation = {
    ...donation,
    status: 'pending',
    created_at: new Date().toISOString()
  };

  db.donations.push(newDonation);
  await writeDb(db);
  return newDonation;
}

export async function completeDonation(stripeSessionId: string): Promise<Donation | null> {
  const db = await readDb();
  const index = db.donations.findIndex((d) => d.stripe_session_id === stripeSessionId);

  if (index !== -1) {
    db.donations[index].status = 'completed';
    await writeDb(db);
    return db.donations[index];
  }

  return null;
}

export async function getDonationBySessionId(stripeSessionId: string): Promise<Donation | null> {
  const db = await readDb();
  return db.donations.find((d) => d.stripe_session_id === stripeSessionId) || null;
}