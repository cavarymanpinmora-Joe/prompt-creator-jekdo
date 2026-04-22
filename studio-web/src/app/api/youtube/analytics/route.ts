import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getValidToken, getAuthenticatedUser } from '@/lib/youtube-api';

/**
 * YouTube Analytics API — ดึงข้อมูล channel-level + per-video analytics
 * Query params:
 *   period = 7 | 28 | 90 | 365 (default 28)
 */
export async function GET(request: Request) {
    const supabase = await createClient();
    const user = await getAuthenticatedUser(supabase);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const accessToken = await getValidToken(supabase, user.id);
    if (!accessToken) return NextResponse.json({ connected: false });

    const { searchParams } = new URL(request.url);
    const period = parseInt(searchParams.get('period') || '28', 10);

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - period);

    const fmt = (d: Date) => d.toISOString().split('T')[0];
    const start = fmt(startDate);
    const end = fmt(endDate);

    const headers = { Authorization: `Bearer ${accessToken}` };

    try {
        // ── 1. Channel-level overview ──
        const overviewUrl = new URL('https://youtubeanalytics.googleapis.com/v2/reports');
        overviewUrl.searchParams.set('ids', 'channel==MINE');
        overviewUrl.searchParams.set('startDate', start);
        overviewUrl.searchParams.set('endDate', end);
        overviewUrl.searchParams.set('metrics', 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost,likes,comments,shares');

        const overviewRes = await fetch(overviewUrl.toString(), { headers });

        let overview = null;
        if (!overviewRes.ok) {
            const errText = await overviewRes.text();
            console.error('YouTube Analytics overview error:', overviewRes.status, errText);
        } else {
            const data = await overviewRes.json();
            const row = data.rows?.[0];
            if (row) {
                overview = {
                    views: row[0] || 0,
                    estimatedMinutesWatched: row[1] || 0,
                    averageViewDuration: row[2] || 0,
                    averageViewPercentage: row[3] || 0,
                    subscribersGained: row[4] || 0,
                    subscribersLost: row[5] || 0,
                    likes: row[6] || 0,
                    comments: row[7] || 0,
                    shares: row[8] || 0,
                    impressions: 0,
                    ctr: 0,
                };
            }
        }

        // ── 2. Daily trend (views + watch time per day) ──
        const dailyUrl = new URL('https://youtubeanalytics.googleapis.com/v2/reports');
        dailyUrl.searchParams.set('ids', 'channel==MINE');
        dailyUrl.searchParams.set('startDate', start);
        dailyUrl.searchParams.set('endDate', end);
        dailyUrl.searchParams.set('metrics', 'views,estimatedMinutesWatched,subscribersGained,subscribersLost');
        dailyUrl.searchParams.set('dimensions', 'day');
        dailyUrl.searchParams.set('sort', 'day');

        const dailyRes = await fetch(dailyUrl.toString(), { headers });
        let daily: Array<{ date: string; views: number; watchMinutes: number; subsGained: number; subsLost: number }> = [];
        if (!dailyRes.ok) {
            console.error('YouTube Analytics daily error:', dailyRes.status, await dailyRes.text());
        } else if (dailyRes.ok) {
            const data = await dailyRes.json();
            daily = (data.rows || []).map((r: (string | number)[]) => ({
                date: r[0] as string,
                views: r[1] as number,
                watchMinutes: r[2] as number,
                subsGained: r[3] as number,
                subsLost: r[4] as number,
            }));
        }

        // ── 3. Per-video breakdown (top videos by views) ──
        const videoUrl = new URL('https://youtubeanalytics.googleapis.com/v2/reports');
        videoUrl.searchParams.set('ids', 'channel==MINE');
        videoUrl.searchParams.set('startDate', start);
        videoUrl.searchParams.set('endDate', end);
        videoUrl.searchParams.set('metrics', 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,comments,shares');
        videoUrl.searchParams.set('dimensions', 'video');
        videoUrl.searchParams.set('maxResults', '50');
        videoUrl.searchParams.set('sort', '-views');

        const videoRes = await fetch(videoUrl.toString(), { headers });
        let videos: Array<{
            videoId: string;
            views: number;
            watchMinutes: number;
            avgViewDuration: number;
            avgViewPercentage: number;
            likes: number;
            comments: number;
            shares: number;
            impressions: number;
            ctr: number;
        }> = [];

        if (!videoRes.ok) {
            console.error('YouTube Analytics video error:', videoRes.status, await videoRes.text());
        } else {
            const data = await videoRes.json();
            videos = (data.rows || []).map((r: (string | number)[]) => ({
                videoId: r[0] as string,
                views: r[1] as number,
                watchMinutes: r[2] as number,
                avgViewDuration: r[3] as number,
                avgViewPercentage: r[4] as number,
                likes: r[5] as number,
                comments: r[6] as number,
                shares: r[7] as number,
                impressions: 0,
                ctr: 0,
            }));
        }

        // ── 4. Traffic sources ──
        const trafficUrl = new URL('https://youtubeanalytics.googleapis.com/v2/reports');
        trafficUrl.searchParams.set('ids', 'channel==MINE');
        trafficUrl.searchParams.set('startDate', start);
        trafficUrl.searchParams.set('endDate', end);
        trafficUrl.searchParams.set('metrics', 'views,estimatedMinutesWatched');
        trafficUrl.searchParams.set('dimensions', 'insightTrafficSourceType');
        trafficUrl.searchParams.set('sort', '-views');

        const trafficRes = await fetch(trafficUrl.toString(), { headers });
        let trafficSources: Array<{ source: string; views: number; watchMinutes: number }> = [];
        if (!trafficRes.ok) {
            console.error('YouTube Analytics traffic error:', trafficRes.status, await trafficRes.text());
        } else if (trafficRes.ok) {
            const data = await trafficRes.json();
            trafficSources = (data.rows || []).map((r: (string | number)[]) => ({
                source: r[0] as string,
                views: r[1] as number,
                watchMinutes: r[2] as number,
            }));
        }

        // ── 5. Enrich per-video with snippet (title, thumbnail, publishedAt) ──
        if (videos.length > 0) {
            const ids = videos.map((v) => v.videoId).join(',');
            const snippetRes = await fetch(
                `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${ids}`,
                { headers }
            );
            if (snippetRes.ok) {
                const snippetData = await snippetRes.json();
                const snippetMap: Record<string, { title: string; thumbnail: string; publishedAt: string; duration: string }> = {};
                for (const item of snippetData.items || []) {
                    snippetMap[item.id] = {
                        title: item.snippet.title,
                        thumbnail: item.snippet.thumbnails?.medium?.url || '',
                        publishedAt: item.snippet.publishedAt,
                        duration: item.contentDetails?.duration || '',
                    };
                }
                videos = videos.map((v) => ({
                    ...v,
                    ...(snippetMap[v.videoId] || {}),
                }));
            }
        }

        return NextResponse.json({
            connected: true,
            period,
            startDate: start,
            endDate: end,
            overview,
            daily,
            videos,
            trafficSources,
        });
    } catch (err) {
        console.error('YouTube Analytics fetch error:', err);
        return NextResponse.json({ connected: true, error: 'analytics_fetch_error' });
    }
}
