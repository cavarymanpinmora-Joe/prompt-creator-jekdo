"use client";

import { useStudioStore } from "@/lib/store";
import {
    Lightbulb, Scroll, Mic, Image, Clapperboard,
    ChevronRight, Activity, CheckCircle2, Volume2
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";

const ServerStatusIndicator = dynamic(() => import("@/components/ServerStatusIndicator"), { ssr: false });


const steps = [
    { id: 1, label: "หาไอเดีย", icon: Lightbulb, href: "/studio", color: "#fbbf24" },
    { id: 2, label: "สร้างบท", icon: Scroll, href: "/studio/script", color: "#a78bfa" },
    { id: 3, label: "สร้างเสียง", icon: Mic, href: "/studio/voice", color: "#8b5cf6" },
    { id: 4, label: "สร้างภาพ", icon: Image, href: "/studio/visuals", color: "#f59e0b" },
    { id: 5, label: "จัดฉาก", icon: Clapperboard, href: "/studio/export", color: "#10b981" },
    { id: 6, label: "คิวงาน", icon: Activity, href: "/studio/status", color: "#3b82f6" },
];

export default function StudioLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const { currentStep, generatedIdeas, scriptText, parsedChunks, activeCues } = useStudioStore();

    const activeStep = steps.findIndex((s) => s.href === pathname) + 1 || currentStep;
    const totalChars = parsedChunks.reduce((acc, chunk) => acc + chunk.text.length, 0);
    const doneAudioCount = parsedChunks.filter((chunk) => chunk.audioUrl).length;
    const totalVisualTargets = parsedChunks.reduce((count, chunk) => count + (chunk.visualCues && chunk.visualCues.length > 0 ? chunk.visualCues.length : 1), 0);
    const enabledVisualTargets = parsedChunks.reduce((count, chunk, chunkIdx) => {
        if (chunk.visualCues && chunk.visualCues.length > 0) {
            return count + chunk.visualCues.filter((_, cueIdx) => activeCues[`${chunkIdx}-${cueIdx}`] !== false).length;
        }
        return count + (activeCues[`${chunkIdx}-default`] !== false ? 1 : 0);
    }, 0);

    const headerBadge = pathname === "/studio" && generatedIdeas.length > 0
        ? {
            icon: <CheckCircle2 size={14} className="text-emerald-300" />,
            text: `${generatedIdeas.length} ไอเดีย`,
            className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-200",
        }
        : pathname === "/studio/script" && scriptText
            ? {
                icon: <Scroll size={14} className="text-violet-300" />,
                text: `${scriptText.length.toLocaleString()} ตัวอักษร • ${parsedChunks.length} scene`,
                className: "border-violet-500/20 bg-violet-500/10 text-violet-200",
            }
            : pathname === "/studio/voice" && parsedChunks.length > 0
                ? {
                    icon: <Volume2 size={14} className="text-emerald-300" />,
                    text: `${totalChars.toLocaleString()} ตัวอักษร • ${doneAudioCount}/${parsedChunks.length} scene`,
                    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-200",
                }
                : pathname === "/studio/visuals" && parsedChunks.length > 0
                    ? {
                        icon: <Image size={14} className="text-amber-300" />,
                        text: `${enabledVisualTargets}/${totalVisualTargets} เป้าหมายที่เปิดใช้งาน`,
                        className: "border-amber-500/20 bg-amber-500/10 text-amber-200",
                    }
                    : null;

    return (
        <div className="min-h-screen flex flex-col relative z-10">
            {/* ── Header + Stepper ── */}
            <header className="border-b border-white/10 bg-black/30 backdrop-blur-md sticky top-0 z-50">
                <div className="relative flex items-center justify-center px-6 py-3 overflow-x-auto">
                    <nav className="flex items-center gap-1 min-w-max">
                        {steps.map((step, i) => {
                            const Icon = step.icon;
                            const isActive = activeStep === step.id;
                            const isDone = activeStep > step.id;
                            return (
                                <div key={step.id} className="flex items-center gap-1 shrink-0">
                                    <Link
                                        href={step.href}
                                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap border ${isActive
                                            ? "bg-white/10 border-purple-500/60 shadow-md shadow-purple-900/30 text-white"
                                            : isDone
                                                ? "border-white/15 text-slate-400 hover:bg-white/5"
                                                : "border-transparent text-slate-500 hover:text-slate-300"
                                            }`}
                                    >
                                        <div
                                            className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                                            style={{ background: isActive || isDone ? step.color + "33" : "rgba(255,255,255,0.05)", border: `1px solid ${isActive || isDone ? step.color + "66" : "transparent"}`, color: isActive || isDone ? step.color : "#64748b" }}
                                        >
                                            {isDone ? "✓" : step.id}
                                        </div>
                                        <Icon size={14} style={{ color: isActive ? step.color : undefined }} />
                                        {step.label}
                                    </Link>
                                    {i < steps.length - 1 && (
                                        <ChevronRight size={14} className="text-slate-700 flex-shrink-0" />
                                    )}
                                </div>
                            );
                        })}
                    </nav>

                    <div className="absolute right-6 top-1/2 -translate-y-1/2 hidden lg:flex items-center gap-2">
                        {headerBadge && (
                            <div className={`inline-flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm ${headerBadge.className}`}>
                                {headerBadge.icon}
                                {headerBadge.text}
                            </div>
                        )}
                        <ServerStatusIndicator />
                    </div>
                </div>
            </header>

            {/* ── Main Content ── */}
            <main className="flex-1 mx-auto w-full max-w-[1600px] px-8 pb-16">
                {children}
            </main>


        </div>
    );
}
