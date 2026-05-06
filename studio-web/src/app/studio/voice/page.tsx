"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Mic, Loader2, ArrowLeft, ArrowRight, Volume2, Copy, Download, Upload, Sparkles, MessageSquareQuote, Key, Eye, EyeOff, Save } from "lucide-react";
import { useStudioStore, usePersonaStore, useSettingsStore, ELEVENLABS_V3_VOICES, TTS_TONE_PRESETS } from "@/lib/store";
import { generateTTS, generateVoiceToneRecommendation } from "@/lib/api";
import LoadingOverlay from "@/components/LoadingOverlay";

const GEMINI_VOICES = [
    { id: "Kore", label: "Kore (หญิง - หนักแน่น, มั่นใจ)" },
    { id: "Charon", label: "Charon (ชาย - ทรงพลัง)" },
    { id: "Fenrir", label: "Fenrir (ชาย - หนักแน่น)" },
    { id: "Alnilam", label: "Alnilam (ชาย - หนักแน่น, จริงจัง)" },
    { id: "Aoede", label: "Aoede (หญิง - นุ่มนวล)" },
    { id: "Leda", label: "Leda (หญิง - สดใส)" },
    { id: "Puck", label: "Puck (หญิง - กระฉับกระเฉง)" },
];

export default function VoicePage() {
    const router = useRouter();
    const {
        parsedChunks, updateChunk, setStep,
        voiceTone, setVoiceTone, scriptText,
        tonePreset, setTonePreset,
        selectedVoice, setSelectedVoice,
        recommendedVoiceLabel, setRecommendedVoiceLabel,
        shortMode, setShortMode
    } = useStudioStore();
    const { studioPersonas, activeStudioPersona } = usePersonaStore();
    const { ttsProvider, elevenLabsApiKey, kieApiKey, geminiApiKey, setSettings } = useSettingsStore();

    // State initialization
    const [generatingAll, setGeneratingAll] = useState(false);
    const [isGeneratingTone, setIsGeneratingTone] = useState(false);
    const [generatingProgress, setGeneratingProgress] = useState<{ current: number; total: number } | null>(null);
    const [loadingIdx, setLoadingIdx] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [showKeyEdit, setShowKeyEdit] = useState(false);
    const [keyEditValue, setKeyEditValue] = useState("");
    const [showKeyText, setShowKeyText] = useState(false);

    // Helper: get current provider's key info
    const getKeyInfo = () => {
        if (ttsProvider === 'kie') return { label: 'Kie.ai API Key', currentKey: kieApiKey || '', field: 'kieApiKey' as const };
        if (ttsProvider === 'elevenlabs') return { label: 'ElevenLabs API Key', currentKey: elevenLabsApiKey || '', field: 'elevenLabsApiKey' as const };
        return { label: 'Gemini API Key', currentKey: geminiApiKey || '', field: 'geminiApiKey' as const };
    };

    const handleOpenKeyEdit = () => {
        setKeyEditValue(getKeyInfo().currentKey);
        setShowKeyEdit(true);
        setShowKeyText(false);
    };

    const handleSaveKey = () => {
        const { field } = getKeyInfo();
        setSettings({ [field]: keyEditValue.trim() } as any);
        setShowKeyEdit(false);
    };

    // Auto-select valid default voice when TTS Provider changes
    useEffect(() => {
        if (ttsProvider === 'gemini') {
            const isGeminiVoice = GEMINI_VOICES.some(v => v.id === selectedVoice);
            if (!isGeminiVoice) setSelectedVoice('Kore');
        } else {
            const isElevenLabsVoice = ELEVENLABS_V3_VOICES.some(v => v.id === selectedVoice);
            if (!isElevenLabsVoice) setSelectedVoice('UgBBYS2sOqTuMpoF3BR0'); // Default to Mark
        }
    }, [ttsProvider, selectedVoice, setSelectedVoice]);

    async function generateVoiceForChunk(idx: number) {
        const chunk = parsedChunks[idx];
        if (!chunk?.text) return;
        setLoadingIdx(idx);
        try {
            const buffer = await generateTTS(chunk.text, selectedVoice);
            const blob = new Blob([buffer], { type: "audio/wav" });
            const url = URL.createObjectURL(blob);

            // Clean cue text for filename (use cue instead of text)
            const cueText = chunk.cue ? chunk.cue.replace(/[^a-zA-Z0-9ก-๛]/g, "").trim() : "";
            const filename = `Scene${idx + 1}${cueText ? "_" + cueText : ""}.wav`;

            updateChunk(idx, { audioBlob: blob, audioUrl: url, audioFilename: filename });
        } catch (e: unknown) {
            setError(`Scene ${idx + 1}: ${e instanceof Error ? e.message : String(e)} `);
        } finally {
            setLoadingIdx(null);
        }
    }

    async function generateAll() {
        setGeneratingAll(true);
        setError("");
        const total = parsedChunks.length;
        for (let i = 0; i < total; i++) {
            setGeneratingProgress({ current: i + 1, total });
            if (parsedChunks[i]?.audioUrl) continue;
            await generateVoiceForChunk(i);
        }
        setGeneratingAll(false);
        setGeneratingProgress(null);
    }

    // Short Mode: Generate combined voice from all chunks as one TTS call
    async function generateCombinedVoice() {
        if (parsedChunks.length === 0) return;
        setGeneratingAll(true);
        setError("");
        try {
            // Combine all chunk texts into one narration
            const combinedText = parsedChunks.map(c => c.text).join('\n');
            const buffer = await generateTTS(combinedText, selectedVoice);
            const blob = new Blob([buffer], { type: "audio/wav" });
            const url = URL.createObjectURL(blob);

            // Store combined audio on chunk[0] only
            updateChunk(0, {
                audioBlob: blob,
                audioUrl: url,
                audioFilename: 'combined_voice.wav',
                text: combinedText, // full combined text for subtitle
            });

            // Clear audio from other chunks (they share chunk[0]'s audio)
            for (let i = 1; i < parsedChunks.length; i++) {
                updateChunk(i, { audioBlob: undefined, audioUrl: undefined, audioFilename: undefined });
            }
        } catch (e: unknown) {
            setError(`สร้างเสียงผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setGeneratingAll(false);
        }
    }

    async function handleGenerateTone() {
        setIsGeneratingTone(true);
        setError("");
        try {
            const personaPrompt = studioPersonas[activeStudioPersona]?.rolePrompt || "";
            const rec = await generateVoiceToneRecommendation(scriptText, personaPrompt);
            setVoiceTone(rec.prompt);
            if (rec.voiceId) {
                setSelectedVoice(rec.voiceId);
                const voiceInfo = GEMINI_VOICES.find(v => v.id === rec.voiceId);
                if (voiceInfo) {
                    setRecommendedVoiceLabel(`[${voiceInfo.id} แนะนำ]`);
                } else {
                    setRecommendedVoiceLabel(`[${rec.voiceId} แนะนำ]`);
                }
            }
        } catch (err: any) {
            setError(err.message || "เกิดข้อผิดพลาดในการแนะนำ Voice Tone");
        } finally {
            setIsGeneratingTone(false);
        }
    }

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        alert("คัดลอกข้อความแล้ว!");
    };

    const handleCustomAudioUpload = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        updateChunk(idx, { audioBlob: file, audioUrl: url, audioFilename: file.name });
    };

    // Calculate Global Stats
    const totalChars = parsedChunks.reduce((acc, chunk) => acc + chunk.text.length, 0);
    const doneCount = parsedChunks.filter(c => c.audioUrl).length;


    return (
        <div className="step-panel pt-4">
            {shortMode && (
                <div className="mb-4 flex items-center justify-between rounded-2xl border border-pink-500/30 bg-gradient-to-r from-pink-600/20 to-violet-600/20 px-4 py-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-pink-200">
                        🎬 <span>Short Mode เปิดอยู่</span>
                        <span className="text-[10px] text-pink-400/70">(V2: VOICE → TTS | SUB → subtitle | BROLL → ภาพ | TEXT → trigger)</span>
                    </div>
                    <button onClick={() => setShortMode(false)}
                        className="rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-300 transition-all hover:bg-white/20">
                        ปิด Short Mode
                    </button>
                </div>
            )}

            <div className="grid items-start gap-6 xl:grid-cols-[minmax(300px,1.5fr)_minmax(0,3.5fr)]">
                <div className="space-y-4 xl:sticky xl:top-24">
            <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.16)]">
                <div className="flex flex-col gap-3">
                    <div>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">TTS Control</div>
                        <h2 className="mt-2 flex items-center gap-2 text-xl font-bold text-white">
                            <Mic className="text-purple-400" size={20} />
                            ตั้งค่าก่อนสร้างเสียง
                        </h2>                        
                    </div>
                    <div className="inline-flex items-center gap-2 self-start rounded-2xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-slate-300">
                        {shortMode && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-600/30 border border-pink-500/40 text-pink-300">🎬 Short Mode</span>
                        )}
                        <span>รวม {totalChars.toLocaleString()} ตัวอักษร</span>
                    </div>
                </div>

                <div className="mb-6 flex gap-4 flex-wrap">
                    <div className="flex-1 min-w-[200px]">
                        <label className="block text-xs text-slate-400 mb-1">เลือกค่าย (Provider)</label>
                        <select
                            value={ttsProvider}
                            onChange={(e) => setSettings({ ttsProvider: e.target.value as 'gemini' | 'kie' | 'elevenlabs' })}
                            className="w-full bg-[#111827] border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500/50 mb-3"
                        >
                            <option value="gemini">🔷 Gemini</option>
                            <option value="kie">🟣 Kie.ai</option>
                            <option value="elevenlabs">🟢 ElevenLabs</option>
                        </select>

                        <label className="block text-xs text-slate-400 mb-1">เสียงผู้ช่วยนักพากย์ (Voice Model)</label>
                        {ttsProvider === 'gemini' ? (
                            <select
                                value={selectedVoice}
                                onChange={(e) => setSelectedVoice(e.target.value)}
                                className="w-full bg-[#111827] border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500/50"
                            >
                                {GEMINI_VOICES.map((v) => (
                                    <option key={v.id} value={v.id}>{v.label}</option>
                                ))}
                            </select>
                        ) : (
                            <select
                                value={selectedVoice}
                                onChange={(e) => setSelectedVoice(e.target.value)}
                                className="w-full bg-[#111827] border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500/50"
                            >
                                <optgroup label="⭐ แนะนำ">
                                    {ELEVENLABS_V3_VOICES.filter(v => v.category === '⭐ แนะนำ').map(v => (
                                        <option key={v.id} value={v.id}>{v.name} — {v.desc} ({v.gender})</option>
                                    ))}
                                </optgroup>
                                <optgroup label="🔥 Popular (Kie / ElevenLabs)">
                                    {ELEVENLABS_V3_VOICES.filter(v => v.category === '🔥 Popular').map(v => (
                                        <option key={v.id} value={v.id}>{v.name} — {v.desc} ({v.gender})</option>
                                    ))}
                                </optgroup>
                            </select>
                        )}

                        {/* Warnings, Badges & Inline Key Edit */}
                        <div className="mt-3 space-y-2">
                            <div className="flex flex-wrap gap-2 items-center">
                                {/* Key status badge */}
                                {(() => {
                                    const { currentKey, label } = getKeyInfo();
                                    return currentKey ? (
                                        <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded flex items-center gap-1">
                                            <Key size={10} /> ●●●●{currentKey.slice(-4)}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-yellow-500 bg-yellow-500/10 px-2 py-1 rounded">⚠️ ยังไม่มี {label}</span>
                                    );
                                })()}
                                <button
                                    onClick={handleOpenKeyEdit}
                                    className="text-xs flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/10 border border-purple-500/30 text-purple-300 hover:bg-purple-500/20 transition-all"
                                >
                                    <Key size={11} /> แก้ไข Key
                                </button>
                                {ttsProvider === 'gemini' && recommendedVoiceLabel && (
                                    <div className="px-3 py-1.5 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-300 text-xs font-medium flex items-center gap-1.5 shadow-[0_0_10px_rgba(59,130,246,0.2)]">
                                        <Sparkles size={12} />
                                        {recommendedVoiceLabel}
                                    </div>
                                )}
                            </div>

                            {/* Inline Key Edit Panel */}
                            {showKeyEdit && (
                                <div className="flex gap-2 items-center mt-1">
                                    <div className="relative flex-1">
                                        <input
                                            type={showKeyText ? 'text' : 'password'}
                                            value={keyEditValue}
                                            onChange={(e) => setKeyEditValue(e.target.value)}
                                            placeholder={`วาง ${getKeyInfo().label} ที่นี่...`}
                                            className="w-full bg-black/40 border border-purple-500/40 rounded-lg px-3 py-2 text-sm text-white pr-9 focus:outline-none focus:border-purple-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowKeyText(v => !v)}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                                        >
                                            {showKeyText ? <EyeOff size={14} /> : <Eye size={14} />}
                                        </button>
                                    </div>
                                    <button
                                        onClick={handleSaveKey}
                                        className="px-3 py-2 rounded-lg bg-purple-600/40 border border-purple-500/50 text-purple-200 text-sm font-semibold hover:bg-purple-600/60 transition-all flex items-center gap-1.5 whitespace-nowrap"
                                    >
                                        <Save size={13} /> Save
                                    </button>
                                    <button
                                        onClick={() => setShowKeyEdit(false)}
                                        className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-slate-400 text-sm hover:bg-white/10 transition-all"
                                    >
                                        ยกเลิก
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {error && <p className="text-red-400 text-sm mb-3 bg-red-500/10 border border-red-500/20 p-2 rounded-lg">{error}</p>}

                <button
                    onClick={shortMode ? generateCombinedVoice : generateAll}
                    disabled={generatingAll || parsedChunks.length === 0}
                    className="w-full py-3.5 rounded-xl font-bold text-lg text-white bg-gradient-to-br from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                >
                    {generatingAll ? (
                        <><Loader2 size={20} className="animate-spin" /> กำลังสร้างเสียง...</>
                    ) : shortMode ? (
                        <><Volume2 size={20} /> 🎬 สร้างเสียงก้อนเดียว (รวมทุกบท)</>
                    ) : (
                        <><Volume2 size={20} /> สร้างเสียงทั้งหมด{parsedChunks.length > 0 ? ` (${parsedChunks.length} ฉาก)` : ''}</>
                    )}
                </button>
            </div>

            {/* Tone Generator Panel (Moved below TTS) */}
            {ttsProvider === 'gemini' && (
                <div className="rounded-[24px] border border-blue-500/20 bg-blue-500/[0.06] p-5 shadow-[0_16px_50px_rgba(0,0,0,0.16)]">
                    <div className="mb-4 flex flex-col gap-3">
                        <div>
                            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">Voice Tone</div>
                            <h2 className="mt-2 flex items-center gap-2 text-xl font-bold text-blue-100">
                            <MessageSquareQuote size={18} className="text-blue-400" />
                            โทนเสียง (Voice Tone Prompt)
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-slate-300">ให้ AI แนะนำเสียงและโทนพากย์ที่เหมาะกับช่อง แล้วปรับแก้ข้อความแนะนำได้อิสระ</p>
                        </div>

                        <button
                            onClick={handleGenerateTone}
                            disabled={isGeneratingTone || !scriptText}
                            className="px-4 py-2 rounded-xl text-sm font-medium bg-blue-600/20 border border-blue-500/30 text-blue-300 hover:bg-blue-600/40 transition-all flex items-center gap-2 disabled:opacity-50"
                        >
                            {isGeneratingTone ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                            AI แนะนำเสียง + โทนพากย์
                        </button>
                    </div>
                    <div>
                        <label className="block text-xs text-white/40 uppercase tracking-widest font-bold mb-2">แก้ไข Tone Prompt ได้อิสระ</label>
                        <textarea
                            value={voiceTone}
                            onChange={(e) => setVoiceTone(e.target.value)}
                            placeholder="คลิก 'AI แนะนำ' ด้านบนเพื่อค้นหาเสียงที่เข้ากับช่องของคุณ หรือพิมพ์คำสั่งเสียงพากย์ของคุณเองที่นี่..."
                            className="w-full h-24 bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white/90 focus:outline-none focus:border-blue-500/50 resize-none shadow-inner"
                        />
                    </div>
                </div>
            )}

            <div className="studio-nav-row">
                <button onClick={() => { setStep(2); router.push("/studio/script"); }} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-400 border border-white/10 hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                    <ArrowLeft size={14} /> กลับ
                </button>
                <button onClick={() => { setStep(4); router.push("/studio/visuals"); }} className="flex-[2] py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center justify-center gap-2">
                    ถัดไป: สร้างภาพ <ArrowRight size={14} />
                </button>
            </div>
                </div>

                <div className="space-y-4">
            {/* Per-scene chunks */}
            {parsedChunks.length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-white/12 bg-white/[0.03] p-8 text-center shadow-[0_16px_50px_rgba(0,0,0,0.12)]">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-300">
                        <Volume2 size={24} />
                    </div>
                    <h3 className="mt-4 text-xl font-bold text-white">ยังไม่มีฉากสำหรับสร้างเสียง</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-400">กรุณากลับไปสร้างบทที่ Step 2 ก่อน แล้วรายการเสียงทั้งหมดจะมาแสดงทางฝั่งนี้</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {/* Short Mode: Combined text preview */}
                    {shortMode && (
                        <div className="glass-card p-5 border border-pink-500/20 bg-gradient-to-br from-pink-900/10 to-violet-900/10">
                            <h3 className="text-sm font-bold text-pink-400 mb-3 flex items-center gap-2">
                                🎬 บทรวมทั้งหมด (จะถูกสร้างเป็นเสียงก้อนเดียว)
                            </h3>
                            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line mb-3" style={{ maxHeight: '250px', overflow: 'auto' }}>
                                {parsedChunks.map(c => c.text).join('\n')}
                            </p>
                            <div className="flex items-center gap-3 mb-4">
                                <span className="text-xs text-slate-500 font-mono bg-black/20 px-2 py-1 rounded-md">
                                    ≡ {parsedChunks.reduce((a, c) => a + c.text.length, 0)} ตัวอักษร | {parsedChunks.length} ท่อน
                                </span>
                                <button
                                    onClick={() => handleCopy(parsedChunks.map(c => c.text).join('\n'))}
                                    className="text-xs flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
                                >
                                    <Copy size={12} /> Copy
                                </button>
                            </div>

                            {/* Action buttons */}
                            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/5">
                                <button
                                    onClick={generateCombinedVoice}
                                    disabled={generatingAll}
                                    className="px-4 py-2 rounded-lg text-sm font-medium bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/40 transition-all flex items-center gap-2"
                                >
                                    {generatingAll ? <Loader2 size={14} className="animate-spin" /> : <Volume2 size={14} />}
                                    สร้างเสียง
                                </button>

                                <label className="cursor-pointer px-4 py-2 rounded-lg text-sm font-medium bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center gap-2">
                                    <Upload size={14} className="text-slate-300" />
                                    <span className="text-slate-300">อัปโหลดเสียง</span>
                                    <input type="file" accept="audio/*" className="hidden" onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        const url = URL.createObjectURL(file);
                                        const combinedText = parsedChunks.map(c => c.text).join('\n');
                                        updateChunk(0, { audioBlob: file, audioUrl: url, audioFilename: 'combined_voice.wav', text: combinedText });
                                        for (let i = 1; i < parsedChunks.length; i++) {
                                            updateChunk(i, { audioBlob: undefined, audioUrl: undefined, audioFilename: undefined });
                                        }
                                    }} />
                                </label>

                                {/* Combined audio player */}
                                {parsedChunks[0]?.audioUrl && parsedChunks[0]?.audioFilename === 'combined_voice.wav' && (
                                    <div className="flex items-center gap-3 flex-1 min-w-[200px] bg-black/20 rounded-lg p-1">
                                        <audio controls controlsList="nodownload" src={parsedChunks[0].audioUrl} className="h-8 flex-1" style={{ accentColor: '#ec4899', outline: 'none' }} />
                                        <a
                                            href={parsedChunks[0].audioUrl}
                                            download="combined_voice.wav"
                                            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-md transition-colors"
                                            title="ดาวน์โหลดเสียง"
                                        >
                                            <Download size={16} />
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Per-scene chunks (hidden in Short Mode) */}
                    {!shortMode && parsedChunks.map((chunk, i) => (
                        <div key={i} className="glass-card p-5 border border-white/5 hover:border-white/10 transition-colors">
                            <div className="flex items-start justify-between gap-4 mb-3">
                                <div className="flex-1">
                                    <h3 className="text-sm font-bold text-indigo-400 mb-2 flex items-center gap-2">
                                        <Volume2 size={14} />
                                        {chunk.cue || `ฉากที่ ${i + 1} `}
                                    </h3>
                                    <p className="text-sm text-slate-300 leading-relaxed mb-3 whitespace-pre-line line-clamp-6" title={chunk.text}>{chunk.text}</p>

                                    <div className="flex items-center gap-3">
                                        <span className="text-xs text-slate-500 font-mono bg-black/20 px-2 py-1 rounded-md">
                                            ≡ {chunk.text.length} ตัวอักษร
                                        </span>
                                        <button
                                            onClick={() => handleCopy(chunk.text)}
                                            className="text-xs flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
                                        >
                                            <Copy size={12} /> Copy
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-white/5 flex flex-wrap items-center gap-3">
                                <button
                                    onClick={() => generateVoiceForChunk(i)}
                                    disabled={loadingIdx === i}
                                    className="px-4 py-2 rounded-lg text-sm font-medium bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/40 transition-all flex items-center gap-2"
                                >
                                    {loadingIdx === i ? <Loader2 size={14} className="animate-spin" /> : <Volume2 size={14} />}
                                    สร้างเสียง
                                </button>

                                <label className="cursor-pointer px-4 py-2 rounded-lg text-sm font-medium bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center gap-2">
                                    <Upload size={14} className="text-slate-300" />
                                    <span className="text-slate-300">อัปโหลดเสียง</span>
                                    <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleCustomAudioUpload(i, e)} />
                                </label>

                                {chunk.audioUrl && (
                                    <div className="flex items-center gap-3 flex-1 min-w-[200px] bg-black/20 rounded-lg p-1">
                                        <audio controls controlsList="nodownload" src={chunk.audioUrl} className="h-8 flex-1" style={{ accentColor: '#8b5cf6', outline: 'none' }} />
                                        <a
                                            href={chunk.audioUrl}
                                            download={chunk.audioFilename || `scene_${i + 1}.wav`}
                                            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-md transition-colors"
                                            title="ดาวน์โหลดเสียง"
                                        >
                                            <Download size={16} />
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
                </div>
            </div>
            <LoadingOverlay show={generatingAll} title="🎙️ กำลังสร้างเสียง..." subtitle="กำลังแปลงข้อความเป็นเสียงพูดทีละฉาก" progress={generatingProgress} />
        </div>
    );
}
