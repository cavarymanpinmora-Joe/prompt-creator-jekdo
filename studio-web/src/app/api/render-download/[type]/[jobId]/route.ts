import { NextRequest } from 'next/server';

const CLOUD_API = 'http://34.87.147.12:3001';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ type: string; jobId: string }> }
) {
    const { type, jobId } = await params;
    const title = request.nextUrl.searchParams.get('title') || 'video';

    // Sanitize title for filename
    const safeName = title.replace(/[<>:"/\\|?*]/g, '_').replace(/\s+/g, '_').slice(0, 100) || 'video';

    // Determine endpoint and extension
    const isZip = type === 'zip';
    const endpoint = isZip ? 'download-zip' : 'download';
    const ext = isZip ? '.zip' : '.mp4';
    const contentType = isZip ? 'application/zip' : 'video/mp4';

    try {
        const upstream = await fetch(`${CLOUD_API}/${endpoint}/${jobId}`, {
            headers: { 'Accept': '*/*' },
        });

        if (!upstream.ok) {
            return new Response(
                JSON.stringify({ error: `Cloud server returned ${upstream.status}` }),
                { status: upstream.status, headers: { 'Content-Type': 'application/json' } }
            );
        }

        // Format Content-Disposition correctly for Thai (UTF-8) characters
        const encodedFilename = encodeURIComponent(`${safeName}${ext}`);
        const headers = new Headers({
            'Content-Type': contentType,
            'Content-Disposition': `attachment; filename="video${ext}"; filename*=UTF-8''${encodedFilename}`,
        });

        // Forward content-length if available
        const contentLength = upstream.headers.get('content-length');
        if (contentLength) {
            headers.set('Content-Length', contentLength);
        }

        return new Response(upstream.body, {
            status: 200,
            headers,
        });
    } catch (e) {
        return new Response(
            JSON.stringify({ error: `Download failed: ${e instanceof Error ? e.message : String(e)}` }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
}
