import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 400;

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const authHeader = req.headers.get('authorization') || '';

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 400_000);

        const res = await fetch('https://api.kie.ai/gemini/v1/models/gemini-3-flash-v1betamodels:generateContent', {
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
            return NextResponse.json({ error: err }, { status: res.status });
        }

        const data = await res.json();
        return NextResponse.json(data);
    } catch (e: unknown) {
        const message = e instanceof Error ? `${e.message}${e.cause ? ` | cause: ${e.cause}` : ''}` : String(e);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
