import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data, error } = await supabase
        .from('notes')
        .select('*')
        .order('createdAt', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data || []);
}

export async function POST(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const newNote = {
        title: body.title || '',
        detail: body.detail || '',
        checkedLines: body.checkedLines || [],
        tags: body.tags || [],
        status: body.status || 'plan',
        dueDate: body.dueDate || null,
        images: body.images || [],
        pinned: body.pinned ?? false,
        user_id: user.id
    };

    const { data, error } = await supabase
        .from('notes')
        .insert(newNote)
        .select()
        .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
}

export async function PUT(req: NextRequest) {
    const supabase = await createClient();
    const body = await req.json();
    const { id, ...updates } = body;

    const { data, error } = await supabase
        .from('notes')
        .update({ ...updates, updatedAt: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
}

export async function DELETE(req: NextRequest) {
    const supabase = await createClient();
    const { id } = await req.json();

    const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
}
