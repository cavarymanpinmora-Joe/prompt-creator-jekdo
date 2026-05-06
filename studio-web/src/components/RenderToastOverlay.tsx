"use client";

import { useEffect } from "react";
import { useRenderToastStore, RenderToast } from "./RenderPollingProvider";
import { CheckCircle2, XCircle, X } from "lucide-react";
import Link from "next/link";

function ToastItem({ toast, onDismiss }: { toast: RenderToast; onDismiss: () => void }) {
    const isSuccess = toast.status === "completed";

    // Auto-dismiss after 8 seconds
    useEffect(() => {
        const timer = setTimeout(onDismiss, 8000);
        return () => clearTimeout(timer);
    }, [onDismiss]);

    return (
        <div
            className={`relative flex items-start gap-3 w-80 p-4 rounded-xl border shadow-2xl backdrop-blur-md animate-slide-in-right ${
                isSuccess
                    ? "bg-emerald-950/90 border-emerald-500/40"
                    : "bg-red-950/90 border-red-500/40"
            }`}
        >
            {/* Icon */}
            <div
                className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                    isSuccess ? "bg-emerald-500/20" : "bg-red-500/20"
                }`}
            >
                {isSuccess ? (
                    <CheckCircle2 size={18} className="text-emerald-400" />
                ) : (
                    <XCircle size={18} className="text-red-400" />
                )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <p
                    className={`text-sm font-semibold leading-snug ${
                        isSuccess ? "text-emerald-200" : "text-red-200"
                    }`}
                >
                    {isSuccess ? "Render เสร็จแล้ว!" : "Render ล้มเหลว"}
                </p>
                <p className="text-xs text-white/50 mt-0.5 truncate" title={toast.projectName}>
                    {toast.projectName.length > 40
                        ? toast.projectName.slice(0, 37) + "…"
                        : toast.projectName}
                </p>
                {isSuccess && (
                    <Link
                        href="/studio/status"
                        className="inline-block mt-2 text-[11px] text-emerald-400 hover:text-emerald-300 underline underline-offset-2 transition-colors"
                    >
                        ไปดาวน์โหลด →
                    </Link>
                )}
            </div>

            {/* Close button */}
            <button
                onClick={onDismiss}
                className="shrink-0 p-1 rounded-md hover:bg-white/10 text-white/30 hover:text-white/60 transition-colors"
            >
                <X size={14} />
            </button>
        </div>
    );
}

export default function RenderToastOverlay() {
    const { toasts, removeToast } = useRenderToastStore();

    if (toasts.length === 0) return null;

    return (
        <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3 pointer-events-none">
            {toasts.map((toast) => (
                <div key={toast.id} className="pointer-events-auto">
                    <ToastItem
                        toast={toast}
                        onDismiss={() => removeToast(toast.id)}
                    />
                </div>
            ))}
        </div>
    );
}
