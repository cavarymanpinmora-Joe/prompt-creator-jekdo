"use client";

import { useEffect, useRef, useCallback } from "react";
import { useRenderQueueStore, useSettingsStore, RenderJob } from "@/lib/store";
import { create } from "zustand";

// ── Toast Store ─────────────────────────────────────────────────────────────
export interface RenderToast {
    id: string;
    projectName: string;
    status: "completed" | "failed";
    timestamp: number;
}

interface ToastState {
    toasts: RenderToast[];
    addToast: (t: RenderToast) => void;
    removeToast: (id: string) => void;
}

export const useRenderToastStore = create<ToastState>((set) => ({
    toasts: [],
    addToast: (t) => set((s) => ({ toasts: [...s.toasts, t] })),
    removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

// ── Notification Sound ──────────────────────────────────────────────────────
function playNotificationSound() {
    try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        // Pleasant two-tone "ding-dong"
        osc.type = "sine";
        osc.frequency.setValueAtTime(830, ctx.currentTime);        // first tone
        osc.frequency.setValueAtTime(1100, ctx.currentTime + 0.15); // second tone (higher)
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);

        // Cleanup
        setTimeout(() => ctx.close(), 600);
    } catch {
        // Silent fallback — browser may block audio
    }
}

// ── Global Polling Provider ─────────────────────────────────────────────────
export default function RenderPollingProvider() {
    const completedJobsRef = useRef<Set<string>>(new Set());
    const hadActiveRef = useRef(false);

    // Initialize completed jobs set from existing completed jobs
    useEffect(() => {
        const existing = useRenderQueueStore.getState().jobs;
        existing.forEach((j) => {
            if (j.status === "completed" || j.status === "failed") {
                completedJobsRef.current.add(j.jobId);
            }
        });
    }, []);

    const poll = useCallback(async () => {
        const { cloudRenderApi } = useSettingsStore.getState();
        const CLOUD_RENDER_API =
            typeof window !== "undefined" && window.location.hostname !== "localhost"
                ? "/api/render-proxy"
                : cloudRenderApi;

        const allJobs = useRenderQueueStore.getState().jobs;
        const activeJobs = allJobs.filter(
            (j) => j.status !== "completed" && j.status !== "failed"
        );

        if (activeJobs.length > 0) hadActiveRef.current = true;

        for (const job of activeJobs) {
            try {
                const res = await fetch(`${CLOUD_RENDER_API}/status/${job.jobId}`);
                if (!res.ok) continue;
                const data = await res.json();

                const patch: Partial<RenderJob> = {
                    status: data.state,
                    progress: data.progress || 0,
                    error: data.error,
                    gdriveUrl: data.gdriveUrl,
                    downloadUrl: data.downloadUrl
                        ? `${CLOUD_RENDER_API}${data.downloadUrl}`
                        : undefined,
                };

                if (data.state === "active" && !job.startedAt) {
                    patch.startedAt = Date.now();
                }
                if (
                    (data.state === "completed" || data.state === "failed") &&
                    !job.completedAt
                ) {
                    patch.completedAt = Date.now();
                }

                useRenderQueueStore.getState().updateJob(job.jobId, patch);

                // ── Notification: job just finished ──
                if (
                    (data.state === "completed" || data.state === "failed") &&
                    !completedJobsRef.current.has(job.jobId)
                ) {
                    completedJobsRef.current.add(job.jobId);

                    // Toast
                    useRenderToastStore.getState().addToast({
                        id: job.jobId,
                        projectName: job.projectName,
                        status: data.state,
                        timestamp: Date.now(),
                    });

                    // Sound
                    playNotificationSound();
                }
            } catch {
                /* silent */
            }
        }

        // Auto-shutdown check
        const { autoShutdownEnabled } = useSettingsStore.getState();
        const updatedJobs = useRenderQueueStore.getState().jobs;
        const stillActive = updatedJobs.filter(
            (j) => j.status !== "completed" && j.status !== "failed"
        );
        if (
            autoShutdownEnabled &&
            hadActiveRef.current &&
            stillActive.length === 0 &&
            updatedJobs.length > 0
        ) {
            hadActiveRef.current = false;
            // Dispatch custom event so status page can pick it up
            window.dispatchEvent(new CustomEvent("render-all-done"));
        }
    }, []);

    useEffect(() => {
        const interval = setInterval(poll, 5000);
        return () => clearInterval(interval);
    }, [poll]);

    return null; // Invisible component — only runs logic
}
