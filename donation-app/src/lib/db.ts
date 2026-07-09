import fs from 'fs/promises';
import path from 'path';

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

interface DatabaseSchema {
  donations: Donation[];
}

const DB_PATH = path.join(process.cwd(), 'donations.json');

// Vercel KV REST API credentials (auto-injected by Vercel when connected)
const restUrl = process.env.STORAGE_REST_API_URL || process.env.KV_REST_API_URL;
const restToken = process.env.STORAGE_REST_API_TOKEN || process.env.KV_REST_API_TOKEN;

// Helper to read the database
async function readDb(): Promise<DatabaseSchema> {
  if (restUrl && restToken) {
    try {
      const response = await fetch(`${restUrl}/get/genius_king_donations`, {
        headers: {
          Authorization: `Bearer ${restToken}`,
        },
        cache: 'no-store', // Disable Next.js cache for real-time reads
      });
      
      if (response.ok) {
        const resData = await response.json();
        if (resData.result) {
          return JSON.parse(resData.result) as DatabaseSchema;
        }
      } else {
        console.error('Vercel KV REST GET returned status:', response.status);
      }
      return { donations: [] };
    } catch (error) {
      console.error('Error reading from Vercel KV REST:', error);
      return { donations: [] };
    }
  }

  // Local fallback
  try {
    const data = await fs.readFile(DB_PATH, 'utf-8');
    return JSON.parse(data) as DatabaseSchema;
  } catch (error: unknown) {
    // If file doesn't exist, initialize it
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      const initialData: DatabaseSchema = { donations: [] };
      await writeDb(initialData);
      return initialData;
    }
    console.error('Error reading database file:', error);
    return { donations: [] };
  }
}

// Helper to write to the database
async function writeDb(data: DatabaseSchema): Promise<void> {
  if (restUrl && restToken) {
    try {
      const response = await fetch(`${restUrl}/set/genius_king_donations`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${restToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(JSON.stringify(data)), // Upstash REST API expects a JSON-string value
      });
      
      if (!response.ok) {
        console.error('Vercel KV REST SET returned status:', response.status);
      }
      return;
    } catch (error) {
      console.error('Error writing to Vercel KV REST:', error);
      return;
    }
  }

  // Local fallback
  try {
    await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing to database file:', error);
  }
}

// Get all completed donations, sorted by date (newest first)
export async function getCompletedDonations(): Promise<Donation[]> {
  const db = await readDb();
  return db.donations
    .filter((d) => d.status === 'completed')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

// Get donation statistics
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

// Create a new donation in 'pending' status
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
