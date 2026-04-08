import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data, error } = await supabase
        .from('user_personas')
        .select('personas')
        .eq('user_id', user.id)
        .single();

    if (error && error.code !== 'PGRST116') {
        // PGRST116: No rows found, safe to return empty
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data?.personas || {});
}

export async function POST(req: Request) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const body = await req.json();
        
        const { error } = await supabase
            .from('user_personas')
            .upsert({ 
                user_id: user.id, 
                personas: body,
                updated_at: new Date().toISOString()
            });

        if (error) throw error;
        
        return NextResponse.json({ success: true });
    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
