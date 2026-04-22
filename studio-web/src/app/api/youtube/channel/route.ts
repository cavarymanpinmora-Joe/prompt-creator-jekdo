import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;

async function refreshAccessToken(refreshToken: string): Promise<{ access_token: string; expires_in: number } | null> {
    const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: GOOGLE_CLIENT_ID,
            client_secret: GOOGLE_CLIENT_SECRET,
            refresh_token: refreshToken,
            grant_type: 'refresh_token',
        }),
    });
    if (!res.ok) return null;
    return res.json();
}

async function getValidToken(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<string | null> {
    const { data: tokenRow } = await supabase
        .from('youtube_tokens')
        .select('*')
        .eq('user_id', userId)
        .single();

    if (!tokenRow) return null;

    const isExpired = tokenRow.expires_at && new Date(tokenRow.expires_at) < new Date();

    if (!isExpired) return tokenRow.access_token;

    if (!tokenRow.refresh_token) return null;

    const refreshed = await refreshAccessToken(tokenRow.refresh_token);
    if (!refreshed) return null;

    await supabase
        .from('youtube_tokens')
        .update({
            access_token: refreshed.access_token,
            expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
            updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

    return refreshed.access_token;
}

export async function GET() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const accessToken = await getValidToken(supabase, user.id);
    if (!accessToken) return NextResponse.json({ connected: false });

    try {
        const res = await fetch(
            'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,brandingSettings&mine=true',
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );

        if (!res.ok) {
            const errText = await res.text();
            console.error('YouTube API error:', errText);
            return NextResponse.json({ connected: true, error: 'api_error' });
        }

        const data = await res.json();
        const channel = data.items?.[0];

        if (!channel) return NextResponse.json({ connected: true, channel: null });

        return NextResponse.json({
            connected: true,
            channel: {
                id: channel.id,
                title: channel.snippet.title,
                description: channel.snippet.description,
                thumbnail: channel.snippet.thumbnails?.default?.url,
                subscriberCount: channel.statistics.subscriberCount,
                videoCount: channel.statistics.videoCount,
                viewCount: channel.statistics.viewCount,
                customUrl: channel.snippet.customUrl,
                publishedAt: channel.snippet.publishedAt,
            },
        });
    } catch (err) {
        console.error('YouTube channel fetch error:', err);
        return NextResponse.json({ connected: true, error: 'fetch_error' });
    }
}
