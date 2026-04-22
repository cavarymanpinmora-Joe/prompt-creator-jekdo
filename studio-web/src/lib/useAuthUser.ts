'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface AuthUser {
    id: string;
    email: string | undefined;
}

export function useAuthUser() {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const supabase = createClient();
        supabase.auth.getUser().then(({ data }) => {
            if (data.user) {
                setUser({ id: data.user.id, email: data.user.email });
            }
            setLoading(false);
        });
    }, []);

    return { user, userId: user?.id || '', loading };
}
