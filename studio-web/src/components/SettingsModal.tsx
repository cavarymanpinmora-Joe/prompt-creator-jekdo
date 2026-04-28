"use client";

import { useState } from "react";
import { X, Eye, EyeOff, Key, Mic, Image as ImageIcon, Link as LinkIcon, LogOut, Save } from "lucide-react";
import { useSettingsStore } from "@/lib/store";

export default function SettingsModal({ onClose }: { onClose: () => void }) {
    const s = useSettingsStore();
    const [showGeminiKey, setShowGeminiKey] = useState(false);
    const [showOpenaiKey, setShowOpenaiKey] = useState(false);
    const [showWavespeedLlmKey, setShowWavespeedLlmKey] = useState(false);
    const [showKieKey, setShowKieKey] = useState(false);
    const [showElevenLabsKey, setShowElevenLabsKey] = useState(false);
    const [showWavespeedKey, setShowWavespeedKey] = useState(false);
    const [showHyperealKey, setShowHyperealKey] = useState(false);

    const handleLogout = () => {
        if (confirm("คุณต้องการล้างข้อมูลการตั้งค่าและ API Key ทั้งหมดใช่หรือไม่?")) {
            localStorage.removeItem('studio-settings');
            window.location.reload();
        }
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div className="bg-[#131620] w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-800 shadow-2xl flex flex-col relative">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-800/50 sticky top-0 bg-[#131620]/95 backdrop-blur z-10">
                    <h2 className="text-xl font-bold flex items-center gap-3 text-indigo-400">
                        <span className="text-2xl">⚙️</span> การตั้งค่า (Settings)
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-400 hover:text-white">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-8 space-y-8">
                    {/* ─ Section 1: API Keys ─ */}
                    <section className="p-6 rounded-2xl bg-[#1a1d29] border border-slate-800 text-sm">
                        <h3 className="text-lg font-bold text-blue-400 mb-5 flex items-center gap-2">
                            <Key size={20} className="text-blue-500" /> API Keys
                        </h3>

                        <div className="mb-4">
                            <label className="block text-slate-300 mb-3 flex items-center gap-2">
                                <span className="text-sm">⚙️</span> เลือก AI สำหรับสร้างข้อความ
                            </label>
                            <div className="flex gap-2 mb-5 flex-wrap sm:flex-nowrap">
                                {(["gemini", "openai", "wavespeed", "kie", "hypereal"] as const).map((p) => {
                                    const colors: Record<string, { active: string; dot: string }> = {
                                        gemini: { active: 'border-blue-500', dot: 'bg-blue-500' },
                                        openai: { active: 'border-emerald-500', dot: 'bg-emerald-500' },
                                        wavespeed: { active: 'border-sky-500', dot: 'bg-sky-500' },
                                        kie: { active: 'border-purple-500', dot: 'bg-purple-500' },
                                        hypereal: { active: 'border-cyan-400', dot: 'bg-cyan-400' },
                                    };
                                    const c = colors[p];
                                    return (
                                        <button
                                            key={p}
                                            onClick={() => s.setSettings({ aiProvider: p })}
                                            className={`flex-1 min-w-0 py-3 px-3 rounded-xl font-medium border transition-all flex items-center gap-2 text-xs ${s.aiProvider === p
                                                ? `bg-[#111827] ${c.active} text-white`
                                                : "bg-[#111827] border-slate-800 text-slate-400 hover:bg-slate-800"
                                                }`}
                                        >
                                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${s.aiProvider === p ? c.active : 'border-slate-600'}`}>
                                                {s.aiProvider === p && <div className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />}
                                            </div>
                                            {p === "gemini" ? "Gemini" : p === "openai" ? "OpenAI" : p === "wavespeed" ? "WaveSpeed" : p === "hypereal" ? "Hypereal" : "KIE"}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Dynamic Text AI Config */}
                            {s.aiProvider === "gemini" && (
                                <div className="space-y-4 mb-6">
                                    <div>
                                        <label className="block text-slate-400 mb-2">Gemini API Key</label>
                                        <div className="relative">
                                            <input
                                                type={showGeminiKey ? "text" : "password"}
                                                value={s.geminiApiKey}
                                                onChange={(e) => s.setSettings({ geminiApiKey: e.target.value })}
                                                placeholder=".........................................."
                                                className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 placeholder:text-slate-600 pr-10 focus:outline-none focus:border-blue-500/50"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowGeminiKey(!showGeminiKey)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                            >
                                                {showGeminiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-2">บันทึกในเครื่องเท่านั้น · <a href="https://aistudio.google.com/app/apikey" target="_blank" className="underline hover:text-blue-400">ขอ Key</a></p>
                                    </div>
                                    <div>
                                        <label className="block text-slate-400 mb-2">โมเดล</label>
                                        <select
                                            value={s.geminiModel}
                                            onChange={(e) => s.setSettings({ geminiModel: e.target.value })}
                                            className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500/50 appearance-none"
                                        >
                                            <option value="gemini-3-flash-preview">Gemini 3 Flash (Default)</option>
                                            <option value="gemini-3.1-pro-preview">Gemini 3.1 Pro</option>
                                            <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            {s.aiProvider === "openai" && (
                                <div className="space-y-4 mb-6">
                                    <div>
                                        <label className="block text-slate-400 mb-2">OpenAI API Key</label>
                                        <div className="relative">
                                            <input
                                                type={showOpenaiKey ? "text" : "password"}
                                                value={s.openaiApiKey}
                                                onChange={(e) => s.setSettings({ openaiApiKey: e.target.value })}
                                                placeholder="sk-.........................................."
                                                className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 placeholder:text-slate-600 pr-10 focus:outline-none focus:border-blue-500/50"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowOpenaiKey(!showOpenaiKey)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                            >
                                                {showOpenaiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-2">บันทึกในเครื่องเท่านั้น · <a href="https://platform.openai.com/api-keys" target="_blank" className="underline hover:text-blue-400">ขอ Key</a></p>
                                    </div>
                                    <div>
                                        <label className="block text-slate-400 mb-2">โมเดล</label>
                                        <select
                                            value={s.openaiModel}
                                            onChange={(e) => s.setSettings({ openaiModel: e.target.value })}
                                            className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500/50 appearance-none"
                                        >
                                            <option value="gpt-4o-mini">GPT-4o Mini (Default)</option>
                                            <option value="gpt-4o">GPT-4o</option>
                                            <option value="gpt-4.5-preview">GPT-4.5</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            {s.aiProvider === "wavespeed" && (
                                <div className="space-y-4 mb-6">
                                    <div>
                                        <label className="block text-slate-400 mb-2">WaveSpeed LLM API Key</label>
                                        <div className="relative">
                                            <input
                                                type={showWavespeedLlmKey ? "text" : "password"}
                                                value={s.wavespeedLlmApiKey}
                                                onChange={(e) => s.setSettings({ wavespeedLlmApiKey: e.target.value })}
                                                placeholder=".........................................."
                                                className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 placeholder:text-slate-600 pr-10 focus:outline-none focus:border-blue-500/50"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowWavespeedLlmKey(!showWavespeedLlmKey)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                            >
                                                {showWavespeedLlmKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-2">บันทึกในเครื่องเท่านั้น · <a href="https://wavespeed.ai" target="_blank" className="underline hover:text-blue-400">ขอ Key</a></p>
                                    </div>
                                    <div>
                                        <label className="block text-slate-400 mb-2">โมเดล</label>
                                        <select
                                            value={s.wavespeedLlmModel}
                                            onChange={(e) => s.setSettings({ wavespeedLlmModel: e.target.value })}
                                            className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500/50 appearance-none"
                                        >
                                            <option value="anthropic/claude-sonnet-4.6">Claude Sonnet 4.6 (Default)</option>
                                            <option value="openai/gpt-5.4">GPT-5.4</option>
                                            <option value="google/gemini-3.1-pro-preview">Gemini 3.1 Pro Preview</option>
                                            <option value="google/gemini-3-flash-preview">Gemini 3 Flash Preview</option>
                                        </select>
                                        <p className="text-xs text-slate-500 mt-2">รองรับหลาย model ผ่าน WaveSpeed LLM Gateway</p>
                                    </div>
                                </div>
                            )}

                            {s.aiProvider === "kie" && (
                                <div className="space-y-4 mb-6">
                                    <div>
                                        <label className="block text-slate-400 mb-2">Kie.ai API Key</label>
                                        <div className="relative">
                                            <input
                                                type={showKieKey ? "text" : "password"}
                                                value={s.kieApiKey}
                                                onChange={(e) => s.setSettings({ kieApiKey: e.target.value })}
                                                placeholder="วาง API Key จาก kie.ai"
                                                className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 placeholder:text-slate-600 pr-10 focus:outline-none focus:border-purple-500/50"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowKieKey(!showKieKey)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                            >
                                                {showKieKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-2">ใช้ร่วม TTS + Image + Claude · <a href="https://kie.ai" target="_blank" className="underline hover:text-purple-400">ขอ Key</a></p>
                                    </div>
                                    <div>
                                        <label className="block text-slate-400 mb-2">โมเดล</label>
                                        <select
                                            value={s.kieClaudeModel}
                                            onChange={(e) => s.setSettings({ kieClaudeModel: e.target.value })}
                                            className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500/50 appearance-none"
                                        >
                                            <option value="claude-sonnet-4-6">Claude Sonnet 4.6</option>
                                            <option value="claude-opus-4-6">Claude Opus 4.6</option>
                                            <option value="gpt-5-4">GPT 5.4</option>
                                            <option value="gemini-3.1-pro">Gemini 3.1 Pro</option>
                                            <option value="gemini-3-flash">Gemini 3 Flash</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            {s.aiProvider === "hypereal" && (
                                <div className="space-y-4 mb-6">
                                    <div>
                                        <label className="block text-slate-400 mb-2">Hypereal API Key</label>
                                        <div className="relative">
                                            <input
                                                type={showHyperealKey ? "text" : "password"}
                                                value={s.hyperealApiKey}
                                                onChange={(e) => s.setSettings({ hyperealApiKey: e.target.value })}
                                                placeholder="ck_.........................................."
                                                className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 placeholder:text-slate-600 pr-10 focus:outline-none focus:border-cyan-500/50"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowHyperealKey(!showHyperealKey)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                            >
                                                {showHyperealKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-2">สำหรับขอ APIKEY · <a href="https://hypereal.cloud/manage-api-keys" target="_blank" className="underline hover:text-cyan-400">ขอ Key</a></p>
                                    </div>
                                    <div>
                                        <label className="block text-slate-400 mb-2">โมเดล</label>
                                        <select
                                            value={s.hyperealModel}
                                            onChange={(e) => s.setSettings({ hyperealModel: e.target.value })}
                                            className="w-full bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-500/50 appearance-none"
                                        >
                                            <option value="claude-sonnet-4-6">Claude Sonnet 4.6 (Default)</option>
                                            <option value="gpt-5.5">GPT-5.5</option>
                                            <option value="gpt-5.4">GPT-5.4</option>
                                            <option value="gemini-3.1-pro">Gemini 3.1 Pro</option>
                                            <option value="gemini-3-flash">Gemini 3 Flash</option>
                                        </select>
                                    </div>
                                </div>
                            )}
                        </div>

                    </section>

                    {/* ─ Section 2: Text-to-Speech ─ */}
                    <section className="p-6 rounded-2xl bg-[#1a1c29] border border-slate-800 text-sm">
                        <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
                            <Mic size={20} className="text-purple-400" /> เสียงพากย์ (Text-to-Speech)
                        </h3>

                        <label className="block text-slate-400 mb-3">เลือก TTS Provider</label>
                        <div className="flex gap-4 mb-5 flex-wrap sm:flex-nowrap">
                            {(["gemini", "kie", "elevenlabs"] as const).map((p) => (
                                <button
                                    key={p}
                                    onClick={() => s.setSettings({ ttsProvider: p })}
                                    className={`flex-1 min-w-[120px] py-3 px-4 rounded-xl font-medium border transition-all flex items-center justify-center sm:justify-start gap-3 ${s.ttsProvider === p
                                        ? "bg-[#111827] border-purple-500 text-white"
                                        : "bg-[#111827] border-slate-800 text-slate-400 hover:bg-slate-800"
                                        }`}
                                >
                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${s.ttsProvider === p ? 'border-purple-500' : 'border-slate-600'}`}>
                                        {s.ttsProvider === p && <div className="w-2 h-2 rounded-full bg-purple-500" />}
                                    </div>
                                    {p === "gemini" ? "🔷 Gemini" : p === "kie" ? "🟣 Kie.ai" : "🟢 ElevenLabs"}
                                </button>
                            ))}
                        </div>

                        {s.ttsProvider === "gemini" && (
                            <div className="mt-4">
                                <select
                                    value={s.geminiTtsModel}
                                    onChange={(e) => s.setSettings({ geminiTtsModel: e.target.value })}
                                    className="w-full sm:w-1/2 bg-[#111827] border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500/50 appearance-none text-white"
                                >
                                    <option value="gemini-2.5-flash-preview-tts">Flash TTS (เร็ว)</option>
                                    <option value="gemini-2.5-pro-preview-tts">Pro TTS (คุณภาพสูง)</option>
                                </select>
                            </div>
                        )}

                        {s.ttsProvider === "kie" && (
                            <p className="text-sm text-purple-400/80 mt-2 flex items-center gap-1.5 p-3 bg-purple-900/10 rounded-xl border border-purple-900/30">
                                <LinkIcon size={14} /> ใช้ Kie.ai API Key จากด้านบน
                            </p>
                        )}

                        {s.ttsProvider === "elevenlabs" && (
                            <div className="mt-4 p-4 rounded-xl bg-[#111827] border border-slate-800">
                                <label className="block text-slate-300 mb-2 font-medium">ElevenLabs API Key</label>
                                <div className="relative">
                                    <input
                                        type={showElevenLabsKey ? "text" : "password"}
                                        value={s.elevenLabsApiKey}
                                        onChange={(e) => s.setSettings({ elevenLabsApiKey: e.target.value })}
                                        placeholder="วาง API Key จาก ElevenLabs"
                                        className="w-full bg-[#111827] border border-slate-700 rounded-xl px-4 py-3 placeholder:text-slate-600 pr-10 focus:outline-none focus:border-emerald-500/50"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowElevenLabsKey(!showElevenLabsKey)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                    >
                                        {showElevenLabsKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* ─ Section 3: Image Generation ─ */}
                    <section className="p-6 rounded-2xl bg-[#1f1a18] border border-slate-800 text-sm mb-4">
                        <h3 className="text-lg font-bold text-amber-400 mb-5 flex items-center gap-2">
                            <ImageIcon size={20} className="text-amber-500" /> สร้างรูปภาพ (Image Generation)
                        </h3>

                        <label className="block text-slate-400 mb-3">เลือก Image Provider</label>
                        <div className="flex gap-3 mb-5 flex-wrap">
                            {(["flux", "kie", "google", "wavespeed"] as const).map((p) => (
                                <button
                                    key={p}
                                    onClick={() => s.setSettings({ imageProvider: p })}
                                    className={`flex-1 min-w-[120px] py-3 px-4 rounded-xl font-medium border transition-all flex items-center justify-center sm:justify-start gap-3 ${s.imageProvider === p
                                        ? "bg-[#111827] border-amber-500 text-white"
                                        : "bg-[#111827] border-slate-800 text-slate-400 hover:bg-slate-800"
                                        }`}
                                >
                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${s.imageProvider === p ? 'border-amber-500' : 'border-slate-600'}`}>
                                        {s.imageProvider === p && <div className="w-2 h-2 rounded-full bg-amber-500" />}
                                    </div>
                                    {p === "flux" ? "⚡ Flux" : p === "kie" ? "🟣 Kie.ai" : p === "google" ? "🔷 Google AI" : "🌊 WaveSpeed"}
                                </button>
                            ))}
                        </div>

                        {s.imageProvider === "kie" && (
                            <p className="text-sm text-amber-400/80 mt-2 flex items-center gap-1.5 p-3 bg-amber-900/10 rounded-xl border border-amber-900/30">
                                <LinkIcon size={14} /> ใช้ Kie.ai API Key จากด้านบน
                            </p>
                        )}

                        {s.imageProvider === "flux" && (
                            <div className="mt-4 p-4 rounded-xl bg-[#111827] border border-slate-800">
                                <label className="block text-amber-300 mb-2 font-medium">Flux Base URL</label>
                                <input
                                    value={s.fluxBaseUrl}
                                    onChange={(e) => s.setSettings({ fluxBaseUrl: e.target.value })}
                                    placeholder="https://flux-image-generator.xxxxx.workers.dev"
                                    className="w-full bg-[#111827] border border-slate-700 rounded-xl px-4 py-3 placeholder:text-slate-600 focus:outline-none focus:border-amber-500/50"
                                />
                            </div>
                        )}

                        {s.imageProvider === "google" && (
                            <p className="text-sm text-blue-400/80 mt-2 flex items-center gap-1.5 p-3 bg-blue-900/10 rounded-xl border border-blue-900/30">
                                <LinkIcon size={14} /> ใช้ Gemini API Key จากด้านบน (Nano Banana 2 / Imagen 4)
                            </p>
                        )}

                        {s.imageProvider === "wavespeed" && (
                            <div className="mt-4 p-4 rounded-xl bg-[#111827] border border-slate-700 space-y-4">
                                <div>
                                    <label className="block text-amber-300 mb-2 font-medium flex items-center gap-2">
                                        🌊 WaveSpeed API Key
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showWavespeedKey ? "text" : "password"}
                                            value={s.wavespeedApiKey}
                                            onChange={(e) => s.setSettings({ wavespeedApiKey: e.target.value })}
                                            placeholder="วาง API Key จาก wavespeed.ai"
                                            className="w-full bg-[#0d1117] border border-slate-700 rounded-xl px-4 py-3 placeholder:text-slate-600 pr-10 focus:outline-none focus:border-amber-500/50"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowWavespeedKey(!showWavespeedKey)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                        >
                                            {showWavespeedKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-2">บันทึกในเครื่องเท่านั้น · <a href="https://wavespeed.ai" target="_blank" className="underline hover:text-amber-400">ขอ Key</a></p>
                                </div>
                                <div>
                                    <label className="block text-slate-400 mb-2">เลือก Model</label>
                                    <select
                                        value={s.wavespeedImageModel}
                                        onChange={(e) => s.setSettings({ wavespeedImageModel: e.target.value })}
                                        className="w-full bg-[#0d1117] border border-slate-700 rounded-xl px-4 py-3 focus:outline-none focus:border-amber-500/50 appearance-none text-white"
                                    >
                                        <option value="wavespeed-ai/z-image/turbo">Z-Image Turbo (เร็ว · $0.005/รูป)</option>
                                        <option value="wavespeed-ai/flux-2-klein-9b/text-to-image">FLUX.2 Klein 9B (คุณภาพสูง)</option>
                                        <option value="google/nano-banana-2/text-to-image">Google Nano Banana 2</option>
                                    </select>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* ─ Section 4: Whisper (Subtitle) ─ */}
                    <section className="p-6 rounded-2xl bg-[#1e293b]/50 border border-slate-800 text-sm mb-4">
                        <h3 className="text-lg font-bold text-teal-400 mb-5 flex items-center gap-2">
                            <span className="text-xl">📝</span> ระบบแปลงเสียงเป็นข้อความ (Whisper)
                        </h3>

                        <label className="block text-slate-400 mb-3">เลือกแบบ Provider</label>
                        <div className="flex gap-4 mb-5 flex-wrap sm:flex-nowrap">
                            {(["groq", "openai"] as const).map((p) => (
                                <button
                                    key={p}
                                    onClick={() => s.setSettings({ whisperProvider: p })}
                                    className={`flex-1 min-w-[120px] py-3 px-4 rounded-xl font-medium border transition-all flex items-center justify-center sm:justify-start gap-3 ${s.whisperProvider === p
                                        ? "bg-[#111827] border-teal-500 text-white"
                                        : "bg-[#111827] border-slate-800 text-slate-400 hover:bg-slate-800"
                                        }`}
                                >
                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${s.whisperProvider === p ? 'border-teal-500' : 'border-slate-600'}`}>
                                        {s.whisperProvider === p && <div className="w-2 h-2 rounded-full bg-teal-500" />}
                                    </div>
                                    {p === "groq" ? "🚀 Groq (ฟรี)" : "🌟 OpenAI (เสถียรสุด)"}
                                </button>
                            ))}
                        </div>

                        {s.whisperProvider === "groq" && (
                            <div className="mt-4 p-4 rounded-xl bg-[#111827] border border-slate-800">
                                <label className="block text-slate-300 mb-2 font-medium flex items-center gap-2">Groq API Key</label>
                                <input
                                    type="password"
                                    value={s.groqApiKey}
                                    onChange={(e) => s.setSettings({ groqApiKey: e.target.value })}
                                    placeholder="วาง API Key จาก groq.com"
                                    className="w-full bg-[#0d1117] border border-slate-700 rounded-xl px-4 py-3 placeholder:text-slate-600 focus:outline-none focus:border-teal-500/50"
                                />
                                <p className="text-xs text-slate-500 mt-2">รุ่น whisper-large-v3 (วิเคราะห์เร็วมาก 1-2 วินาทีเสร็จ)</p>
                            </div>
                        )}

                        {s.whisperProvider === "openai" && (
                            <div className="mt-4 p-4 rounded-xl bg-[#111827] border border-slate-800">
                                <label className="block text-slate-300 mb-2 font-medium flex items-center gap-2">OpenAI API Key <span className="text-xs text-slate-500 font-normal">(ใช้ร่วมกับกล่องบนสุดได้เลย)</span></label>
                                <p className="text-sm text-slate-400">
                                    ระบบจะดึง OpenAI Key จากการตั้งค่าอันบนสุดมาใช้โดยอัตโนมัติ 
                                </p>
                            </div>
                        )}
                    </section>

                    {/* ─ Section 5: Cloud Render ─ */}
                    <section className="p-6 rounded-2xl bg-[#1e1e2d] border border-slate-800 text-sm">
                        <h3 className="text-lg font-bold text-indigo-400 mb-5 flex items-center gap-2">
                            <span className="text-xl">🖥️</span> เครื่องเรนเดอร์ (Cloud Render)
                        </h3>
                        <div>
                            <label className="block text-slate-400 mb-2 font-medium">Cloud Render API (URL)</label>
                            <input
                                value={s.cloudRenderApi}
                                onChange={(e) => s.setSettings({ cloudRenderApi: e.target.value })}
                                placeholder="http://136.110.57.246:3001"
                                className="w-full bg-[#111827] border border-slate-700 rounded-xl px-4 py-3 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50"
                            />
                            <p className="text-xs text-slate-500 mt-2">ระบุ URL ของเซิร์ฟเวอร์เรนเดอร์ เช่น <code>http://your-ip:3001</code></p>
                        </div>
                    </section>
                </div>

                {/* Footer Buttons */}
                <div className="p-6 border-t border-slate-800/50 bg-[#131620]/95 backdrop-blur flex justify-between items-center sticky bottom-0 z-10 rounded-b-3xl">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-5 py-3 text-sm font-medium text-red-400 hover:text-white hover:bg-red-500/20 rounded-xl transition-all"
                    >
                        <LogOut size={16} /> <span className="hidden sm:inline">ล้างข้อมูลทั้งหมด (Logout)</span><span className="sm:hidden">Logout</span>
                    </button>

                    <button
                        onClick={async () => {
                            // Sync to cloud
                            try {
                                const state = useSettingsStore.getState();
                                const toSync = {
                                    aiProvider: state.aiProvider,
                                    geminiApiKey: state.geminiApiKey,
                                    geminiModel: state.geminiModel,
                                    openaiApiKey: state.openaiApiKey,
                                    openaiModel: state.openaiModel,
                                    wavespeedLlmApiKey: state.wavespeedLlmApiKey,
                                    wavespeedLlmModel: state.wavespeedLlmModel,
                                    kieClaudeModel: state.kieClaudeModel,
                                    hyperealApiKey: state.hyperealApiKey,
                                    hyperealModel: state.hyperealModel,
                                    ttsProvider: state.ttsProvider,
                                    kieApiKey: state.kieApiKey,
                                    elevenLabsApiKey: state.elevenLabsApiKey,
                                    geminiTtsModel: state.geminiTtsModel,
                                    imageProvider: state.imageProvider,
                                    fluxBaseUrl: state.fluxBaseUrl,
                                    fluxModel: state.fluxModel,
                                    kieImageModel: state.kieImageModel,
                                    googleImageModel: state.googleImageModel,
                                    wavespeedApiKey: state.wavespeedApiKey,
                                    wavespeedImageModel: state.wavespeedImageModel,
                                    whisperProvider: state.whisperProvider,
                                    groqApiKey: state.groqApiKey,
                                    cloudRenderApi: state.cloudRenderApi,
                                    autoShutdownEnabled: state.autoShutdownEnabled,
                                    hostGender: state.hostGender,
                                    ttsCustomRules: state.ttsCustomRules,
                                };
                                await fetch('/api/user/settings', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify(toSync),
                                });
                            } catch (e) {
                                console.warn('Cloud sync failed (offline?):', e);
                            }
                            onClose();
                        }}
                        className="flex items-center gap-2 px-8 py-3 text-sm font-bold text-white bg-indigo-500 hover:bg-indigo-400 rounded-xl shadow-[0_0_15px_rgba(99,102,241,0.3)] transition-all"
                    >
                        <Save size={16} /> บันทึกการตั้งค่า
                    </button>
                </div>
            </div>
        </div>
    );
}
