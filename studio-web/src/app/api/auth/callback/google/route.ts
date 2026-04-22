import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const stateRaw = searchParams.get('state');
    const error = searchParams.get('error');

    if (error || !code || !stateRaw) {
        return NextResponse.redirect(new URL('/youtube?yt_error=auth_denied', request.url));
    }

    let state: { userId: string; origin: string };
    try {
        state = JSON.parse(stateRaw);
    } catch {
        return NextResponse.redirect(new URL('/youtube?yt_error=invalid_state', request.url));
    }

    const redirectUri = `${state.origin}/api/auth/callback/google`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            code,
            client_id: GOOGLE_CLIENT_ID,
            client_secret: GOOGLE_CLIENT_SECRET,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
        }),
    });

    if (!tokenRes.ok) {
        const errBody = await tokenRes.text();
        console.error('Google token exchange failed:', errBody);
        return NextResponse.redirect(new URL('/youtube?yt_error=token_failed', request.url));
    }

    const tokens = await tokenRes.json();

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user || user.id !== state.userId) {
        return NextResponse.redirect(new URL('/youtube?yt_error=user_mismatch', request.url));
    }

    const { error: dbError } = await supabase
        .from('youtube_tokens')
        .upsert({
            user_id: user.id,
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token || null,
            expires_at: tokens.expires_in
                ? new Date(Date.now() + tokens.expires_in * 1000).toISOString()
                : null,
            scope: tokens.scope || '',
            updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' });

    if (dbError) {
        console.error('Failed to save YouTube tokens:', dbError);
        return NextResponse.redirect(new URL('/youtube?yt_error=save_failed', request.url));
    }

    return NextResponse.redirect(new URL('/youtube?yt_connected=true', state.origin));
}
