import { NextRequest, NextResponse } from 'next/server';
import { isSimulationEnabled, setSimulationEnabled } from '@/lib/db';

// Simple secret key for admin access
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'genius_king_admin_2026';

function isAuthorized(req: NextRequest): boolean {
  const authHeader = req.headers.get('authorization');
  const querySecret = req.nextUrl.searchParams.get('secret');
  
  return authHeader === `Bearer ${ADMIN_SECRET}` || querySecret === ADMIN_SECRET;
}

// GET: Check current simulation status
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const enabled = await isSimulationEnabled();
    return NextResponse.json({
      success: true,
      simulationEnabled: enabled,
      message: enabled ? '🟢 Simulation is ON — bot donations are active' : '🔴 Simulation is OFF — bot donations are paused',
    });
  } catch (error) {
    console.error('Toggle Simulation GET Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST: Toggle simulation on/off
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let body: { enabled?: boolean } = {};
    try {
      body = await req.json();
    } catch {
      // If no body, just toggle
    }
    
    let newState: boolean;
    if (typeof body.enabled === 'boolean') {
      newState = body.enabled;
    } else {
      // Toggle: flip current state
      const current = await isSimulationEnabled();
      newState = !current;
    }

    await setSimulationEnabled(newState);

    return NextResponse.json({
      success: true,
      simulationEnabled: newState,
      message: newState ? '🟢 Simulation turned ON — bot donations will resume' : '🔴 Simulation turned OFF — bot donations are now paused',
    });
  } catch (error) {
    console.error('Toggle Simulation POST Error:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
