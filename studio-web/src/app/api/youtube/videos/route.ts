import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getValidToken, getAuthenticatedUser } from '@/lib/youtube-api';

export async function GET(request: Request) {
    const supabase = await createClient();
    const user = await getAuthenticatedUser(supabase);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const accessToken = await getValidToken(supabase, user.id);
    if (!accessToken) return NextResponse.json({ connected: false, videos: [] });

    const { searchParams } = new URL(request.url);
    const maxResults = searchParams.get('max') || '20';

    try {
        // Step 1: get channel's uploads playlist ID
        const chRes = await fetch(
            'https://www.googleapis.com/youtube/v3/channels?part=contentDetails&mine=true',
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (!chRes.ok) return NextResponse.json({ connected: true, error: 'channel_fetch_failed', videos: [] });

        const chData = await chRes.json();
        const uploadsPlaylistId = chData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
        if (!uploadsPlaylistId) return NextResponse.json({ connected: true, videos: [] });

        // Step 2: get video IDs from uploads playlist
        const plRes = await fetch(
            `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (!plRes.ok) return NextResponse.json({ connected: true, error: 'playlist_fetch_failed', videos: [] });

        const plData = await plRes.json();
        const videoIds = plData.items?.map((i: { contentDetails: { videoId: string } }) => i.contentDetails.videoId) || [];
        if (videoIds.length === 0) return NextResponse.json({ connected: true, videos: [] });

        // Step 3: get video details + statistics
        const vRes = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${videoIds.join(',')}`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (!vRes.ok) return NextResponse.json({ connected: true, error: 'videos_fetch_failed', videos: [] });

        const vData = await vRes.json();

        const videos = (vData.items || []).map((v: {
            id: string;
            snippet: { title: string; description: string; publishedAt: string; thumbnails: { medium?: { url: string } } };
            statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
            contentDetails: { duration: string };
        }) => ({
            videoId: v.id,
            title: v.snippet.title,
            description: v.snippet.description?.slice(0, 200) || '',
            publishedAt: v.snippet.publishedAt,
            thumbnail: v.snippet.thumbnails?.medium?.url || '',
            views: v.statistics.viewCount || '0',
            likes: v.statistics.likeCount || '0',
            comments: v.statistics.commentCount || '0',
            duration: v.contentDetails.duration,
        }));

        return NextResponse.json({ connected: true, videos });
    } catch (err) {
        console.error('YouTube videos fetch error:', err);
        return NextResponse.json({ connected: true, error: 'fetch_error', videos: [] });
    }
}
