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
  source: 'stripe' | 'simulation';
}

interface SimulationConfig {
  simulationEnabled: boolean;
}

interface DatabaseSchema {
  donations: Donation[];
  config?: SimulationConfig;
}

type RedisClient = ReturnType<typeof createClient>;

const DB_KEY = 'genius_king_donations';
const redisUrl = process.env.REDIS_URL;

let redisClient: RedisClient | null = null;
let redisConnectPromise: Promise<RedisClient> | null = null;

async function getRedisClient(): Promise<RedisClient> {
  if (!redisUrl) {
    throw new Error('REDIS_URL is not configured');
  }

  if (redisClient?.isOpen) {
    return redisClient;
  }

  if (!redisConnectPromise) {
    redisClient = createClient({ url: redisUrl });
    redisClient.on('error', (error) => {
      console.error('Redis client error:', error);
    });
    redisConnectPromise = redisClient.connect().then(() => redisClient as RedisClient);
  }

  return redisConnectPromise;
}

async function readDb(): Promise<DatabaseSchema> {
  const client = await getRedisClient();
  const rawData = await client.get(DB_KEY);

  if (!rawData) {
    return { donations: [], config: { simulationEnabled: true } };
  }

  const data = JSON.parse(rawData) as DatabaseSchema;
  
  // Auto-migration: tag old donations without source as 'simulation'
  let migrated = false;
  data.donations = data.donations.map((d) => {
    if (!d.source) {
      migrated = true;
      return { ...d, source: 'simulation' as const };
    }
    return d;
  });

  // Ensure config exists
  if (!data.config) {
    data.config = { simulationEnabled: true };
    migrated = true;
  }

  if (migrated) {
    await writeDb(data);
  }

  return data;
}

async function writeDb(data: DatabaseSchema): Promise<void> {
  const client = await getRedisClient();
  await client.set(DB_KEY, JSON.stringify(data));
}

// Get all completed donations, sorted by date (newest first)
export async function getCompletedDonations(): Promise<Donation[]> {
  const db = await readDb();
  return db.donations
    .filter((d) => d.status === 'completed')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

// Get donation statistics (public: includes both sources for UI display)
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
      amount: top.amount,
    };
  }

  return {
    totalRaised,
    totalDonors,
    topDonor,
  };
}

// Create a new donation in 'pending' status
export async function createPendingDonation(donation: Omit<Donation, 'status' | 'created_at'>): Promise<Donation> {
  const db = await readDb();
  const newDonation: Donation = {
    ...donation,
    status: 'pending',
    created_at: new Date().toISOString(),
  };

  db.donations.push(newDonation);
  await writeDb(db);
  return newDonation;
}

// Update donation status to completed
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

// Find donation by Stripe Session ID
export async function getDonationBySessionId(stripeSessionId: string): Promise<Donation | null> {
  const db = await readDb();
  return db.donations.find((d) => d.stripe_session_id === stripeSessionId) || null;
}

// ─── Simulation Config Helpers ───

// Get simulation toggle state
export async function isSimulationEnabled(): Promise<boolean> {
  const db = await readDb();
  return db.config?.simulationEnabled ?? true;
}

// Set simulation toggle state
export async function setSimulationEnabled(enabled: boolean): Promise<void> {
  const db = await readDb();
  db.config = { ...db.config, simulationEnabled: enabled };
  await writeDb(db);
}

// ─── Admin Report Helpers ───

// Get only real Stripe donations (for financial reports)
export async function getStripeDonations(): Promise<Donation[]> {
  const db = await readDb();
  return db.donations
    .filter((d) => d.status === 'completed' && d.source === 'stripe')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

// Get only simulation donations (for audit trail)
export async function getSimulationDonations(): Promise<Donation[]> {
  const db = await readDb();
  return db.donations
    .filter((d) => d.status === 'completed' && d.source === 'simulation')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}
