import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 400; // ~6.7 minutes

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const authHeader = req.headers.get('authorization') || '';

        console.log('[Hypereal] model:', body.model, '| messages:', body.messages?.length, '| max_tokens:', body.max_tokens);

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 400_000);

        const res = await fetch('https://api.hypereal.cloud/v1/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: authHeader,
            },
            body: JSON.stringify(body),
            signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!res.ok) {
            const err = await res.text();
            console.error('[Hypereal] API Error:', res.status, err.substring(0, 500));
            return NextResponse.json({ error: err }, { status: res.status });
        }

        const data = await res.json();
        return NextResponse.json(data);
    } catch (e: unknown) {
        const message = e instanceof Error ? `${e.message}${e.cause ? ` | cause: ${e.cause}` : ''}` : String(e);
        console.error('[Hypereal] Catch Error:', message);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
