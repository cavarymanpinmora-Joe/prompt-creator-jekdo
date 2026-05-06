"use client";

import { useEffect, useState, useCallback } from "react";
import { useSettingsStore } from "@/lib/store";
import { Wifi, WifiOff, Loader2 } from "lucide-react";

type ServerStatus = "online" | "offline" | "checking";

export default function ServerStatusIndicator() {
    const { cloudRenderApi } = useSettingsStore();
    const [status, setStatus] = useState<ServerStatus>("checking");

    const checkStatus = useCallback(async () => {
        try {
            const res = await fetch(`/api/gcp/status?renderApi=${encodeURIComponent(cloudRenderApi)}`);
            const data = await res.json();
            setStatus(data.status === "online" ? "online" : "offline");
        } catch {
            setStatus("offline");
        }
    }, [cloudRenderApi]);

    useEffect(() => {
        checkStatus();
        const interval = setInterval(checkStatus, 30000); // Poll every 30s
        return () => clearInterval(interval);
    }, [checkStatus]);

    return (
        <button
            onClick={() => { setStatus("checking"); checkStatus(); }}
            title={status === "online" ? "Render Server: Online" : status === "offline" ? "Render Server: Offline" : "Checking..."}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition-all hover:scale-105 active:scale-95 cursor-pointer select-none"
            style={{
                borderColor: status === "online" ? "rgba(16,185,129,0.4)" : status === "offline" ? "rgba(239,68,68,0.4)" : "rgba(255,255,255,0.15)",
                background: status === "online" ? "rgba(16,185,129,0.1)" : status === "offline" ? "rgba(239,68,68,0.1)" : "rgba(255,255,255,0.05)",
                color: status === "online" ? "#6ee7b7" : status === "offline" ? "#fca5a5" : "#94a3b8",
            }}
        >
            {status === "checking" ? (
                <Loader2 size={12} className="animate-spin" />
            ) : status === "online" ? (
                <Wifi size={12} />
            ) : (
                <WifiOff size={12} />
            )}
            <span className="relative flex h-2 w-2">
                {status === "online" && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                    className="relative inline-flex rounded-full h-2 w-2"
                    style={{
                        background: status === "online" ? "#10b981" : status === "offline" ? "#ef4444" : "#64748b",
                    }}
                />
            </span>
            {status === "online" ? "Online" : status === "offline" ? "Offline" : "..."}
        </button>
    );
}
