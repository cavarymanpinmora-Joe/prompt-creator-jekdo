import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getValidToken, getAuthenticatedUser } from '@/lib/youtube-api';

export async function POST(request: Request) {
    const supabase = await createClient();
    const user = await getAuthenticatedUser(supabase);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const accessToken = await getValidToken(supabase, user.id);
    if (!accessToken) return NextResponse.json({ error: 'YouTube not connected' }, { status: 400 });

    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        const thumbnail = formData.get('thumbnail') as File | null;
        const title = formData.get('title') as string || 'Untitled';
        const description = formData.get('description') as string || '';
        const tags = formData.get('tags') as string || '';
        const privacy = formData.get('privacy') as string || 'private';
        const categoryId = formData.get('categoryId') as string || '22';
        const alteredContent = formData.get('alteredContent') === 'true';

        if (!file) {
            return NextResponse.json({ error: 'No video file provided' }, { status: 400 });
        }

        const metadata = {
            snippet: {
                title,
                description,
                tags: tags ? tags.split(',').map((t: string) => t.trim()) : [],
                categoryId,
            },
            status: {
                privacyStatus: privacy,
                selfDeclaredMadeForKids: false,
                containsSyntheticMedia: alteredContent,
            },
        };

        const fileBuffer = Buffer.from(await file.arrayBuffer());

        // Resumable upload: Step 1 — initiate
        const initRes = await fetch(
            'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json; charset=UTF-8',
                    'X-Upload-Content-Length': String(fileBuffer.byteLength),
                    'X-Upload-Content-Type': file.type || 'video/*',
                },
                body: JSON.stringify(metadata),
            }
        );

        if (!initRes.ok) {
            const errText = await initRes.text();
            console.error('YouTube upload init failed:', errText);
            return NextResponse.json({ error: 'Upload init failed', details: errText }, { status: 500 });
        }

        const uploadUrl = initRes.headers.get('Location');
        if (!uploadUrl) {
            return NextResponse.json({ error: 'No upload URL returned' }, { status: 500 });
        }

        // Resumable upload: Step 2 — send file
        const uploadRes = await fetch(uploadUrl, {
            method: 'PUT',
            headers: {
                'Content-Type': file.type || 'video/*',
                'Content-Length': String(fileBuffer.byteLength),
            },
            body: fileBuffer,
        });

        if (!uploadRes.ok) {
            const errText = await uploadRes.text();
            console.error('YouTube upload failed:', errText);
            return NextResponse.json({ error: 'Upload failed', details: errText }, { status: 500 });
        }

        const result = await uploadRes.json();
        const videoId = result.id;

        // Thumbnail upload (if provided)
        let thumbnailSet = false;
        if (thumbnail && videoId) {
            try {
                const thumbBuffer = Buffer.from(await thumbnail.arrayBuffer());
                const thumbRes = await fetch(
                    `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${videoId}`,
                    {
                        method: 'POST',
                        headers: {
                            Authorization: `Bearer ${accessToken}`,
                            'Content-Type': thumbnail.type || 'image/jpeg',
                            'Content-Length': String(thumbBuffer.byteLength),
                        },
                        body: thumbBuffer,
                    }
                );
                if (thumbRes.ok) {
                    thumbnailSet = true;
                } else {
                    console.error('Thumbnail upload failed:', await thumbRes.text());
                }
            } catch (thumbErr) {
                console.error('Thumbnail upload error:', thumbErr);
            }
        }

        return NextResponse.json({
            success: true,
            video: {
                id: videoId,
                title: result.snippet?.title,
                status: result.status?.uploadStatus,
                privacyStatus: result.status?.privacyStatus,
                thumbnailSet,
            },
        });
    } catch (err) {
        console.error('YouTube upload error:', err);
        return NextResponse.json({ error: 'Upload error', details: String(err) }, { status: 500 });
    }
}
