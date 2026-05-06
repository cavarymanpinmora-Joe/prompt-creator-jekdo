import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const IMG_DIR = path.join(process.cwd(), 'data', 'note-images');

export async function GET(_req: NextRequest, { params }: { params: Promise<{ filename: string }> }) {
    const { filename } = await params;
    const filepath = path.join(IMG_DIR, filename);
    if (!fs.existsSync(filepath)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const buffer = fs.readFileSync(filepath);
    const ext = path.extname(filename).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

    return new NextResponse(buffer, {
        headers: { 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000' },
    });
}
