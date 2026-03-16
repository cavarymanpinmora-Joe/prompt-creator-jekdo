"use client";

import { useState } from "react";
import { X, Eye, EyeOff } from "lucide-react";
import { useSettingsStore } from "@/lib/store";

export default function SettingsModal({ onClose }: { onClose: () => void }) {
    const s = useSettingsStore();
    const [showGeminiKey, setShowGeminiKey] = useState(false);
    const [showKieKey, setShowKieKey] = useState(false);

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div className="glass-card w-full max-w-lg max-h-[85vh] overflow-y-auto p-6 relative">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold">⚙️ การตั้งค่า</h2>
                    <button onClick={onClose} className="p-1 hover:text-red-400 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* ─ Section 1: AI Provider ─ */}
                <section className="mb-6 p-4 rounded-xl bg-blue-950/20 border border-blue-500/15">
                    <h3 className="text-sm font-semibold text-blue-300 mb-3">🔷 AI สำหรับสร้างข้อความ</h3>
                    <div className="flex gap-2 mb-3">
                        {(["gemini", "openai"] as const).map((p) => (
                            <button
                                key={p}
                                onClick={() => s.setSettings({ aiProvider: p })}
                                className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-all ${s.aiProvider === p
                                        ? "bg-blue-600/30 border-blue-500/60 text-blue-300"
                                        : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                                    }`}
                            >
                                {p === "gemini" ? "🔷 Gemini" : "🟢 OpenAI"}
                            </button>
                        ))}
                    </div>

                    {s.aiProvider === "gemini" && (
                        <div className="space-y-3">
                            <label className="block text-xs text-slate-400 mb-1">Gemini API Key</label>
                            <div className="relative">
                                <input
                                    type={showGeminiKey ? "text" : "password"}
                                    value={s.geminiApiKey}
                                    onChange={(e) => s.setSettings({ geminiApiKey: e.target.value })}
                                    placeholder="AIza..."
                                    className="pr-10"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowGeminiKey(!showGeminiKey)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                                >
                                    {showGeminiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                                </button>
                            </div>
                            <label className="block text-xs text-slate-400 mt-2 mb-1">โมเดล</label>
                            <select
                                value={s.geminiModel}
                                onChange={(e) => s.setSettings({ geminiModel: e.target.value })}
                            >
                                <option value="gemini-3.1-flash-preview">Gemini 3.1 Flash (Default)</option>
                                <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro</option>
                                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                            </select>
                        </div>
                    )}

                    {s.aiProvider === "openai" && (
                        <div className="space-y-3">
                            <label className="block text-xs text-slate-400 mb-1">OpenAI API Key</label>
                            <input
                                type="password"
                                value={s.openaiApiKey}
                                onChange={(e) => s.setSettings({ openaiApiKey: e.target.value })}
                                placeholder="sk-..."
                            />
                            <label className="block text-xs text-slate-400 mt-2 mb-1">โมเดล</label>
                            <select
                                value={s.openaiModel}
                                onChange={(e) => s.setSettings({ openaiModel: e.target.value })}
                            >
                                <option value="gpt-4o-mini">GPT-4o Mini (Default)</option>
                                <option value="gpt-4o">GPT-4o</option>
                                <option value="gpt-4.1">GPT-4.1</option>
                            </select>
                        </div>
                    )}
                </section>

                {/* ─ Section 2: TTS ─ */}
                <section className="mb-6 p-4 rounded-xl bg-purple-950/20 border border-purple-500/15">
                    <h3 className="text-sm font-semibold text-purple-300 mb-3">🎙️ เสียงพากย์ (TTS)</h3>
                    <div className="flex gap-2 mb-3 flex-wrap">
                        {(["gemini", "kie", "elevenlabs"] as const).map((p) => (
                            <button
                                key={p}
                                onClick={() => s.setSettings({ ttsProvider: p })}
                                className={`flex-1 min-w-[80px] py-2 rounded-xl text-sm font-medium border transition-all ${s.ttsProvider === p
                                        ? "bg-purple-600/30 border-purple-500/60 text-purple-300"
                                        : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                                    }`}
                            >
                                {p === "gemini" ? "🔷 Gemini" : p === "kie" ? "🟣 Kie.ai" : "🟢 ElevenLabs"}
                            </button>
                        ))}
                    </div>
                    {s.ttsProvider === "gemini" && (
                        <select
                            value={s.geminiTtsModel}
                            onChange={(e) => s.setSettings({ geminiTtsModel: e.target.value })}
                        >
                            <option value="gemini-2.5-flash-preview-tts">Flash TTS (เร็ว)</option>
                            <option value="gemini-2.5-pro-preview-tts">Pro TTS (คุณภาพสูง)</option>
                        </select>
                    )}
                </section>

                {/* ─ Section 3: Kie.ai shared key ─ */}
                <section className="mb-6 p-4 rounded-xl bg-white/3 border border-white/10">
                    <h3 className="text-sm font-semibold text-slate-300 mb-3">🔑 Kie.ai API Key (ใช้ร่วม TTS + Image)</h3>
                    <div className="relative">
                        <input
                            type={showKieKey ? "text" : "password"}
                            value={s.kieApiKey}
                            onChange={(e) => s.setSettings({ kieApiKey: e.target.value })}
                            placeholder="Kie.ai API Key"
                            className="pr-10"
                        />
                        <button
                            type="button"
                            onClick={() => setShowKieKey(!showKieKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                        >
                            {showKieKey ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                    </div>
                </section>

                {/* ─ Section 4: Image Provider ─ */}
                <section className="mb-6 p-4 rounded-xl bg-amber-950/20 border border-amber-500/15">
                    <h3 className="text-sm font-semibold text-amber-300 mb-3">🖼️ สร้างรูปภาพ</h3>
                    <div className="flex gap-2 flex-wrap">
                        {(["flux", "kie", "google"] as const).map((p) => (
                            <button
                                key={p}
                                onClick={() => s.setSettings({ imageProvider: p })}
                                className={`flex-1 min-w-[80px] py-2 rounded-xl text-sm font-medium border transition-all ${s.imageProvider === p
                                        ? "bg-amber-600/30 border-amber-500/60 text-amber-300"
                                        : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                                    }`}
                            >
                                {p === "flux" ? "⚡ Flux" : p === "kie" ? "🟣 Kie.ai" : "🔷 Google AI"}
                            </button>
                        ))}
                    </div>
                    {s.imageProvider === "flux" && (
                        <div className="mt-3">
                            <input
                                value={s.fluxBaseUrl}
                                onChange={(e) => s.setSettings({ fluxBaseUrl: e.target.value })}
                                placeholder="https://flux-image-generator.xxxxx.workers.dev"
                            />
                        </div>
                    )}
                    {s.imageProvider === "google" && (
                        <p className="mt-2 text-xs text-slate-500">ใช้ Gemini API Key จากด้านบน • Nano Banana 2 / Imagen 4</p>
                    )}
                </section>

                {/* Save note */}
                <p className="text-xs text-center text-slate-500">
                    การตั้งค่าบันทึกอัตโนมัติใน Browser (localStorage)
                </p>
            </div>
        </div>
    );
}
