"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import {
    setCurrentUserId,
    rehydrateAllStores,
} from "@/lib/user-scoped-storage";

/**
 * Invisible provider that:
 * 1. Resolves the current Supabase user on mount
 * 2. Sets the userId in user-scoped-storage
 * 3. Rehydrates all Zustand persist stores so they load user-specific data
 *
 * Must be rendered high in the component tree (e.g. inside Providers).
 */
export default function UserScopeProvider() {
    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;

        const supabase = createClient();
        supabase.auth.getUser().then(({ data }) => {
            const userId = data.user?.id || "";
            setCurrentUserId(userId);
            rehydrateAllStores();
        });

        // Listen for auth state changes (login/logout)
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            const userId = session?.user?.id || "";
            setCurrentUserId(userId);
            rehydrateAllStores();
        });

        return () => subscription.unsubscribe();
    }, []);

    return null;
}
