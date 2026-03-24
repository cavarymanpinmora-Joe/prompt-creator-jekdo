"use client";

import { Loader2 } from "lucide-react";

interface LoadingOverlayProps {
    show: boolean;
    title: string;
    subtitle?: string;
    progress?: { current: number; total: number } | null;
}

export default function LoadingOverlay({ show, title, subtitle, progress }: LoadingOverlayProps) {
    if (!show) return null;

    const pct = progress ? Math.round((progress.current / progress.total) * 100) : null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-5 p-10 rounded-2xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 border border-white/10 shadow-2xl shadow-violet-500/10 max-w-sm w-full mx-4">
                {/* Spinner */}
                <div className="relative">
                    <div className="w-16 h-16 rounded-full border-4 border-violet-500/20 border-t-violet-500 animate-spin" />
                    <Loader2 className="absolute inset-0 m-auto text-violet-400 animate-pulse" size={24} />
                </div>

                {/* Title */}
                <p className="text-lg font-semibold text-white text-center">{title}</p>

                {/* Progress bar */}
                {progress && pct !== null && (
                    <div className="w-full space-y-1.5">
                        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-500 ease-out"
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                        <p className="text-xs text-center text-violet-300 font-mono">
                            {progress.current}/{progress.total} ({pct}%)
                        </p>
                    </div>
                )}

                {/* Subtitle */}
                {subtitle && (
                    <p className="text-xs text-slate-400 text-center">{subtitle}</p>
                )}
            </div>
        </div>
    );
}
