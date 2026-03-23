"use client";

import { useStudioStore } from "@/lib/store";
import {
    Lightbulb, Scroll, Mic, Image, Clapperboard,
    Settings, ChevronRight, Activity
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import SettingsModal from "@/components/SettingsModal";

const steps = [
    { id: 1, label: "หาไอเดีย", icon: Lightbulb, href: "/studio", color: "#fbbf24" },
    { id: 2, label: "สร้างบท", icon: Scroll, href: "/studio/script", color: "#a78bfa" },
    { id: 3, label: "สร้างเสียง", icon: Mic, href: "/studio/voice", color: "#8b5cf6" },
    { id: 4, label: "สร้างภาพ", icon: Image, href: "/studio/visuals", color: "#f59e0b" },
    { id: 5, label: "จัดฉาก", icon: Clapperboard, href: "/studio/export", color: "#10b981" },
    { id: 6, label: "คิวงาน", icon: Activity, href: "/studio/status", color: "#3b82f6" },
];

export default function StudioLayout({ children }: { children: React.ReactNode }) {
    const [showSettings, setShowSettings] = useState(false);
    const pathname = usePathname();
    const { currentStep } = useStudioStore();

    const activeStep = steps.findIndex((s) => s.href === pathname) + 1 || currentStep;

    return (
        <div className="min-h-screen flex flex-col relative z-10">
            {/* ── Header ── */}
            <header className="flex items-center justify-between px-6 py-3 border-b border-white/10 bg-black/30 backdrop-blur-md sticky top-0 z-50">
                <Link href="/" className="flex items-center gap-2">
                    <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                        🎬 VAS Studio
                    </span>
                </Link>

                <button
                    onClick={() => setShowSettings(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-sm text-slate-300"
                >
                    <Settings size={16} />
                    ตั้งค่า
                </button>
            </header>

            {/* ── Stepper ── */}
            <nav className="flex items-center justify-center gap-1 px-4 py-4 overflow-x-auto">
                {steps.map((step, i) => {
                    const Icon = step.icon;
                    const isActive = activeStep === step.id;
                    const isDone = activeStep > step.id;
                    return (
                        <div key={step.id} className="flex items-center gap-1">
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

            {/* ── Main Content ── */}
            <main className={`flex-1 mx-auto w-full pb-16 ${pathname === "/studio/export" ? "max-w-[1600px] px-8" : "max-w-3xl px-4"}`}>
                {children}
            </main>

            {/* ── Settings Modal ── */}
            {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
        </div>
    );
}
