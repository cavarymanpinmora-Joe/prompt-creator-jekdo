import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getValidToken, getAuthenticatedUser } from '@/lib/youtube-api';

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
