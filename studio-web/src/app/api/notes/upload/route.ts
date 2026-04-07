import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

const BUCKET = 'note-images';

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get('file') as File;
        if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

        const buffer = Buffer.from(await file.arrayBuffer());
        const ext = file.type.includes('png') ? 'png' : file.type.includes('webp') ? 'webp' : 'jpg';
        const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

        const { error } = await supabase.storage
            .from(BUCKET)
            .upload(filename, buffer, { contentType: file.type, upsert: false });

        if (error) return NextResponse.json({ error: error.message }, { status: 500 });

        const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(filename);

        return NextResponse.json({ filename, url: urlData.publicUrl }, { status: 201 });
    } catch {
        return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const { filename } = await req.json();
        await supabase.storage.from(BUCKET).remove([filename]);
        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
    }
}
