import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 15;

export async function GET(req: NextRequest) {
    try {
        // Get render server URL from query or use default
        const renderApi = req.nextUrl.searchParams.get('renderApi') || 'http://34.87.147.12:3001';

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000); // 8s timeout

        try {
            const res = await fetch(`${renderApi}/health`, {
                method: 'GET',
                signal: controller.signal,
            });
            clearTimeout(timeout);

            if (res.ok) {
                return NextResponse.json({ status: 'online', message: 'Render server is running' });
            }
            return NextResponse.json({ status: 'offline', message: `Server responded with ${res.status}` });
        } catch {
            clearTimeout(timeout);
            return NextResponse.json({ status: 'offline', message: 'Server is not reachable' });
        }
    } catch (e: unknown) {
        return NextResponse.json({ status: 'error', message: e instanceof Error ? e.message : String(e) }, { status: 500 });
    }
}
