import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';

export const maxDuration = 30;

export async function POST() {
    try {
        const projectId = process.env.GCP_PROJECT_ID;
        const zone = process.env.GCP_ZONE;
        const instanceName = process.env.GCP_INSTANCE_NAME;
        // Read service account key from file or env var
        let serviceAccountKey = process.env.GCP_SERVICE_ACCOUNT_KEY;
        const keyFilePath = process.env.GCP_SERVICE_ACCOUNT_KEY_FILE;
        if (!serviceAccountKey && keyFilePath) {
            serviceAccountKey = readFileSync(keyFilePath, 'utf-8');
        }

        if (!projectId || !zone || !instanceName || !serviceAccountKey) {
            return NextResponse.json(
                { error: 'GCP credentials not configured. Set GCP_PROJECT_ID, GCP_ZONE, GCP_INSTANCE_NAME, and GCP_SERVICE_ACCOUNT_KEY or GCP_SERVICE_ACCOUNT_KEY_FILE in .env.local' },
                { status: 500 }
            );
        }

        // Get access token from service account
        const accessToken = await getAccessToken(serviceAccountKey);

        const url = `https://compute.googleapis.com/compute/v1/projects/${projectId}/zones/${zone}/instances/${instanceName}/start`;
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
        });

        if (!res.ok) {
            const err = await res.text();
            return NextResponse.json({ error: `GCP API Error: ${err}` }, { status: res.status });
        }

        const data = await res.json();
        return NextResponse.json({ success: true, operation: data.name, status: data.status });
    } catch (e: unknown) {
        console.error('[GCP START ERROR]', e);
        return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
    }
}

// ── Helper: Get OAuth2 access token from service account key ──
async function getAccessToken(serviceAccountKeyJson: string): Promise<string> {
    const key = JSON.parse(serviceAccountKeyJson);
    const now = Math.floor(Date.now() / 1000);
    const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claim = btoa(JSON.stringify({
        iss: key.client_email,
        scope: 'https://www.googleapis.com/auth/compute',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
    }));

    const signInput = `${header}.${claim}`;

    // Import the private key and sign the JWT
    const pemContents = key.private_key
        .replace(/-----BEGIN PRIVATE KEY-----/, '')
        .replace(/-----END PRIVATE KEY-----/, '')
        .replace(/\n/g, '');

    const binaryKey = Uint8Array.from(atob(pemContents), c => c.charCodeAt(0));

    const cryptoKey = await crypto.subtle.importKey(
        'pkcs8',
        binaryKey,
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['sign']
    );

    const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, new TextEncoder().encode(signInput));
    const sig = btoa(String.fromCharCode(...new Uint8Array(signature)))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    const jwt = `${header}.${claim}.${sig}`;

    // Exchange JWT for access token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
    });

    if (!tokenRes.ok) {
        const err = await tokenRes.text();
        throw new Error(`Failed to get access token: ${err}`);
    }

    const tokenData = await tokenRes.json();
    return tokenData.access_token;
}
