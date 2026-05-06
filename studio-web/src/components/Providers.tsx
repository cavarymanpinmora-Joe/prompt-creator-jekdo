"use client";

import dynamic from "next/dynamic";
import { ReactNode } from "react";

const UserScopeProvider = dynamic(() => import("@/components/UserScopeProvider"), { ssr: false });
const RenderPollingProvider = dynamic(() => import("@/components/RenderPollingProvider"), { ssr: false });
const RenderToastOverlay = dynamic(() => import("@/components/RenderToastOverlay"), { ssr: false });

export default function Providers({ children }: { children: ReactNode }) {
    return (
        <>
            <UserScopeProvider />
            <RenderPollingProvider />
            <RenderToastOverlay />
            {children}
        </>
    );
}
