import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data: tokenRow } = await supabase
        .from('youtube_tokens')
        .select('user_id, scope, updated_at, expires_at')
        .eq('user_id', user.id)
        .single();

    return NextResponse.json({ connected: !!tokenRow });
}

export async function DELETE() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await supabase
        .from('youtube_tokens')
        .delete()
        .eq('user_id', user.id);

    return NextResponse.json({ disconnected: true });
}
