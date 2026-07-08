"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
    Download, Loader2, ArrowLeft, FileArchive, CheckCircle,
    Upload, Settings2, Wand2, Music, RefreshCw, Video, Clapperboard, Image as ImageIcon,
    Power, PowerOff, Trash2, Play, Square, SkipForward
} from "lucide-react";
import { useStudioStore, usePersonaStore, useSettingsStore, useRenderQueueStore } from "@/lib/store";
import JSZip from "jszip";
import { callAI, getActiveTextAIConfig } from "@/lib/api";
import LoadingOverlay from "@/components/LoadingOverlay";

// ── Helpers ───────────────────────────────────────────────────────────────────

async function getAudioDuration(blob: Blob): Promise<number> {
    return new Promise((resolve) => {
        const audio = new Audio();
        audio.src = URL.createObjectURL(blob);
        audio.onloadedmetadata = () => { resolve(audio.duration || 5); URL.revokeObjectURL(audio.src); };
        audio.onerror = () => resolve(5);
    });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
    const res = await fetch(dataUrl);
    return res.blob();
}

const FONT_OPTIONS = ["Kanit", "Inter", "Sarabun", "Noto Sans Thai", "Prompt", "Mitr"];

const DEFAULT_OST = { x: 30, y: 40, fontSize: 40, font: "Kanit", glowEffect: false, color: "#ffffff" };
const DEFAULT_OST_HOOK1 = { x: 50, y: 20, fontSize: 40, font: "Kanit", glowEffect: true, color: "#ffffff" };
const DEFAULT_OST_HOOK2 = { x: 50, y: 45, fontSize: 56, font: "Kanit", glowEffect: true, color: "#ffffff" };
const DEFAULT_OST_HOOK3 = { x: 50, y: 70, fontSize: 64, font: "Kanit", glowEffect: true, color: "#ffffff" };

// Fixed internal canvas resolution (CapCut-style)
const CANVAS_SIZES = {
    vertical: { w: 360, h: 640 },   // 9:16
    horizontal: { w: 640, h: 360 },   // 16:9
} as const;

// ── Color Picker ─────────────────────────────────────────────────────────────

const PRESET_COLORS = [
    { hex: "#ffcc00", label: "เหลือง" },
    { hex: "#ff3333", label: "แดง" },
    { hex: "#ffffff", label: "ขาว" },
];

const SAVED_COLORS_KEY = "studio_saved_colors";
const MAX_SAVED_COLORS = 12;

function getSavedColors(): string[] {
    try { return JSON.parse(localStorage.getItem(SAVED_COLORS_KEY) || "[]"); } catch { return []; }
}
function addSavedColor(hex: string) {
    const colors = getSavedColors().filter(c => c.toLowerCase() !== hex.toLowerCase());
    colors.unshift(hex.toLowerCase());
    if (colors.length > MAX_SAVED_COLORS) colors.length = MAX_SAVED_COLORS;
    localStorage.setItem(SAVED_COLORS_KEY, JSON.stringify(colors));
}
function removeSavedColor(hex: string) {
    const colors = getSavedColors().filter(c => c.toLowerCase() !== hex.toLowerCase());
    localStorage.setItem(SAVED_COLORS_KEY, JSON.stringify(colors));
}

function ColorPickerPopover({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
    const [open, setOpen] = useState(false);
    const [hexInput, setHexInput] = useState(value);
    const [saved, setSaved] = useState<string[]>([]);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => { setHexInput(value); }, [value]);
    useEffect(() => { setSaved(getSavedColors()); }, [open]);

    useEffect(() => {
        if (!open) return;
        const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [open]);

    const applyHex = (hex: string) => {
        const clean = hex.startsWith("#") ? hex : `#${hex}`;
        if (/^#[0-9a-fA-F]{6}$/.test(clean)) { onChange(clean); setHexInput(clean); }
    };

    return (
        <div ref={ref} className="relative inline-flex">
            <button type="button" onClick={() => setOpen(!open)}
                className="w-5 h-5 rounded border border-white/20 cursor-pointer hover:scale-110 transition-transform"
                style={{ backgroundColor: value }} title={value}
            />
            {open && (
                <div className="absolute top-7 left-0 z-50 w-48 bg-gray-900 border border-white/15 rounded-xl shadow-2xl p-3 flex flex-col gap-2.5">
                    {/* Preset */}
                    <div>
                        <span className="text-[9px] text-white/40 uppercase tracking-wider">Preset</span>
                        <div className="flex gap-1.5 mt-1">
                            {PRESET_COLORS.map(p => (
                                <button key={p.hex} type="button" onClick={() => { onChange(p.hex); setHexInput(p.hex); }}
                                    className={`w-7 h-7 rounded-md border-2 transition-all hover:scale-110 ${value.toLowerCase() === p.hex ? 'border-violet-400 ring-1 ring-violet-400/50' : 'border-white/15'}`}
                                    style={{ backgroundColor: p.hex }} title={p.label}
                                />
                            ))}
                        </div>
                    </div>
                    {/* Saved */}
                    <div>
                        <span className="text-[9px] text-white/40 uppercase tracking-wider">บันทึกแล้ว</span>
                        <div className="flex flex-wrap gap-1.5 mt-1 items-center">
                            {saved.map(c => (
                                <button key={c} type="button" onClick={() => { onChange(c); setHexInput(c); }}
                                    onContextMenu={(e) => { e.preventDefault(); removeSavedColor(c); setSaved(getSavedColors()); }}
                                    className={`w-6 h-6 rounded border transition-all hover:scale-110 ${value.toLowerCase() === c ? 'border-violet-400' : 'border-white/15'}`}
                                    style={{ backgroundColor: c }} title={`${c} (คลิกขวาเพื่อลบ)`}
                                />
                            ))}
                            <button type="button" onClick={() => { addSavedColor(value); setSaved(getSavedColors()); }}
                                className="w-6 h-6 rounded border border-dashed border-white/20 text-white/40 text-xs flex items-center justify-center hover:border-violet-400 hover:text-violet-300 transition-colors"
                                title="บันทึกสีปัจจุบัน"
                            >+</button>
                        </div>
                    </div>
                    {/* Hex input + native picker */}
                    <div className="flex gap-1.5 items-center">
                        <input type="text" value={hexInput} onChange={e => setHexInput(e.target.value)}
                            onBlur={() => applyHex(hexInput)} onKeyDown={e => { if (e.key === 'Enter') applyHex(hexInput); }}
                            className="flex-1 bg-black/50 border border-white/10 rounded px-1.5 py-1 text-[10px] text-white font-mono focus:outline-none focus:border-violet-500/60 uppercase"
                            maxLength={7} placeholder="#FFFFFF"
                        />
                        <input type="color" value={value} onChange={e => { onChange(e.target.value); setHexInput(e.target.value); }}
                            className="w-6 h-6 p-0 border-0 rounded cursor-pointer bg-transparent"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function ExportPage() {
    const router = useRouter();
    const {
        parsedChunks, dnaCoverFile, dnaCoverUrl, scriptText, setStep,
        topicInput,
        packagingText, setPackagingText, activeChunks, activeCues,
        bgmFile, setBgm, overlayEnabled, setOverlayEnabled, overlayFile, overlayUrl, overlayOpacity, setOverlay, setOverlayOpacity,
        setParsedChunks, setScriptText, updateChunk,
        subtitleFont, subtitleFontSize, subtitleY, setSubtitleFont, setSubtitleFontSize, setSubtitleY,
        coverDuration, brollDuration, introDuration, outroDuration, bgmVolume,
        setCoverDuration, setBrollDuration, setIntroDuration, setOutroDuration, setBgmVolume,
        fadeEnabled, fadeDuration, setFadeEnabled, setFadeDuration,
        voiceSpeed, setVoiceSpeed,
        enableDarkStrip, setEnableDarkStrip,
        resolutionHeight, setResolutionHeight,
        orientation, setOrientation,
        shortMode, setShortMode, setShortScript,
        visualFlowMode,
    } = useStudioStore();
    const { studioPersonas, activeStudioPersona } = usePersonaStore();
    const { geminiApiKey, cloudRenderApi, setSettings } = useSettingsStore();
    const { addJob: addRenderJob, updateJob: updateRenderJob } = useRenderQueueStore();

    // Local UI state
    const [building, setBuilding] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");
    const [generatingPkg, setGeneratingPkg] = useState(false);
    const [generatingShort, setGeneratingShort] = useState(false);
    const { shortScript: savedShortScript } = useStudioStore();
    const [shortScriptText, setShortScriptText] = useState(savedShortScript || "");
    const [outputTab, setOutputTab] = useState<"packaging" | "short">("packaging");
    const [generatingSubs, setGeneratingSubs] = useState(false);
    const [subsProgress, setSubsProgress] = useState(0);
    const [rendering, setRendering] = useState(false);
    const [cloudJobId, setCloudJobId] = useState("");
    const [cloudStatus, setCloudStatus] = useState({ state: "", progress: 0, isReady: false });
    const [selectedChunkIndex, setSelectedChunkIndex] = useState<number>(0);
    const [selectedBrollIndex, setSelectedBrollIndex] = useState<number | null>(null);
    const [activeTab, setActiveTab] = useState<"director" | "render">("director");
    const [importingZip, setImportingZip] = useState(false);
    const [serverAction, setServerAction] = useState<"" | "starting" | "stopping">("");
    const [subPreview, setSubPreview] = useState<{ playing: boolean; sceneIdx: number; currentText: string; currentTime: number } | null>(null);
    const subPreviewAudioRef = useRef<HTMLAudioElement | null>(null);
    const subPreviewTimerRef = useRef<number | null>(null);
    const abortSubsRef = useRef<AbortController | null>(null);
    const [slideshowActive, setSlideshowActive] = useState(false);
    const slideshowAbortControllerRef = useRef<AbortController | null>(null);

    const playSlideshow = async () => {
        if (slideshowActive) {
            setSlideshowActive(false);
            slideshowAbortControllerRef.current?.abort();
            subPreviewAudioRef.current?.pause();
            return;
        }

        setSlideshowActive(true);
        const abortController = new AbortController();
        slideshowAbortControllerRef.current = abortController;

        const chunks = useStudioStore.getState().parsedChunks;
        
        for (let i = 0; i < chunks.length; i++) {
            if (abortController.signal.aborted) break;
            
            setSelectedChunkIndex(i);
            setSelectedBrollIndex(null);
            const chunk = chunks[i];
            
            await new Promise<void>((resolve) => {
                const onEnd = () => {
                    if (subPreviewTimerRef.current) cancelAnimationFrame(subPreviewTimerRef.current);
                    setSubPreview(null);
                    resolve();
                };

                if (abortController.signal.aborted) {
                    onEnd();
                    return;
                }

                if (chunk.audioBlob) {
                    const audio = new Audio(URL.createObjectURL(chunk.audioBlob));
                    subPreviewAudioRef.current = audio;
                    audio.onended = onEnd;
                    audio.onerror = onEnd;
                    
                    if (chunk.subtitles && chunk.subtitles.length > 0) {
                         setSubPreview({ playing: true, sceneIdx: i, currentText: '...', currentTime: 0 });
                         const tick = () => {
                             if (abortController.signal.aborted) return;
                             const t = audio.currentTime;
                             const active = chunk.subtitles!.find(s => t >= s.start && t < s.end);
                             setSubPreview(prev => prev ? { ...prev, currentText: active?.text || '', currentTime: t } : null);
                             if (!audio.paused && !audio.ended) {
                                 subPreviewTimerRef.current = requestAnimationFrame(tick);
                             } else if (audio.ended) {
                                 setSubPreview(null);
                             }
                         };
                         subPreviewTimerRef.current = requestAnimationFrame(tick);
                    } else {
                         setSubPreview(null);
                    }
                    audio.play().catch(onEnd);
                } else {
                    const timer = setTimeout(() => {
                        if (!abortController.signal.aborted) onEnd();
                    }, 3000);
                    abortController.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
                }
                
                abortController.signal.addEventListener('abort', () => {
                    if (chunk.audioBlob && subPreviewAudioRef.current) subPreviewAudioRef.current.pause();
                    onEnd();
                }, { once: true });
            });
        }
        
        setSlideshowActive(false);
    };

    useEffect(() => {
        return () => {
            slideshowAbortControllerRef.current?.abort();
            if (subPreviewAudioRef.current) subPreviewAudioRef.current.pause();
        };
    }, []);

    // Bypass Next.js proxy for large ZIP uploads to prevent 500 errors
    const CLOUD_RENDER_API = 'http://34.87.147.12:3001';

    // Canvas refs & scale state (CapCut-style fixed resolution)
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLDivElement>(null);
    const draggingOstIdx = useRef<1 | 2 | 3 | null>(null);
    const isDraggingSubtitle = useRef(false);
    const dragStart = useRef({ mouseX: 0, mouseY: 0, ostX: 0, ostY: 0, subY: 0 });
    const [previewScale, setPreviewScale] = useState(1);
    const canvasSize = CANVAS_SIZES[orientation === 'vertical' ? 'vertical' : 'horizontal'];

    // Auto-scale canvas to fit container
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const updateScale = () => {
            const cw = container.clientWidth;
            const ch = container.clientHeight;
            const sx = cw / canvasSize.w;
            const sy = ch / canvasSize.h;
            setPreviewScale(Math.min(sx, sy));  // scale to fit container
        };
        updateScale();
        const ro = new ResizeObserver(updateScale);
        ro.observe(container);
        return () => ro.disconnect();
    }, [canvasSize.w, canvasSize.h]);

    // Derived helpers
    const audioCount = parsedChunks.filter((c) => c.audioBlob).length;
    const imageCount = parsedChunks.filter((c) => c.imageUrl || c.visualCues?.some(vc => vc.imageUrl)).length;
    const currentPersona = studioPersonas[activeStudioPersona];
    const pkgPrompt = currentPersona?.packagingPrompt;

    // Get/set OnScreenText for selected chunk
    const isHook = selectedChunkIndex === 0;
    const ost = parsedChunks[selectedChunkIndex]?.onScreenText ?? (isHook ? { ...DEFAULT_OST_HOOK1 } : { ...DEFAULT_OST });
    const ost2 = parsedChunks[selectedChunkIndex]?.onScreenText2 ?? { ...DEFAULT_OST_HOOK2 };
    const ost3 = parsedChunks[selectedChunkIndex]?.onScreenText3 ?? { ...DEFAULT_OST_HOOK3 };
    function setOst(data: Partial<typeof DEFAULT_OST>) {
        updateChunk(selectedChunkIndex, { onScreenText: { ...ost, ...data } });
    }
    function setOst2(data: Partial<typeof DEFAULT_OST_HOOK2>) {
        updateChunk(selectedChunkIndex, { onScreenText2: { ...ost2, ...data } });
    }
    function setOst3(data: Partial<typeof DEFAULT_OST_HOOK3>) {
        updateChunk(selectedChunkIndex, { onScreenText3: { ...ost3, ...data } });
    }

    // ── Drag & Drop ──────────────────────────────────────────────────────────

    const handleMouseDownOst = useCallback((e: React.MouseEvent, idx: 1 | 2 | 3, currentOst: any) => {
        e.preventDefault();
        draggingOstIdx.current = idx;
        dragStart.current = {
            mouseX: e.clientX,
            mouseY: e.clientY,
            ostX: currentOst.x,
            ostY: currentOst.y,
            subY: subtitleY,
        };
    }, [subtitleY]);

    const handleSubtitleMouseDown = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation(); // Prevent OST drag
        isDraggingSubtitle.current = true;
        dragStart.current = {
            mouseX: e.clientX,
            mouseY: e.clientY,
            ostX: 0,
            ostY: 0,
            subY: subtitleY,
        };
    }, [subtitleY]);

    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        if (!canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();

        if (isDraggingSubtitle.current) {
            const dy = ((e.clientY - dragStart.current.mouseY) / rect.height) * 100;
            const newY = Math.max(0, Math.min(95, dragStart.current.subY + dy));
            setSubtitleY(newY);
        } else if (draggingOstIdx.current !== null) {
            const dx = ((e.clientX - dragStart.current.mouseX) / rect.width) * 100;
            const dy = ((e.clientY - dragStart.current.mouseY) / rect.height) * 100;
            const newX = Math.max(0, Math.min(90, dragStart.current.ostX + dx));
            const newY = Math.max(0, Math.min(90, dragStart.current.ostY + dy));

            if (draggingOstIdx.current === 1) updateChunk(selectedChunkIndex, { onScreenText: { ...ost, x: newX, y: newY } });
            else if (draggingOstIdx.current === 2) updateChunk(selectedChunkIndex, { onScreenText2: { ...ost2, x: newX, y: newY } });
            else if (draggingOstIdx.current === 3) updateChunk(selectedChunkIndex, { onScreenText3: { ...ost3, x: newX, y: newY } });
        }
    }, [ost, ost2, ost3, selectedChunkIndex, updateChunk, setSubtitleY]);

    const handleMouseUp = useCallback(() => {
        draggingOstIdx.current = null;
        isDraggingSubtitle.current = false;
    }, []);

    // ── Sync All Text ────────────────────────────────────────────────────────

    function handleSyncAllText() {
        const sceneSyncOst = parsedChunks[1]?.onScreenText ?? { ...DEFAULT_OST }; // Scene 2
        const updated = parsedChunks.map((c, idx) => {
            if (idx === 0) return c; // Don't overwrite Hook
            return { ...c, onScreenText: { ...sceneSyncOst, ...c.onScreenText, x: sceneSyncOst.x, y: sceneSyncOst.y, fontSize: sceneSyncOst.fontSize, font: sceneSyncOst.font, glowEffect: sceneSyncOst.glowEffect, color: sceneSyncOst.color } };
        });
        setParsedChunks(updated);
    }

    // ── Generate Subtitles ───────────────────────────────────────────────────

    async function handleGenerateSubtitles(forceRegenerate = false) {
        setGeneratingSubs(true); setError("");
        abortSubsRef.current = new AbortController();
        const signal = abortSubsRef.current.signal;
        try {
            const { transcribeAudio, generateSubtitlesWithFallback, forceAlignSubtitles } = await import('@/lib/api');
            const { subtitleProvider } = useSettingsStore.getState();
            const latestChunks = useStudioStore.getState().parsedChunks;
            const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            if (typeof window !== 'undefined') {
                (window as any).__subtitleDebugLastRunId = runId;
                console.log('[SubtitleDebug] run_start', {
                    runId,
                    forceRegenerate,
                    sceneCount: latestChunks.length,
                });
            }

            // If forceRegenerate, clear all existing subtitles first
            if (forceRegenerate) {
                for (let i = 0; i < latestChunks.length; i++) {
                    if (latestChunks[i].subtitles && latestChunks[i].subtitles!.length > 0) {
                        useStudioStore.getState().updateChunk(i, { subtitles: [] });
                    }
                }
            }

            const chunksToProcess = latestChunks.filter(c => c.audioBlob && (forceRegenerate || !(c.subtitles && c.subtitles.length > 0)));
            const totalToProcess = chunksToProcess.length;
            if (totalToProcess === 0) {
                setSubsProgress(100);
                setTimeout(() => setSubsProgress(0), 3000);
                setGeneratingSubs(false);
                return;
            }
            let processed = 0;
            for (let i = 0; i < latestChunks.length; i++) {
                if (signal.aborted) throw new Error("ยกเลิกการสร้างโดยผู้ใช้แล้ว");
                const chunk = latestChunks[i];
                if (!chunk.audioBlob) continue;
                if (!forceRegenerate && chunk.subtitles && chunk.subtitles.length > 0) continue;

                if (subtitleProvider === 'force-align') {
                    const audioDuration = chunk.audioDuration || await getAudioDuration(chunk.audioBlob);
                    const subtitles = await forceAlignSubtitles(chunk.audioBlob, chunk.text, audioDuration, {
                        runId,
                        sceneIndex: i,
                        sceneText: chunk.text,
                    }, signal);
                    useStudioStore.getState().updateChunk(i, { subtitles });
                } else {
                    // VAD-chunked Whisper -> segment-proportional alignment.
                    const whisperSegments = await transcribeAudio(chunk.audioBlob, {
                        runId,
                        sceneIndex: i,
                        sceneText: chunk.text,
                    }, signal);
                    const audioDuration = whisperSegments.length > 0
                        ? Math.max(...whisperSegments.map((s: any) => s.end))
                        : undefined;
                    const subtitles = await generateSubtitlesWithFallback(chunk.text, whisperSegments, audioDuration, {
                        runId,
                        sceneIndex: i,
                        sceneText: chunk.text,
                    }, signal);
                    useStudioStore.getState().updateChunk(i, { subtitles });
                }
                processed++;
                setSubsProgress(Math.round((processed / totalToProcess) * 100));

                // Short delay between scenes for Groq rate limit
                if (processed < totalToProcess) {
                    await new Promise(r => setTimeout(r, 1500));
                }
            }
            setSubsProgress(100);
            setTimeout(() => setSubsProgress(0), 4000);
        } catch (e: unknown) {
            setError(`Subtitle Error: ${e instanceof Error ? e.message : String(e)}`);
        } finally { setGeneratingSubs(false); }
    }

    // ── Regenerate Subtitle for a Single Scene ─────────────────────────────
    async function handleRegenerateSceneSubtitle(sceneIndex: number) {
        setGeneratingSubs(true); setError("");
        abortSubsRef.current = new AbortController();
        const signal = abortSubsRef.current.signal;
        try {
            const { transcribeAudio, generateSubtitlesWithFallback, forceAlignSubtitles } = await import('@/lib/api');
            const { subtitleProvider } = useSettingsStore.getState();
            const latestChunks = useStudioStore.getState().parsedChunks;
            const chunk = latestChunks[sceneIndex];
            if (!chunk?.audioBlob) { setError(`ฉาก ${sceneIndex + 1} ไม่มีเสียง`); return; }
            const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            console.log(`[SubtitleDebug] regenerate_scene`, { runId, sceneIndex });

            // Clear existing subtitles for this scene
            useStudioStore.getState().updateChunk(sceneIndex, { subtitles: [] });
            setSubsProgress(10);

            if (subtitleProvider === 'force-align') {
                const audioDuration = chunk.audioDuration || await getAudioDuration(chunk.audioBlob);
                const subtitles = await forceAlignSubtitles(chunk.audioBlob, chunk.text, audioDuration, { runId, sceneIndex, sceneText: chunk.text }, signal);
                setSubsProgress(80);
                useStudioStore.getState().updateChunk(sceneIndex, { subtitles });
            } else {
                const whisperSegments = await transcribeAudio(chunk.audioBlob, { runId, sceneIndex, sceneText: chunk.text }, signal);
                setSubsProgress(50);
                const audioDuration = whisperSegments.length > 0 ? Math.max(...whisperSegments.map((s: any) => s.end)) : undefined;
                const subtitles = await generateSubtitlesWithFallback(chunk.text, whisperSegments, audioDuration, { runId, sceneIndex, sceneText: chunk.text }, signal);
                useStudioStore.getState().updateChunk(sceneIndex, { subtitles });
            }
            setSubsProgress(100);
            setTimeout(() => setSubsProgress(0), 3000);
        } catch (e: unknown) {
            setError(`Subtitle Error (ฉาก ${sceneIndex + 1}): ${e instanceof Error ? e.message : String(e)}`);
        } finally { setGeneratingSubs(false); }
    }

    // ── DNA Export / Import ──────────────────────────────────────────────────

    function handleExportDNA() {
        if (parsedChunks.length === 0) return setError("ไม่มีข้อมูลให้ Export DNA");
        const s = useStudioStore.getState();
        const dna = {
            projectInfo: { version: 2 },
            scriptText, packagingText, overlayEnabled,
            subtitleFont: s.subtitleFont, subtitleFontSize: s.subtitleFontSize,
            coverDuration: s.coverDuration, brollDuration: s.brollDuration,
            introDuration: s.introDuration, outroDuration: s.outroDuration, bgmVolume: s.bgmVolume,
            chunks: parsedChunks.map(c => ({
                cue: c.cue, cue2: c.cue2, cue3: c.cue3, text: c.text, imageUrl: c.imageUrl,
                imagePrompt: c.imagePrompt, subtitles: c.subtitles,
                visualCues: c.visualCues, onScreenText: c.onScreenText,
                onScreenText2: c.onScreenText2, onScreenText3: c.onScreenText3,
            }))
        };
        const blob = new Blob([JSON.stringify(dna, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `Studio_DNA_${Date.now()}.json`; a.click();
        URL.revokeObjectURL(url);
    }

    // ── GCP Server Start / Stop ─────────────────────────────────────────────

    async function handleStartServer() {
        setServerAction("starting"); setError("");
        try {
            const res = await fetch('/api/gcp/start', { method: 'POST' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to start server');
        } catch (e: unknown) {
            setError(`Server Error: ${e instanceof Error ? e.message : String(e)}`);
        } finally { setServerAction(""); }
    }

    async function handleStopServer() {
        if (!window.confirm('ปิด Render Server? (งานที่กำลัง render จะหยุด)')) return;
        setServerAction("stopping"); setError("");
        try {
            const res = await fetch('/api/gcp/stop', { method: 'POST' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to stop server');
        } catch (e: unknown) {
            setError(`Server Error: ${e instanceof Error ? e.message : String(e)}`);
        } finally { setServerAction(""); }
    }

    // ── Import ZIP ───────────────────────────────────────────────────────────

    async function handleImportZip(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setImportingZip(true);
        setError("");
        try {
            const zip = await JSZip.loadAsync(file);
            const scriptJsonFile = zip.file("script.json");
            if (!scriptJsonFile) throw new Error("ไม่พบ script.json ใน ZIP");
            const scriptData = JSON.parse(await scriptJsonFile.async("string"));
            if (!scriptData.scenes || !Array.isArray(scriptData.scenes)) throw new Error("รูปแบบ script.json ไม่ถูกต้อง");

            // Restore text files
            const scriptTxtFile = zip.file("script.txt");
            if (scriptTxtFile) {
                setScriptText(await scriptTxtFile.async("string"));
            } else if (scriptData.scenes?.length > 0) {
                // Fallback: reconstruct scriptText from scene texts (for old ZIPs without script.txt)
                const reconstructed = scriptData.scenes
                    .map((s: { text?: string }) => s.text || "")
                    .filter(Boolean)
                    .join("\n\n");
                if (reconstructed) setScriptText(reconstructed);
            }
            const pkgFile = zip.file("packaging.txt");
            if (pkgFile) setPackagingText(await pkgFile.async("string"));

            // Restore projectInfo settings
            const pi = scriptData.projectInfo || {};
            if (pi.subtitleFont) setSubtitleFont(pi.subtitleFont);
            if (pi.subtitleFontSize) setSubtitleFontSize(pi.subtitleFontSize);
            if (pi.coverDuration !== undefined) setCoverDuration(pi.coverDuration);
            if (pi.bRollDuration !== undefined) setBrollDuration(pi.bRollDuration);
            else if (pi.brollDuration !== undefined) setBrollDuration(pi.brollDuration);
            if (pi.introDuration !== undefined) setIntroDuration(pi.introDuration);
            if (pi.outroDuration !== undefined) setOutroDuration(pi.outroDuration);
            if (pi.bgmVolume !== undefined) setBgmVolume(pi.bgmVolume);
            if (pi.overlayEnabled !== undefined) setOverlayEnabled(pi.overlayEnabled);
            if (pi.overlayOpacity !== undefined) setOverlayOpacity(pi.overlayOpacity);
            // Restore visualFlowMode (Story Flow feature) — fallback to dna_cover_loop if missing
            if (pi.visualFlowMode === 'story_flow') {
                useStudioStore.getState().setVisualFlowMode('story_flow');
            } else {
                useStudioStore.getState().setVisualFlowMode('dna_cover_loop');
            }

            // Restore Overlay Video
            if (pi.overlayVideo) {
                const ovF = zip.file(pi.overlayVideo);
                if (ovF) {
                    const ovBlob = new Blob([await ovF.async("arraybuffer")], { type: "video/mp4" });
                    const fileObj = new File([ovBlob], pi.overlayVideo, { type: "video/mp4" });
                    useStudioStore.getState().setOverlay(fileObj, URL.createObjectURL(ovBlob));
                }
            } else {
                useStudioStore.getState().setOverlay(null, null);
            }

            // Restore DNA Cover
            if (pi.dnaCover) {
                const coverF = zip.file(pi.dnaCover);
                if (coverF) {
                    const coverType = pi.dnaCover.endsWith(".png") ? "image/png" : "image/jpeg";
                    const coverBlob = new Blob([await coverF.async("arraybuffer")], { type: coverType });
                    const fileObj = new File([coverBlob], pi.dnaCover, { type: coverType });
                    useStudioStore.getState().setDnaCover(fileObj, URL.createObjectURL(coverBlob));
                }
            } else {
                useStudioStore.getState().setDnaCover(null, null);
            }

            // Rebuild parsedChunks from scenes
            const rebuiltChunks: Parameters<typeof setParsedChunks>[0] = [];
            for (const scene of scriptData.scenes) {
                const chunk: Parameters<typeof setParsedChunks>[0][0] = {
                    cue: scene.onScreenText?.text || scene.cue || `Scene ${scene.id}`,
                    cue2: scene.onScreenText2?.text || undefined,
                    cue3: scene.onScreenText3?.text || undefined,
                    text: scene.text || "",
                    subtitles: scene.subtitles || [],
                    onScreenText: scene.onScreenText || { ...DEFAULT_OST },
                    onScreenText2: scene.onScreenText2 || undefined,
                    onScreenText3: scene.onScreenText3 || undefined,
                    triggerText: scene.triggerText || undefined, // [Story Flow] Preserve triggerText from ZIP
                };
                // Audio
                if (scene.audioFile) {
                    const af = zip.file(scene.audioFile);
                    if (af) {
                        const audioBlob = new Blob([await af.async("arraybuffer")], { type: "audio/wav" });
                        chunk.audioBlob = audioBlob;
                        chunk.audioFilename = scene.audioFile;
                        chunk.audioUrl = URL.createObjectURL(audioBlob);
                        chunk.audioDuration = scene.duration || 5;
                    }
                }
                // Main image
                if (scene.imageFile) {
                    const imgF = zip.file(scene.imageFile);
                    if (imgF) {
                        const imgType = scene.imageFile.endsWith(".png") ? "image/png" : "image/jpeg";
                        const imgBlob = new Blob([await imgF.async("arraybuffer")], { type: imgType });
                        chunk.imageUrl = URL.createObjectURL(imgBlob);
                    }
                }
                // B-Roll visual cues
                if (scene.visualCues && Array.isArray(scene.visualCues)) {
                    const cues: NonNullable<typeof chunk.visualCues> = [];
                    for (const cue of scene.visualCues) {
                        if (cue.imageFile) {
                            const cf = zip.file(cue.imageFile);
                            if (cf) {
                                const cueType = cue.imageFile.endsWith(".png") ? "image/png" : "image/jpeg";
                                const cueBlob = new Blob([await cf.async("arraybuffer")], { type: cueType });
                                const cueUrl = URL.createObjectURL(cueBlob);
                                cues.push({ ...cue, imageUrl: cueUrl });
                                // Fallback chunk.imageUrl so canvas preview has a background
                                if (!chunk.imageUrl) chunk.imageUrl = cueUrl;
                            } else { cues.push(cue); }
                        } else { cues.push(cue); }
                    }
                    chunk.visualCues = cues;
                }
                rebuiltChunks.push(chunk);
            }

            setParsedChunks(rebuiltChunks);
            setSelectedChunkIndex(0);
        } catch (e: unknown) {
            setError(`ZIP Import Error: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setImportingZip(false);
            e.target.value = "";
        }
    }

    function handleImportDNA(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const data = JSON.parse(ev.target?.result as string);
                if (data.chunks && Array.isArray(data.chunks)) {
                    setParsedChunks(data.chunks);
                    if (data.scriptText) setScriptText(data.scriptText);
                    if (data.packagingText) setPackagingText(data.packagingText);
                }
            } catch (err: unknown) {
                setError(`DNA Import Error: ${err instanceof Error ? err.message : String(err)}`);
            }
        };
        reader.readAsText(file);
        e.target.value = "";
    }

    async function handleGeneratePackaging() {
        if (!scriptText) return setError("ไม่มี Script สำหรับสร้าง Packaging");
        if (!pkgPrompt) return setError("ไม่ได้ใส่คำสั่ง Packaging");
        const { apiKey, label } = getActiveTextAIConfig();
        if (!apiKey) return setError(`กรุณาตั้งค่า ${label} ใน Settings ก่อน`);
        setError(""); setGeneratingPkg(true);
        try {
            const result = await callAI(`[SYSTEM INSTRUCTION]\n${pkgPrompt}\n\n[SCRIPT]\n${scriptText}`);
            setPackagingText(result);
        } catch (e: unknown) {
            setError(`สร้าง Packaging ผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally { setGeneratingPkg(false); }
    }

    function extractShortModeRules(packagingPrompt: string): string | null {
        const match = packagingPrompt.match(/\[Short Mode Rules\]([\s\S]*?)(?=\n\[|$)/i);
        return match ? match[1].trim() : null;
    }

    const DEFAULT_SHORT_RULES = `- Purpose: ดึงคนไปดูคลิปเต็มด้วย pain point ที่แรงที่สุด
- Structure: Hook -> Tension Build -> CTA
- Hook Style: เปิดด้วยความจริงที่คนไม่อยากยอมรับ หรือคำถามแทงใจทันที
- Tension Style: ค่อย ๆ เปิดแผล, ขยาย pain, ทิ้ง open loop
- CTA Style: ชวนไปดูคลิปเต็มแบบไม่ hard sell
- Narration Rule: บทพูดต้องลื่น เร็ว คม มีแรงกดดันทางอารมณ์ ห้ามตัดสั้นแบบ subtitle
- Subtitle Rule: subtitle ต้องสั้น อ่านง่าย แต่ละบรรทัดไม่เกิน 20 ตัวอักษร
- Visual Direction: cinematic, symbolic, emotional tension
- Target Blocks: 6-8 blocks สำหรับ short 1 นาที`;

    async function handleGenerateShortScript() {
        if (!scriptText) return setError("ไม่มี Script สำหรับสร้าง Short Script");
        const { apiKey, label } = getActiveTextAIConfig();
        if (!apiKey) return setError(`กรุณาตั้งค่า ${label} ใน Settings ก่อน`);
        setError(""); setGeneratingShort(true);

        let shortModeRules = DEFAULT_SHORT_RULES;
        if (currentPersona?.packagingPrompt) {
            const extracted = extractShortModeRules(currentPersona.packagingPrompt);
            if (extracted) shortModeRules = extracted;
        }

        const systemContract = `คุณต้องแปลง Short Script เป็น format นี้เท่านั้น ห้ามออกนอก format เด็ดขาด:

[VOICE] บทพูดสำหรับ AI Voice เต็มประโยค ลื่น มีพลัง ฟังเป็นธรรมชาติ (ไม่ต้องสั้นเท่า subtitle)
[SUB] ข้อความ subtitle บรรทัดที่ 1 (ไม่เกิน 20 ตัวอักษร)
[SUB] ข้อความ subtitle บรรทัดที่ 2 ถ้าจำเป็น (optional)
[BROLL] Image prompt ภาษาอังกฤษ cinematic style ประมาณ 10-15 คำ
[TEXT] punch text ภาษาไทย สั้น คม 3-6 คำ

ตัวอย่าง format ที่ถูกต้อง:
[VOICE] คุณไม่ได้จนเพราะรายได้น้อย คุณจนเพราะพยายามใช้เงินให้คนอื่นเชื่อว่าคุณสำเร็จ
[SUB] คุณไม่ได้จนเพราะรายได้น้อย
[SUB] คุณจนเพราะพยายามดูสำเร็จ
[BROLL] Luxury lifestyle facade cracking under debt pressure, moody cinematic lighting, emotional tension
[TEXT] หยุดใช้เงินซื้อภาพลวง

กฎเหล็กที่ห้ามฝ่าฝืน:
- ทุก block ต้องมีครบ: [VOICE] + [SUB] อย่างน้อย 1 บรรทัด + [BROLL] + [TEXT]
- [VOICE] ต้องเป็นประโยคสมบูรณ์ ลื่นหู ห้าม copy ซ้ำจาก [SUB]
- [SUB] แต่ละบรรทัดไม่เกิน 20 ตัวอักษร
- [BROLL] ต้องเป็นภาษาอังกฤษ
- [TEXT] ต้องเป็นภาษาไทย สั้น คม 3-6 คำ
- ห้ามมีข้อความอื่นนอกจาก tag เหล่านี้
- ห้ามมีเลขลำดับ ห้ามมีหัวข้อ ห้ามมีคำอธิบาย`;

        const composedPrompt = `[Short Mode Strategy — กฎจากกล่อง 3]\n${shortModeRules}\n\n[System Output Contract — ห้ามเปลี่ยน format]\n${systemContract}`;

        try {
            const result = await callAI(`[SYSTEM INSTRUCTION]\n${composedPrompt}\n\n[SCRIPT]\n${scriptText}`);
            setShortScriptText(result);
        } catch (e: unknown) {
            setError(`สร้าง Short Script ผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally { setGeneratingShort(false); }
    }

    // ── Download ZIP ─────────────────────────────────────────────────────────

    async function handleDownload() {
        setBuilding(true); setDone(false); setError("");
        try {
            const zip = new JSZip();
            const scenes = [];
            for (let i = 0; i < parsedChunks.length; i++) {
                if (activeChunks[i] === false) continue;
                const chunk = parsedChunks[i];
                const sceneOst = chunk.onScreenText ?? DEFAULT_OST;
                const scene: Record<string, unknown> = {
                    id: i + 1,
                    onScreenText: { text: chunk.cue, x: sceneOst.x, y: sceneOst.y, fontSize: sceneOst.fontSize, font: sceneOst.font, glowEffect: sceneOst.glowEffect, color: sceneOst.color },
                    text: chunk.text, duration: chunk.audioDuration || 5,
                    subtitles: chunk.subtitles || [],
                    subtitleLines: chunk.subtitleLines || [],  // [Short Mode V2] SUB lines from [SUB] tags
                    triggerText: chunk.triggerText, // [Story Flow]
                };
                if (i === 0 && chunk.cue2) {
                    const ost2 = chunk.onScreenText2 ?? DEFAULT_OST_HOOK2;
                    scene.onScreenText2 = { text: chunk.cue2, x: ost2.x, y: ost2.y, fontSize: ost2.fontSize, font: ost2.font, glowEffect: ost2.glowEffect, color: ost2.color };
                }
                if (i === 0 && chunk.cue3) {
                    const ost3 = chunk.onScreenText3 ?? DEFAULT_OST_HOOK3;
                    scene.onScreenText3 = { text: chunk.cue3, x: ost3.x, y: ost3.y, fontSize: ost3.fontSize, font: ost3.font, glowEffect: ost3.glowEffect, color: ost3.color };
                }
                if (chunk.audioBlob) {
                    const dur = await getAudioDuration(chunk.audioBlob);
                    scene.duration = Math.ceil(dur);
                    scene.audioFile = chunk.audioFilename || `scene_${i + 1}.wav`;
                    zip.file(scene.audioFile as string, chunk.audioBlob);
                }
                if (chunk.visualCues && chunk.visualCues.length > 0) {
                    const cuesWithFiles = [];
                    for (let j = 0; j < chunk.visualCues.length; j++) {
                        const cue = chunk.visualCues[j];
                        const cueEnabled = activeCues[`${i}-${j}`] !== false; // [B-Roll Toggle]
                        if (cue.imageUrl) {
                            const ext = cue.imageUrl.startsWith("data:image/png") ? "png" : "jpg";
                            const fname = `scene_${i + 1}_cue_${j + 1}.${ext}`;
                            zip.file(fname, await dataUrlToBlob(cue.imageUrl)); // Always include in ZIP
                            cuesWithFiles.push({ ...cue, imageFile: fname, imageUrl: undefined, enabled: cueEnabled });
                        } else { cuesWithFiles.push({ ...cue, enabled: cueEnabled }); }
                    }
                    scene.visualCues = cuesWithFiles;
                } else if (chunk.imageUrl) {
                    const ext = chunk.imageUrl.startsWith("data:image/png") ? "png" : "jpg";
                    const fname = `scene_${i + 1}_default.${ext}`;
                    zip.file(fname, await dataUrlToBlob(chunk.imageUrl));
                    scene.imageFile = fname;
                }
                scenes.push(scene);
            }
            // Fixed canvas dimensions — always constant (CapCut-style)
            const canvasWidth = canvasSize.w;
            const canvasHeight = canvasSize.h;
            // [Bug #4] Determine bgm file extension and include bgMusic in projectInfo
            const bgmExt = bgmFile ? bgmFile.name.split('.').pop() || 'mp3' : null;
            const scriptJson: Record<string, unknown> = {
                projectInfo: {
                    title: topicInput || scenes[0]?.text || "Video", createdAt: new Date().toISOString(), source: "VAS Studio Web",
                    subtitleFont, subtitleFontSize, coverDuration, bRollDuration: brollDuration, introDuration, outroDuration, bgmVolume,
                    overlayEnabled, overlayOpacity,
                    visualFlowMode: visualFlowMode || 'dna_cover_loop',  // [Story Flow]
                    bgMusic: bgmExt ? `bgm.${bgmExt}` : undefined,  // [Bug #4] engine uses this to locate BGM file
                    canvasWidth, canvasHeight,  // [Bug #3] for font size scaling in engine
                },
                scenes,
            };
            if (dnaCoverFile && dnaCoverUrl) {
                const ext = dnaCoverFile.name.split(".").pop() || "png";
                const fname = `cover_dna.${ext}`;
                zip.file(fname, await dataUrlToBlob(dnaCoverUrl));
                (scriptJson.projectInfo as Record<string, unknown>).dnaCover = fname;
            }
            if (overlayEnabled && overlayFile) {
                const overlayExt = overlayFile.name.split('.').pop() || 'mp4';
                const overlayName = `overlay.${overlayExt}`;
                zip.file(overlayName, overlayFile);
                (scriptJson.projectInfo as Record<string, unknown>).overlayVideo = overlayName;
            }
            zip.file("script.json", JSON.stringify(scriptJson, null, 2));
            if (scriptText) zip.file("script.txt", scriptText);
            if (packagingText) zip.file("packaging.txt", packagingText);
            if (bgmFile && bgmExt) zip.file(`bgm.${bgmExt}`, bgmFile);
            const blob = await zip.generateAsync({ type: "blob" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a"); a.href = url; a.download = "vas_project.zip"; a.click();
            URL.revokeObjectURL(url); setDone(true);
        } catch (e: unknown) {
            setError(`ข้อผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally { setBuilding(false); }
    }

    // ── Cloud Render ─────────────────────────────────────────────────────────

    async function handleCancelRender() {
        if (!cloudJobId) return;
        try {
            const res = await fetch(`${CLOUD_RENDER_API}/cancel/${cloudJobId}`, { method: 'DELETE' });
            if (res.ok) {
                setRendering(false);
                setCloudStatus({ state: 'ยกเลิกแล้ว', progress: 0, isReady: false });
                setError('ยกเลิก Render แล้ว');
            }
        } catch (e) {
            setError('Cancel failed: ' + String(e));
        }
    }

    async function handleCloudRender() {
        setRendering(true); setDone(false); setError(""); setCloudJobId("");
        setCloudStatus({ state: "กำลังเตรียมไฟล์ ZIP...", progress: 0, isReady: false });
        try {
            const zip = new JSZip();
            const scenes = [];
            for (let i = 0; i < parsedChunks.length; i++) {
                if (activeChunks[i] === false) continue;
                const chunk = parsedChunks[i];
                const sceneOst = chunk.onScreenText ?? DEFAULT_OST;
                const scene: Record<string, unknown> = {
                    id: i + 1,
                    onScreenText: { text: chunk.cue, x: sceneOst.x, y: sceneOst.y, fontSize: sceneOst.fontSize, font: sceneOst.font, glowEffect: sceneOst.glowEffect, color: sceneOst.color },
                    text: chunk.text, duration: chunk.audioDuration || 5,
                    subtitles: chunk.subtitles || [],
                    subtitleLines: chunk.subtitleLines || [],  // [Short Mode V2] SUB lines from [SUB] tags
                    triggerText: chunk.triggerText, // [Story Flow]
                };
                if (i === 0 && chunk.cue2) {
                    const ost2 = chunk.onScreenText2 ?? DEFAULT_OST_HOOK2;
                    scene.onScreenText2 = { text: chunk.cue2, x: ost2.x, y: ost2.y, fontSize: ost2.fontSize, font: ost2.font, glowEffect: ost2.glowEffect, color: ost2.color };
                }
                if (i === 0 && chunk.cue3) {
                    const ost3 = chunk.onScreenText3 ?? DEFAULT_OST_HOOK3;
                    scene.onScreenText3 = { text: chunk.cue3, x: ost3.x, y: ost3.y, fontSize: ost3.fontSize, font: ost3.font, glowEffect: ost3.glowEffect, color: ost3.color };
                }
                console.log(`[CloudRender] Scene ${i + 1}: OST fontSize=${sceneOst.fontSize}px font=${sceneOst.font}`);
                if (chunk.audioBlob) {
                    const dur = await getAudioDuration(chunk.audioBlob);
                    scene.duration = Math.ceil(dur);
                    scene.audioFile = chunk.audioFilename || `scene_${i + 1}.wav`;
                    zip.file(scene.audioFile as string, chunk.audioBlob);
                }
                if (chunk.visualCues && chunk.visualCues.length > 0) {
                    const cuesWithFiles = [];
                    for (let j = 0; j < chunk.visualCues.length; j++) {
                        const cue = chunk.visualCues[j];
                        const cueEnabled = activeCues[`${i}-${j}`] !== false; // [B-Roll Toggle]
                        if (cue.imageUrl) {
                            const ext = cue.imageUrl.startsWith("data:image/png") ? "png" : "jpg";
                            const fname = `scene_${i + 1}_cue_${j + 1}.${ext}`;
                            zip.file(fname, await dataUrlToBlob(cue.imageUrl)); // Always include in ZIP
                            cuesWithFiles.push({ ...cue, imageFile: fname, imageUrl: undefined, enabled: cueEnabled });
                        } else { cuesWithFiles.push({ ...cue, enabled: cueEnabled }); }
                    }
                    scene.visualCues = cuesWithFiles;
                } else if (chunk.imageUrl) {
                    const ext = chunk.imageUrl.startsWith("data:image/png") ? "png" : "jpg";
                    const fname = `scene_${i + 1}_default.${ext}`;
                    zip.file(fname, await dataUrlToBlob(chunk.imageUrl));
                    scene.imageFile = fname;
                }
                scenes.push(scene);
            }
            console.log(`[CloudRender] All ${scenes.length} scenes prepared`);
            // Force correct canvas based on shortMode (not persisted orientation which can be stale)
            const renderCanvas = shortMode ? CANVAS_SIZES.vertical : CANVAS_SIZES.horizontal;
            const canvasWidth = renderCanvas.w;
            const canvasHeight = renderCanvas.h;
            console.log(`[CloudRender] shortMode=${shortMode} canvas=${canvasWidth}x${canvasHeight}`);
            // [Bug #4] Determine bgm file extension and include bgMusic in projectInfo
            const bgmExt = bgmFile ? bgmFile.name.split('.').pop() || 'mp3' : null;
            const scriptJson: Record<string, unknown> = {
                projectInfo: {
                    title: topicInput || scenes[0]?.text || "Video", createdAt: new Date().toISOString(), source: "VAS Studio Web",
                    subtitleFont, subtitleFontSize, coverDuration, bRollDuration: brollDuration, introDuration, outroDuration, bgmVolume,
                    overlayEnabled, overlayOpacity: overlayOpacity != null ? overlayOpacity / 100 : undefined,
                    visualFlowMode: visualFlowMode || 'dna_cover_loop',  // [Story Flow]
                    bgMusic: bgmExt ? `bgm.${bgmExt}` : undefined,  // [Bug #4] engine uses this to locate BGM file
                    canvasWidth, canvasHeight,  // [Bug #3] for font size scaling in engine
                },
                scenes,
            };
            console.log('[CloudRender] scriptJson built, adding assets to ZIP...');
            if (dnaCoverFile && dnaCoverUrl) {
                const ext = dnaCoverFile.name.split(".").pop() || "png";
                const fname = `cover_dna.${ext}`;
                zip.file(fname, await dataUrlToBlob(dnaCoverUrl));
                (scriptJson.projectInfo as Record<string, unknown>).dnaCover = fname;
            }
            if (overlayEnabled && overlayFile) {
                const overlayExt = overlayFile.name.split('.').pop() || 'mp4';
                const overlayName = `overlay.${overlayExt}`;
                zip.file(overlayName, overlayFile);
                (scriptJson.projectInfo as Record<string, unknown>).overlayVideo = overlayName;
            }
            zip.file("script.json", JSON.stringify(scriptJson, null, 2));
            if (scriptText) zip.file("script.txt", scriptText);
            if (packagingText) zip.file("packaging.txt", packagingText);
            if (bgmFile && bgmExt) zip.file(`bgm.${bgmExt}`, bgmFile);
            if (shortMode) {
                const { shortScript: sScript } = useStudioStore.getState();
                if (sScript) zip.file("short_script.txt", sScript);
                const allSubs = parsedChunks.map(c => c.subtitles || []);
                zip.file("subtitles.json", JSON.stringify(allSubs));
            }
            setCloudStatus(prev => ({ ...prev, state: "กำลังส่งเข้า Cloud ☁️..." }));
            const formData = new FormData();
            formData.append('zipFile', await zip.generateAsync({ type: "blob" }), `project_${Date.now()}.zip`);
            formData.append('renderConfig', JSON.stringify({
                enableFade: fadeEnabled,
                fadeDuration: fadeDuration,
                resolutionHeight: shortMode ? 1920 : resolutionHeight,
                enableZoom: false,
                orientation: shortMode ? 'vertical' : orientation,
                enableSubs: parsedChunks.some(c => c.subtitles && c.subtitles.length > 0),
                subtitleFontFamily: subtitleFont || 'Kanit',
                subtitleFontSize: subtitleFontSize || 36,
                subtitleY: subtitleY || 85,
                voiceSpeed: voiceSpeed || 1.0,
                enableBgm: !!bgmFile,
                bgmDuckingVolume: bgmVolume !== undefined ? bgmVolume / 100 : 0.15,
                bgmIntroDelay: introDuration || 0,
                bgmOutroDelay: outroDuration || 0,
                overlayOpacity: overlayEnabled ? (overlayOpacity / 100 || 0.5) : 0,
                enableDarkStrip: shortMode ? enableDarkStrip : undefined,
                skipGdriveUpload: process.env.NEXT_PUBLIC_ENABLE_GDRIVE !== 'true',
            }));
            const renderEndpoint = shortMode ? '/render-shorts' : '/render';
            const fetchUrl = `${CLOUD_RENDER_API}${renderEndpoint}`;
            console.log(`[CloudRender] Sending to: ${fetchUrl} orientation=${shortMode ? 'vertical' : orientation}`);
            const uploadRes = await fetch(fetchUrl, { method: 'POST', body: formData });
            if (!uploadRes.ok) throw new Error(`Upload failed: ${uploadRes.status}`);
            const { jobId } = await uploadRes.json();

            // Add job to global queue
            addRenderJob({
                jobId,
                projectName: (scriptJson.projectInfo as Record<string, unknown>)?.title as string || "Video Project",
                status: 'waiting',
                progress: 0,
                createdAt: Date.now(),
            });

            // Redirect to Status Step
            setRendering(false);
            setStep(6 as any);
            router.push('/studio/status');

        } catch (e: unknown) {
            setError(`Cloud Error: ${e instanceof Error ? e.message : String(e)}`);
            setRendering(false);
        }
    }

    // ── Download Short Script ────────────────────────────────────────────────

    function handleDownloadShortScript() {
        if (!shortScriptText) return;
        const blob = new Blob([shortScriptText], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "short_script.txt";
        a.click();
        URL.revokeObjectURL(url);
    }

    // ── Start Short Mode ──────────────────────────────────────────────────────

    function handleStartShortMode() {
        if (!shortScriptText) return;

        // [Short Mode V2] Auto-detect format: V2 uses [VOICE], V1 uses [LINE]
        const isV2Format = shortScriptText.includes("[VOICE]");

        if (isV2Format) {
            // ── V2 Parser: VOICE / SUB / BROLL / TEXT ──────────────────────────
            type V2Block = { voice: string; subs: string[]; broll: string; text: string };
            const blocks: V2Block[] = [];
            let cur: Partial<V2Block> | null = null;

            for (const raw of shortScriptText.split("\n")) {
                const l = raw.trim();
                if (l.startsWith("[VOICE]")) {
                    if (cur?.voice) blocks.push(cur as V2Block);
                    cur = { voice: l.replace(/^\[VOICE\]\s*/, ""), subs: [], broll: "", text: "" };
                } else if (l.startsWith("[SUB]") && cur) {
                    cur.subs = [...(cur.subs || []), l.replace(/^\[SUB\]\s*/, "")];
                } else if (l.startsWith("[BROLL]") && cur) {
                    cur.broll = l.replace(/^\[BROLL\]\s*/, "");
                } else if (l.startsWith("[TEXT]") && cur) {
                    cur.text = l.replace(/^\[TEXT\]\s*/, "");
                }
            }
            if (cur?.voice) blocks.push(cur as V2Block);

            if (blocks.length === 0) { setError("ไม่พบ [VOICE]/[SUB]/[BROLL]/[TEXT] ใน Short Script V2"); return; }

            const chunks = blocks.map((b, i) => ({
                cue: b.text || `ฉาก ${i + 1}`,           // TEXT → on-screen punch text
                text: b.voice,                              // VOICE → narration/TTS input
                subtitleLines: b.subs,                      // SUB[] → subtitle lines (V2 field)
                imagePrompt: b.broll,
                triggerText: b.text,                        // TEXT → B-roll trigger text
                visualCues: b.broll ? [{ prompt: b.broll, triggerText: b.text }] : [],
            }));

            setOrientation('vertical');
            setShortMode(true);
            setShortScript(shortScriptText);
            setParsedChunks(chunks);
            setStep(3);
            router.push("/studio/voice");

        } else {
            // ── V1 Legacy Parser: LINE / BROLL / TEXT (backward compat) ────────
            const lines = shortScriptText.split("\n");
            type Triplet = { line: string; broll: string; text: string };
            const triplets: Triplet[] = [];
            let cur: Partial<Triplet> | null = null;
            for (const raw of lines) {
                const l = raw.trim();
                if (l.startsWith("[LINE]")) {
                    if (cur?.line) triplets.push(cur as Triplet);
                    cur = { line: l.replace(/^\[LINE\]\s*/, ""), broll: "", text: "" };
                } else if (l.startsWith("[BROLL]") && cur) {
                    cur.broll = l.replace(/^\[BROLL\]\s*/, "");
                } else if (l.startsWith("[TEXT]") && cur) {
                    cur.text = l.replace(/^\[TEXT\]\s*/, "");
                } else if (l && cur && !cur.broll && !cur.text) {
                    // Sub-line belonging to current [LINE] block
                    cur.line += "\n" + l;
                }
            }
            if (cur?.line) triplets.push(cur as Triplet);
            if (triplets.length === 0) { setError("ไม่พบ [LINE]/[BROLL]/[TEXT] ใน Short Script"); return; }

            const chunks = triplets.map((t, i) => ({
                cue: t.text || `ฉาก ${i + 1}`,
                text: t.line,
                imagePrompt: t.broll,
                triggerText: t.text, // [Story Flow] Preserve triggerText for B-roll matching
                visualCues: t.broll ? [{ prompt: t.broll, triggerText: t.text }] : [],
            }));

            setOrientation('vertical');
            setShortMode(true);
            setShortScript(shortScriptText);
            setParsedChunks(chunks);
            setStep(3);
            router.push("/studio/voice");
        }
    }

    // ── Render ───────────────────────────────────────────────────────────────

    const activeChunk = parsedChunks[selectedChunkIndex];
    // If a B-Roll is selected, show it. Otherwise, prefer Global DNA Cover, then fallback to Scene Image.
    const canvasBg = (selectedBrollIndex !== null && activeChunk?.visualCues?.[selectedBrollIndex]?.imageUrl)
        ? activeChunk.visualCues[selectedBrollIndex].imageUrl
        : (dnaCoverUrl || activeChunk?.imageUrl || null);

    return (
        <div className="step-panel pt-2 pb-6">

            {/* Short Mode Banner */}
            {shortMode && (
                <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-gradient-to-r from-pink-600/20 to-violet-600/20 border border-pink-500/30 mb-4">
                    <div className="flex items-center gap-2 text-sm text-pink-200 font-medium">
                        🎬 <span>Short Mode เปิดอยู่</span>
                        <span className="text-[10px] text-pink-400/70">Render จะส่งไป /render-shorts (9:16 แนวตั้ง)</span>
                    </div>
                    <button onClick={() => { setShortMode(false); setOrientation('horizontal'); }}
                        className="px-3 py-1 rounded-lg text-xs font-medium bg-white/10 border border-white/20 text-slate-300 hover:bg-white/20 transition-all">
                        ปิด Short Mode
                    </button>
                </div>
            )}

            {/* ── Global Header ─────────────────────────────────────── */}
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Clapperboard className="text-violet-400" size={22} />
                        Director Mode
                        {shortMode && <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-600/30 border border-pink-500/40 text-pink-300">🎬 Short</span>}
                    </h2>
                    <p className="text-[11px] text-white/40 mt-0.5">ออกแบบตำแหน่ง On-Screen Text แล้ว Export DNA</p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleSyncAllText}
                        disabled={parsedChunks.length < 2}
                        title="Copy Scene 1 position & style to all scenes"
                        className="px-3 py-1.5 bg-sky-600/30 hover:bg-sky-500/40 border border-sky-500/40 text-sky-300 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-40"
                    >
                        <RefreshCw size={13} /> Sync All Text to Scene 1
                    </button>
                    <button onClick={handleStartServer} disabled={!!serverAction}
                        className="px-3 py-1.5 bg-emerald-600/30 hover:bg-emerald-500/40 border border-emerald-500/40 text-emerald-300 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-40">
                        {serverAction === "starting" ? <Loader2 size={13} className="animate-spin" /> : <Power size={13} />}
                        {serverAction === "starting" ? "Starting..." : "Start Server"}
                    </button>
                    <button onClick={handleStopServer} disabled={!!serverAction}
                        className="px-3 py-1.5 bg-red-600/30 hover:bg-red-500/40 border border-red-500/40 text-red-300 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-40">
                        {serverAction === "stopping" ? <Loader2 size={13} className="animate-spin" /> : <PowerOff size={13} />}
                        {serverAction === "stopping" ? "Stopping..." : "Stop Server"}
                    </button>
                    <label className={`px-3 py-1.5 border border-white/10 rounded-lg text-xs flex items-center gap-1.5 transition-colors ${importingZip ? 'bg-indigo-500/20 text-indigo-300' : 'bg-indigo-600/30 text-indigo-300 hover:bg-indigo-500/40 hover:text-white'} cursor-pointer`}>
                        {importingZip ? <Loader2 size={13} className="animate-spin" /> : <FileArchive size={13} />}
                        {importingZip ? 'กำลังโหลด...' : 'Upload ZIP'}
                        <input type="file" accept=".zip" onChange={handleImportZip} disabled={importingZip} className="hidden" />
                    </label>
                </div>
            </div>



            {/* ── MAIN 2-COLUMN LAYOUT ──────────────────────────────── */}
            <div className="flex gap-5 min-h-[calc(100vh-280px)]">

                {/* ═══ LEFT COLUMN — Controls ════════════════════════════════════════ */}
                <div className="w-72 shrink-0 space-y-4 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 pr-1">

                    {/* Scene selector */}
                    <div className="glass-card p-4 rounded-xl border border-white/5 bg-gradient-to-b from-violet-900/10 to-black/30">
                        <h3 className="text-xs font-semibold text-violet-300 mb-3 flex items-center gap-2"><Clapperboard size={13} /> เลือกฉาก</h3>
                        <div className="grid grid-cols-4 gap-1.5 max-h-32 overflow-y-auto">
                            {parsedChunks.map((chunk, idx) => (
                                <button key={idx} onClick={() => setSelectedChunkIndex(idx)}
                                    className={`rounded-lg py-1.5 text-[10px] font-semibold truncate transition-all ${selectedChunkIndex === idx ? 'bg-violet-600 text-white' : 'bg-white/5 text-white/50 hover:bg-white/10'}`}>
                                    #{idx + 1}
                                </button>
                            ))}
                            {parsedChunks.length === 0 && <p className="col-span-4 text-center text-white/30 text-[10px] py-2">ยังไม่มีฉาก</p>}
                        </div>
                    </div>

                    {/* On-Screen Title per scene */}
                    {parsedChunks[selectedChunkIndex] && (
                        <div className="glass-card p-4 flex flex-col gap-3 rounded-xl border border-violet-500/20 bg-gradient-to-b from-violet-900/10 to-black/30">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs font-semibold text-violet-300 flex items-center gap-1.5">🚀 On-Screen Title (ฉาก {selectedChunkIndex + 1})</h3>
                                {isHook ? (
                                    <button onClick={() => { const v = !ost.glowEffect; setOst({ glowEffect: v }); setOst2({ glowEffect: v }); setOst3({ glowEffect: v }); }}
                                        className={`px-2.5 py-1 rounded-lg border text-[10px] font-medium transition-colors ${ost.glowEffect ? 'bg-yellow-500/20 border-yellow-400/40 text-yellow-300' : 'bg-white/5 border-white/10 text-white/50'}`}>
                                        ✨ Glow All
                                    </button>
                                ) : (
                                    <button onClick={() => setOst({ glowEffect: !ost.glowEffect })}
                                        className={`px-2.5 py-1 rounded-lg border text-[10px] font-medium transition-colors ${ost.glowEffect ? 'bg-yellow-500/20 border-yellow-400/40 text-yellow-300' : 'bg-white/5 border-white/10 text-white/50'}`}>
                                        ✨ Glow
                                    </button>
                                )}
                            </div>

                            {/* --- Line 1 (or default) --- */}
                            <div className="space-y-2 p-2 rounded-lg bg-black/20 border border-white/5">
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-white/40 w-12">{isHook ? 'บรรทัด 1' : 'ข้อความ'}</span>
                                    {isHook && <ColorPickerPopover value={ost.color || '#ffcc00'} onChange={c => setOst({ color: c })} />}
                                </div>
                                <textarea
                                    value={parsedChunks[selectedChunkIndex]?.cue || ''}
                                    onChange={(e) => updateChunk(selectedChunkIndex, { cue: e.target.value })}
                                    rows={isHook ? 1 : 2}
                                    className="w-full bg-black/50 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500/60 resize-none scrollbar-thin scrollbar-thumb-white/10"
                                    placeholder={isHook ? "ข้อความบรรทัด 1" : "กด Shift + Enter เพื่อขึ้นบรรทัดใหม่"}
                                    onKeyDown={(e) => { e.stopPropagation(); }}
                                />
                                <div className="flex gap-2 text-white/50 text-[10px]">
                                    <div className="flex items-center flex-1 gap-2">
                                        <span className="w-8">Size</span>
                                        <input type="range" min="16" max="120" value={ost.fontSize} onChange={(e) => setOst({ fontSize: parseInt(e.target.value) })} className="flex-1 accent-violet-500 h-1.5 cursor-pointer" />
                                        <span className="w-6 font-mono text-white/80">{ost.fontSize}</span>
                                    </div>
                                </div>
                            </div>

                            {/* --- Hook Line 2 --- */}
                            {isHook && (
                                <div className="space-y-2 p-2 rounded-lg bg-black/20 border border-white/5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-white/40 w-12">บรรทัด 2</span>
                                        <ColorPickerPopover value={ost2.color || '#ffffff'} onChange={c => setOst2({ color: c })} />
                                    </div>
                                    <textarea
                                        value={parsedChunks[0]?.cue2 || ''}
                                        onChange={(e) => updateChunk(0, { cue2: e.target.value })}
                                        rows={1}
                                        className="w-full bg-black/50 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500/60 resize-none scrollbar-thin scrollbar-thumb-white/10"
                                        placeholder="ข้อความบรรทัด 2"
                                        onKeyDown={(e) => { e.stopPropagation(); }}
                                    />
                                    <div className="flex gap-2 text-white/50 text-[10px]">
                                        <div className="flex items-center flex-1 gap-2">
                                            <span className="w-8">Size</span>
                                            <input type="range" min="16" max="120" value={ost2.fontSize} onChange={(e) => setOst2({ fontSize: parseInt(e.target.value) })} className="flex-1 accent-violet-500 h-1.5 cursor-pointer" />
                                            <span className="w-6 font-mono text-white/80">{ost2.fontSize}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* --- Hook Line 3 --- */}
                            {isHook && (
                                <div className="space-y-2 p-2 rounded-lg bg-black/20 border border-white/5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-white/40 w-12">บรรทัด 3</span>
                                        <ColorPickerPopover value={ost3.color || '#ff3333'} onChange={c => setOst3({ color: c })} />
                                    </div>
                                    <textarea
                                        value={parsedChunks[0]?.cue3 || ''}
                                        onChange={(e) => updateChunk(0, { cue3: e.target.value })}
                                        rows={1}
                                        className="w-full bg-black/50 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500/60 resize-none scrollbar-thin scrollbar-thumb-white/10"
                                        placeholder="ข้อความบรรทัด 3"
                                        onKeyDown={(e) => { e.stopPropagation(); }}
                                    />
                                    <div className="flex gap-2 text-white/50 text-[10px]">
                                        <div className="flex items-center flex-1 gap-2">
                                            <span className="w-8">Size</span>
                                            <input type="range" min="16" max="120" value={ost3.fontSize} onChange={(e) => setOst3({ fontSize: parseInt(e.target.value) })} className="flex-1 accent-violet-500 h-1.5 cursor-pointer" />
                                            <span className="w-6 font-mono text-white/80">{ost3.fontSize}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Global Font for OST */}
                            <div className="flex gap-2 mt-1 px-1">
                                <span className="text-[10px] text-white/50 self-center">Font Family</span>
                                <select value={ost.font} onChange={(e) => {
                                    setOst({ font: e.target.value });
                                    if (isHook) { setOst2({ font: e.target.value }); setOst3({ font: e.target.value }); }
                                }}
                                    className="flex-1 bg-black/40 border border-white/10 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-violet-500/60">
                                    {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                                </select>
                            </div>

                            <p className="text-[9px] text-violet-400/70 mt-1 text-center">ลากกล่องข้อความบน Canvas เพื่อปรับตำแหน่ง</p>
                        </div>
                    )}

                    {/* Subtitle Engine */}
                    <div className="glass-card p-4 rounded-xl border border-white/5 bg-gradient-to-b from-orange-900/5 to-black/30">
                        <h3 className="text-xs font-semibold text-white mb-3 flex items-center gap-2"><Wand2 className="text-orange-400" size={13} /> Subtitle Engine (Whisper)</h3>
                        <div className="flex items-center gap-2 mb-3">
                            <select value={subtitleFont} onChange={(e) => setSubtitleFont(e.target.value)}
                                className="flex-1 bg-black/40 border border-white/10 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-orange-500/60">
                                {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                            </select>
                        </div>
                        <div className="flex items-center gap-2 mb-3 px-1">
                            <span className="text-[10px] text-white/50 shrink-0">Size:</span>
                            <input type="range" min={16} max={80} value={subtitleFontSize} onChange={(e) => setSubtitleFontSize(Number(e.target.value))}
                                className="flex-1 accent-orange-500 h-1.5 cursor-pointer" />
                            <span className="text-[10px] text-white font-mono w-8 text-right">{subtitleFontSize}px</span>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => handleGenerateSubtitles(false)} disabled={generatingSubs || audioCount === 0}
                                className={`flex-1 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-all ${generatingSubs ? 'bg-orange-500/20 text-orange-400' : audioCount === 0 ? 'bg-white/5 text-white/30' : 'bg-orange-500 hover:bg-orange-600 text-white'}`}>
                                {generatingSubs ? <><Loader2 size={13} className="animate-spin" /> {subsProgress > 0 ? `${subsProgress}%` : "กำลังดึงเวลา..."}</> : <><Wand2 size={13} /> สร้างซับไตเติ้ล</>}
                            </button>
                            {generatingSubs && (
                                <button onClick={() => { if (abortSubsRef.current) { abortSubsRef.current.abort(); abortSubsRef.current = null; } }}
                                    className="px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center transition-all bg-red-500/20 text-red-500 hover:bg-red-500/40 border border-red-500/30"
                                    title="ยกเลิกการสร้าง">
                                    ยกเลิก
                                </button>
                            )}
                            <button onClick={() => { if (window.confirm('ล้างซับไตเติ้ลทั้งหมด?')) { const chunks = useStudioStore.getState().parsedChunks; chunks.forEach((_, i) => updateChunk(i, { subtitles: [] })); setSubsProgress(0); } }} disabled={generatingSubs}
                                className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 transition-all border ${generatingSubs ? 'bg-white/5 text-white/30 border-white/5' : 'bg-black/30 border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300'}`}
                                title="ล้างซับไตเติ้ลทั้งหมด">
                                <Trash2 size={13} />
                            </button>
                        </div>
                        {subsProgress === 100 && <p className="text-[10px] text-green-400 text-center mt-1 flex items-center justify-center gap-1"><CheckCircle size={10} /> เสร็จสมบูรณ์</p>}

                        {/* Subtitle Preview Player */}
                        {parsedChunks.some(c => c.subtitles && c.subtitles.length > 0 && c.audioBlob) && (
                            <div className="mt-2 p-2 rounded-lg bg-black/40 border border-cyan-500/20">
                                <div className="flex items-center gap-2 mb-1">
                                    <p className="text-[10px] text-cyan-400 font-medium flex-1">ทดสอบซับไตเติ้ล (เสียง+ข้อความ)</p>
                                    {subPreview?.playing ? (
                                        <button onClick={() => {
                                            subPreviewAudioRef.current?.pause();
                                            if (subPreviewTimerRef.current) cancelAnimationFrame(subPreviewTimerRef.current);
                                            setSubPreview(null);
                                        }} className="px-2 py-1 rounded bg-red-500/20 text-red-400 text-[10px] flex items-center gap-1 hover:bg-red-500/30">
                                            <Square size={10} /> หยุด
                                        </button>
                                    ) : null}
                                </div>
                                {/* Scene selector buttons */}
                                <div className="flex flex-wrap gap-1 mb-1">
                                    {parsedChunks.map((chunk, idx) => {
                                        const hasSubs = chunk.subtitles && chunk.subtitles.length > 0 && chunk.audioBlob;
                                        if (!hasSubs) return null;
                                        const isActive = subPreview?.playing && subPreview.sceneIdx === idx;
                                        return (
                                            <button key={idx} onClick={() => {
                                                // Stop previous
                                                subPreviewAudioRef.current?.pause();
                                                if (subPreviewTimerRef.current) cancelAnimationFrame(subPreviewTimerRef.current);
                                                // Play this scene
                                                const audio = new Audio(URL.createObjectURL(chunk.audioBlob!));
                                                subPreviewAudioRef.current = audio;
                                                setSubPreview({ playing: true, sceneIdx: idx, currentText: '...', currentTime: 0 });
                                                audio.play();
                                                const subs = chunk.subtitles!;
                                                const tick = () => {
                                                    const t = audio.currentTime;
                                                    const active = subs.find(s => t >= s.start && t < s.end);
                                                    setSubPreview(prev => prev ? { ...prev, currentText: active?.text || '', currentTime: t } : null);
                                                    if (!audio.paused && !audio.ended) {
                                                        subPreviewTimerRef.current = requestAnimationFrame(tick);
                                                    } else if (audio.ended) {
                                                        setSubPreview(null);
                                                    }
                                                };
                                                subPreviewTimerRef.current = requestAnimationFrame(tick);
                                            }}
                                            className={`px-2 py-1 rounded text-[10px] font-medium flex items-center gap-1 transition-all ${
                                                isActive ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-500/50' : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/70 border border-white/10'
                                            }`}>
                                                <Play size={9} /> ฉาก {idx + 1}
                                            </button>
                                        );
                                    })}
                                </div>
                                {/* Live subtitle display */}
                                {subPreview?.playing && (
                                    <div className="bg-black/60 rounded-lg p-3 text-center min-h-[48px] flex flex-col items-center justify-center border border-white/10">
                                        <p className="text-white text-sm font-medium leading-relaxed">
                                            {subPreview.currentText || <span className="text-white/20">...</span>}
                                        </p>
                                        <p className="text-[9px] text-white/30 mt-1 font-mono">
                                            ฉาก {subPreview.sceneIdx + 1} | {subPreview.currentTime.toFixed(1)}s
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Media Assets */}
                    <div className="glass-card p-4 rounded-xl border border-white/5 bg-gradient-to-b from-blue-900/5 to-black/30">
                        <h3 className="text-xs font-semibold text-white mb-3 flex items-center gap-2"><Music className="text-blue-400" size={13} /> Media Assets</h3>
                        {/* BGM File picker + remove button */}
                        <div className="flex items-center gap-1.5 mb-2">
                            <label className="flex-1 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[11px] text-white/70 flex justify-center items-center gap-1.5 cursor-pointer transition-colors">
                                <Music size={12} /> {bgmFile ? bgmFile.name : "เลือกเพลง BGM"}
                                <input type="file" accept="audio/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) { const f = e.target.files[0]; setBgm(f, URL.createObjectURL(f)); } }} />
                            </label>
                            {bgmFile && (
                                <button onClick={() => setBgm(null, null)} title="เอา BGM ออก"
                                    className="flex-shrink-0 w-7 h-7 flex items-center justify-center bg-red-500/20 hover:bg-red-500/40 border border-red-500/30 rounded-lg text-red-400 transition-colors text-sm">
                                    ✕
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px] mb-2 px-1">
                            <div>
                                <p className="text-white/50 mb-1">Intro Delay (s) <span className="opacity-50">(เริ่มเสียงดัง)</span></p>
                                <input type="number" min={0} max={30} value={introDuration} onChange={(e) => setIntroDuration(Number(e.target.value))} className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-white text-center focus:outline-none focus:border-blue-500/60" />
                            </div>
                            <div>
                                <p className="text-white/50 mb-1">Outro Delay (s) <span className="opacity-50">(จบเสียงดัง)</span></p>
                                <input type="number" min={0} max={30} value={outroDuration} onChange={(e) => setOutroDuration(Number(e.target.value))} className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-white text-center focus:outline-none focus:border-blue-500/60" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-white/50 px-1 mt-2">
                            <span>BGM Volume <span className="opacity-50">(ระดับเสียงพูด)</span></span><span>{bgmVolume}%</span>
                        </div>
                        <input type="range" min={0} max={100} value={bgmVolume} onChange={(e) => setBgmVolume(Number(e.target.value))}
                            className="w-full accent-blue-500 h-1.5 cursor-pointer mt-1 mb-4" />

                        <hr className="border-white/5 mb-3" />
                        <h4 className="text-[11px] text-white/70 mb-2 px-1 flex items-center gap-2"><Video size={12} /> Video Overlay (Smoke / Dust)</h4>
                        <div className="bg-black/20 rounded-lg p-2 border border-white/5 space-y-2">
                            {/* Overlay File picker + remove button */}
                            <div className="flex items-center gap-1.5">
                                <label className="flex-1 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] text-white/70 flex justify-center items-center gap-1.5 cursor-pointer transition-colors">
                                    <Upload size={10} /> {overlayFile ? overlayFile.name : "Upload Overlay (.mp4)"}
                                    <input type="file" accept="video/mp4" className="hidden" onChange={(e) => { if (e.target.files?.[0]) { const f = e.target.files[0]; setOverlay(f, URL.createObjectURL(f)); setOverlayEnabled(true); } }} />
                                </label>
                                {overlayFile && (
                                    <button onClick={() => { setOverlay(null, null); setOverlayEnabled(false); }} title="เอา Overlay ออก"
                                        className="flex-shrink-0 w-7 h-7 flex items-center justify-center bg-red-500/20 hover:bg-red-500/40 border border-red-500/30 rounded-lg text-red-400 transition-colors text-sm">
                                        ✕
                                    </button>
                                )}
                            </div>
                            <div className="flex items-center gap-2 px-1">
                                <span className="text-[10px] text-white/50 w-12 text-right">Opacity:</span>
                                <input type="range" min={0} max={100} value={overlayOpacity} onChange={(e) => setOverlayOpacity(Number(e.target.value))} className="flex-1 accent-blue-500 h-1 cursor-pointer" />
                                <span className="text-[10px] text-white/70 w-8 text-right">{overlayOpacity}%</span>
                            </div>
                        </div>
                    </div>

                    {/* Render Options */}
                    <div className="glass-card p-4 rounded-xl border border-white/5 bg-gradient-to-b from-slate-800/30 to-black/30">
                        <h3 className="text-xs font-semibold text-white mb-3 flex items-center gap-2"><Settings2 className="text-slate-400" size={13} /> Render Options</h3>

                        {/* Orientation Picker */}
                        <div className="mb-3">
                            <p className="text-[10px] text-white/50 mb-1.5">รูปแบบวิดีโอ (Orientation)</p>
                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={() => setOrientation('vertical')}
                                    className={`py-2 text-xs rounded-lg border font-medium transition-all flex items-center justify-center gap-1.5 ${orientation === 'vertical'
                                        ? 'bg-violet-600/40 border-violet-400/60 text-violet-200'
                                        : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'
                                        }`}>
                                    <span className="text-base leading-none">📱</span> 9:16 Vertical
                                </button>
                                <button onClick={() => setOrientation('horizontal')}
                                    className={`py-2 text-xs rounded-lg border font-medium transition-all flex items-center justify-center gap-1.5 ${orientation === 'horizontal'
                                        ? 'bg-blue-600/40 border-blue-400/60 text-blue-200'
                                        : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'
                                        }`}>
                                    <span className="text-base leading-none">🖥️</span> 16:9 Horizontal
                                </button>
                            </div>
                            <p className="text-[9px] text-white/30 mt-1">
                                {orientation === 'vertical' ? '9:16 — TikTok / Reels / YouTube Shorts' : '16:9 — YouTube / Landscape'}
                            </p>
                        </div>

                        <hr className="border-white/5 mb-3" />

                        {/* Resolution Picker */}
                        <div className="mb-3">
                            <p className="text-[10px] text-white/50 mb-1.5">ความละเอียดวิดีโอ (Resolution)</p>
                            <div className="grid grid-cols-3 gap-1.5">
                                {([480, 720, 1080] as const).map(r => (
                                    <button key={r} onClick={() => setResolutionHeight(r)}
                                        className={`py-1.5 text-xs rounded-lg border font-medium transition-all ${resolutionHeight === r
                                            ? 'bg-violet-600/40 border-violet-400/60 text-violet-200'
                                            : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'
                                            }`}
                                    >
                                        {r}p {r === 480 ? '⚡' : r === 720 ? '✅' : '🎬'}
                                    </button>
                                ))}
                            </div>
                            <p className="text-[9px] text-white/30 mt-1">
                                {resolutionHeight === 480 ? '480p — ทดสอบเร็วมาก' : resolutionHeight === 720 ? '720p — HD มาตรฐาน' : '1080p — Full HD โปรดักชั่น'}
                            </p>
                        </div>

                        <hr className="border-white/5 mb-3" />

                        {/* Fade Transition Toggle */}
                        <div className="mb-3">
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-[10px] text-white/50">Fade Transition (เฟดภาพ)</p>
                                <button onClick={() => setFadeEnabled(!fadeEnabled)}
                                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${fadeEnabled ? 'bg-violet-600' : 'bg-white/10'
                                        }`}
                                >
                                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${fadeEnabled ? 'translate-x-4' : 'translate-x-1'
                                        }`} />
                                </button>
                            </div>
                            {fadeEnabled && (
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-white/40 shrink-0">ความเร็ว:</span>
                                    <input type="range" min={0.2} max={2} step={0.1} value={fadeDuration}
                                        onChange={(e) => setFadeDuration(parseFloat(e.target.value))}
                                        className="flex-1 accent-violet-500 h-1.5 cursor-pointer" />
                                    <span className="text-[10px] text-white font-mono w-10 text-right">{fadeDuration.toFixed(1)}s</span>
                                </div>
                            )}
                        </div>

                        {/* Dark Strip Toggle (Short Mode only) */}
                        {shortMode && (
                            <>
                                <hr className="border-white/5 mb-3" />
                                <div className="mb-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-[10px] text-white/50">แถบดำหลัง OST (Dark Strip)</p>
                                        <button onClick={() => setEnableDarkStrip(!enableDarkStrip)}
                                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${enableDarkStrip ? 'bg-violet-600' : 'bg-white/10'
                                                }`}
                                        >
                                            <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${enableDarkStrip ? 'translate-x-4' : 'translate-x-1'
                                                }`} />
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}

                        <hr className="border-white/5 mb-3" />

                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div>
                                <p className="text-white/50 mb-1">Cover Duration (s)</p>
                                <input type="number" min={1} max={30} value={coverDuration} onChange={(e) => setCoverDuration(Number(e.target.value))}
                                    className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-white text-center focus:outline-none focus:border-violet-500/60" />
                            </div>
                            <div>
                                <p className="text-white/50 mb-1">B-Roll Duration (s)</p>
                                <input type="number" min={1} max={120} value={brollDuration} onChange={(e) => setBrollDuration(Number(e.target.value))}
                                    className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-white text-center focus:outline-none focus:border-violet-500/60" />
                            </div>
                        </div>
                    </div>

                    {/* Project Preview card */}
                    <div className="glass-card p-4 rounded-xl border border-white/5 bg-gradient-to-b from-green-900/5 to-black/30">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-xs font-semibold text-white flex items-center gap-2"><ImageIcon className="text-green-400" size={13} /> Project Preview</h3>
                            <button onClick={playSlideshow} className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${slideshowActive ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30' : 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/30'}`}>
                                {slideshowActive ? <><Square size={12} /> หยุดเล่น</> : <><Play size={12} /> เล่น Slideshow</>}
                            </button>
                        </div>
                        <div className="space-y-1 text-[10px] mb-3">
                            <div className="flex justify-between text-white/50"><span>ฉาก:</span><span className="text-white">{parsedChunks.length}</span></div>
                            <div className="flex justify-between text-white/50"><span>เสียง:</span><span className={audioCount === parsedChunks.length && audioCount > 0 ? "text-green-400" : "text-yellow-400"}>{audioCount}/{parsedChunks.length}</span></div>
                            <div className="flex justify-between text-white/50"><span>ภาพ:</span><span className={imageCount > 0 ? "text-green-400" : "text-yellow-400"}>{imageCount}/{parsedChunks.length}</span></div>
                            <div className="flex justify-between text-white/50"><span>DNA Cover:</span><span className={dnaCoverFile ? "text-green-400" : "text-white/30"}>{dnaCoverFile ? "✅ พร้อม" : "—"}</span></div>
                            <hr className="border-white/5 my-1" />
                            <div className="flex justify-between text-white/50"><span>Subtitle:</span><span className={parsedChunks.some(c => c.subtitles && c.subtitles.length > 0) ? "text-orange-400" : "text-white/30"}>{parsedChunks.some(c => c.subtitles && c.subtitles.length > 0) ? "✅ Whisper" : "—"}</span></div>
                            <div className="flex justify-between text-white/50"><span>Music BGM:</span><span className={bgmFile ? "text-green-400" : "text-white/30"}>{bgmFile ? `✅ ${bgmVolume}%` : "—"}</span></div>
                            <div className="flex justify-between text-white/50"><span>Video Overlay:</span><span className={overlayEnabled && overlayFile ? "text-blue-400" : "text-white/30"}>{overlayEnabled && overlayFile ? `✅ ${overlayOpacity}%` : "—"}</span></div>
                            <hr className="border-white/5 my-1" />
                            <div className="flex justify-between text-white/50"><span>Cover Duration:</span><span className="text-white font-mono">{coverDuration}s</span></div>
                            <div className="flex justify-between text-white/50"><span>B-Roll Duration:</span><span className="text-white font-mono">{brollDuration}s</span></div>
                            <div className="flex justify-between text-white/50"><span>Resolution:</span><span className="text-violet-300 font-mono">{resolutionHeight}p</span></div>
                            <div className="flex justify-between text-white/50"><span>Fade:</span><span className={fadeEnabled ? "text-green-400" : "text-white/30"}>{fadeEnabled ? `${fadeDuration.toFixed(1)}s` : "ปิด"}</span></div>
                        </div>
                        {done && <p className="text-[10px] text-green-400 flex items-center gap-1 mb-2"><CheckCircle size={10} /> ดาวน์โหลดเสร็จแล้ว!</p>}
                        {error && <p className="text-[10px] text-red-400 mb-2 break-all">{error}</p>}
                        <button onClick={handleDownload} disabled={building || parsedChunks.length === 0}
                            className="w-full py-2.5 rounded-lg font-bold text-white text-xs bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 flex items-center justify-center gap-2 disabled:opacity-50 mb-2">
                            {building ? <><Loader2 size={13} className="animate-spin" /> สร้าง ZIP...</> : <><FileArchive size={13} /> Download All (.zip)</>}
                        </button>
                        {/* Cloud Render Button + Cancel Button */}
                        <div className="flex gap-2">
                            <button onClick={handleCloudRender} disabled={rendering || building || parsedChunks.length === 0 || cloudStatus.isReady}
                                className="flex-1 py-2.5 rounded-lg font-bold text-white text-xs bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 flex items-center justify-center gap-2 disabled:opacity-50">
                                {rendering ? <><Loader2 size={13} className="animate-spin" /> {cloudStatus.state || 'กำลังส่งขึ้น Cloud...'}</> : <><Upload size={13} /> 🚀 Cloud Render ({resolutionHeight}p)</>}
                            </button>
                            {rendering && cloudJobId && (
                                <button onClick={handleCancelRender}
                                    className="px-3 py-2.5 rounded-lg font-bold text-white text-xs bg-red-600 hover:bg-red-500 flex items-center justify-center gap-1.5 transition-colors"
                                    title="ยกเลิก Render">
                                    ✕ ยกเลิก
                                </button>
                            )}
                        </div>
                        {(rendering || cloudStatus.isReady || cloudJobId) && (
                            <div className="mt-2 bg-indigo-900/20 border border-indigo-500/30 rounded-lg p-2">
                                <div className="flex justify-between text-[10px] text-indigo-300 mb-1">
                                    <span>{cloudStatus.state}</span><span>{cloudStatus.progress}%</span>
                                </div>
                                <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
                                    <div className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 transition-all" style={{ width: `${cloudStatus.progress}%` }} />
                                </div>
                                {cloudStatus.isReady && (
                                    <a href={`${CLOUD_RENDER_API}/download/${cloudJobId}`} target="_blank" rel="noreferrer"
                                        className="mt-2 w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 bg-green-500 text-white text-[10px] font-bold rounded-lg">
                                        <Download size={10} /> ดาวน์โหลด MP4
                                    </a>
                                )}
                            </div>
                        )}
                    </div>

                </div>
                {/* ═══════════════════════════════════════════════════════════════════ */}

                {/* ═══ RIGHT COLUMN — Canvas ════════════════════════════════════════ */}
                <div className="flex-1 flex flex-col gap-4 min-w-0">

                    {/* ── Main Canvas (CapCut-style: fixed internal resolution + CSS scale) ── */}
                    <div ref={containerRef} className="relative w-full flex items-center justify-center" style={{ aspectRatio: orientation === 'vertical' ? '9/16' : '16/9', maxHeight: '70vh' }}>
                        <div
                            ref={canvasRef}
                            onMouseMove={handleMouseMove}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseUp}
                            className="relative rounded-xl overflow-hidden shadow-2xl border border-white/10 select-none"
                            style={{
                                width: canvasSize.w,
                                height: canvasSize.h,
                                background: '#0a0a0f',
                                cursor: (draggingOstIdx.current !== null || isDraggingSubtitle.current) ? 'grabbing' : 'default',
                                transform: `scale(${previewScale})`,
                                transformOrigin: 'center center',
                            }}
                        >
                            {/* Background image */}
                            {canvasBg && (
                                <img src={canvasBg} alt="canvas bg" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
                            )}
                            {!canvasBg && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <p className="text-white/20 text-sm text-center">ไม่มี DNA Cover หรือภาพ B-Roll<br /><span className="text-xs">อัปโหลด DNA Cover ในขั้น Visuals</span></p>
                                </div>
                            )}

                            {/* Overlay */}
                            {overlayEnabled && overlayUrl && (
                                <video src={overlayUrl} autoPlay loop muted style={{ opacity: overlayOpacity / 100, mixBlendMode: 'screen' }} className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
                            )}
                            {overlayEnabled && !overlayUrl && <div className="absolute inset-0 bg-black/30 pointer-events-none" style={{ opacity: overlayOpacity / 100 }} />}

                            {/* Draggable On-Screen Text Box 1 */}
                            {parsedChunks[selectedChunkIndex] && selectedBrollIndex === null && (
                                <div
                                    onMouseDown={(e) => handleMouseDownOst(e, 1, ost)}
                                    style={{
                                        position: 'absolute',
                                        left: `${ost.x}%`,
                                        top: `${ost.y}%`,
                                        transform: 'translateX(-50%)',
                                        cursor: 'grab',
                                        userSelect: 'none',
                                        zIndex: 10,
                                    }}
                                    className="group flex flex-col items-center justify-center text-center"
                                >
                                    <div
                                        style={{
                                            fontFamily: `"${ost.font}", sans-serif`,
                                            fontSize: `${ost.fontSize}px`,
                                            color: ost.color || '#ffffff',
                                            textShadow: '0 2px 8px rgba(0,0,0,0.9)',
                                            whiteSpace: 'pre-wrap',
                                            textAlign: 'center',
                                            animation: ost.glowEffect ? 'breathingGlow 2s ease-in-out infinite' : 'none',
                                        }}
                                        className="font-bold px-3 py-1.5 border border-dashed border-white/60 rounded-md group-hover:border-violet-400 transition-colors"
                                    >
                                        {parsedChunks[selectedChunkIndex]?.cue || 'On-Screen Text'}
                                    </div>
                                </div>
                            )}

                            {/* Draggable On-Screen Text Box 2 (Hook Only) */}
                            {isHook && selectedBrollIndex === null && parsedChunks[0]?.cue2 && (
                                <div
                                    onMouseDown={(e) => handleMouseDownOst(e, 2, ost2)}
                                    style={{
                                        position: 'absolute',
                                        left: `${ost2.x}%`,
                                        top: `${ost2.y}%`,
                                        transform: 'translateX(-50%)',
                                        cursor: 'grab',
                                        userSelect: 'none',
                                        zIndex: 11,
                                    }}
                                    className="group flex flex-col items-center justify-center text-center"
                                >
                                    <div
                                        style={{
                                            fontFamily: `"${ost2.font}", sans-serif`,
                                            fontSize: `${ost2.fontSize}px`,
                                            color: ost2.color || '#ffffff',
                                            textShadow: '0 2px 8px rgba(0,0,0,0.9)',
                                            whiteSpace: 'pre-wrap',
                                            textAlign: 'center',
                                            animation: ost2.glowEffect ? 'breathingGlow 2s ease-in-out infinite' : 'none',
                                        }}
                                        className="font-bold px-3 py-1.5 border border-dashed border-white/60 rounded-md group-hover:border-violet-400 transition-colors"
                                    >
                                        {parsedChunks[0]?.cue2}
                                    </div>
                                </div>
                            )}

                            {/* Draggable On-Screen Text Box 3 (Hook Only) */}
                            {isHook && selectedBrollIndex === null && parsedChunks[0]?.cue3 && (
                                <div
                                    onMouseDown={(e) => handleMouseDownOst(e, 3, ost3)}
                                    style={{
                                        position: 'absolute',
                                        left: `${ost3.x}%`,
                                        top: `${ost3.y}%`,
                                        transform: 'translateX(-50%)',
                                        cursor: 'grab',
                                        userSelect: 'none',
                                        zIndex: 12,
                                    }}
                                    className="group flex flex-col items-center justify-center text-center"
                                >
                                    <div
                                        style={{
                                            fontFamily: `"${ost3.font}", sans-serif`,
                                            fontSize: `${ost3.fontSize}px`,
                                            color: ost3.color || '#ff3333',
                                            textShadow: '0 2px 8px rgba(0,0,0,0.9)',
                                            whiteSpace: 'pre-wrap',
                                            textAlign: 'center',
                                            animation: ost3.glowEffect ? 'breathingGlow 2s ease-in-out infinite' : 'none',
                                        }}
                                        className="font-bold px-3 py-1.5 border border-dashed border-white/60 rounded-md group-hover:border-violet-400 transition-colors"
                                    >
                                        {parsedChunks[0]?.cue3}
                                    </div>
                                </div>
                            )}

                            {/* Subtitle preview at bottom */}
                            {parsedChunks[selectedChunkIndex] && (
                                <div
                                    onMouseDown={handleSubtitleMouseDown}
                                    style={{
                                        position: 'absolute',
                                        left: 0,
                                        right: 0,
                                        top: `${subtitleY}%`,
                                        cursor: 'ns-resize', // indicate vertical drag
                                        userSelect: 'none',
                                    }}
                                    className="text-center group flex justify-center"
                                >
                                    <span style={{ fontFamily: `"${subtitleFont}", sans-serif`, fontSize: `${subtitleFontSize}px` }}
                                        className="text-white/70 bg-black/50 px-3 py-1 rounded-md text-shadow border border-transparent group-hover:border-white/30 transition-colors">
                                        ซับไตเติ้ล ตัวอย่าง / Subtitle Preview
                                    </span>
                                </div>
                            )}

                            {/* Canvas info badge */}
                            <div className="absolute top-3 left-3 px-2 py-1 bg-black/60 rounded-full text-[9px] text-white/60 backdrop-blur-md pointer-events-none">
                                Preview Editor · {canvasSize.w}×{canvasSize.h} · ฉาก {selectedChunkIndex + 1}/{parsedChunks.length || '-'}
                            </div>
                            {parsedChunks[selectedChunkIndex]?.subtitles && parsedChunks[selectedChunkIndex].subtitles!.length > 0 && (
                                <div className="absolute top-3 right-3 px-2 py-1 bg-orange-500/30 border border-orange-500/50 rounded-full text-[9px] text-orange-300 backdrop-blur-md pointer-events-none flex items-center gap-1">
                                    <CheckCircle size={9} /> Whisper timestamps
                                </div>
                            )}
                        </div>
                    </div>



                    {/* ── Timeline ── */}
                    <div className="glass-card p-4 rounded-xl border border-white/5 bg-black/40">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs text-white/70 font-medium flex items-center gap-2"><Settings2 size={13} className="text-violet-400" /> Timeline</span>
                            <span className="text-[10px] text-white/30">{parsedChunks.length} ฉาก</span>
                        </div>
                        <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-white/10 items-end">
                            {parsedChunks.map((chunk, idx) => (
                                <div key={idx} className={`shrink-0 flex flex-col gap-2 p-2 rounded-xl transition-all ${selectedChunkIndex === idx ? 'bg-white/5 border border-violet-500/30 shadow-[0_4px_20px_rgba(139,92,246,0.1)]' : 'border border-white/5 bg-black/20 hover:bg-white/5'}`}>
                                    {/* Scene Header */}
                                    <div className="flex items-center justify-between px-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-bold text-white bg-black/60 px-2 py-0.5 rounded">#{idx + 1}</span>
                                            <span className="text-[10px] text-white/70 font-medium max-w-[120px] truncate">{chunk.cue || "Scene"}</span>
                                        </div>
                                        {chunk.subtitles && chunk.subtitles.length > 0 && (
                                            <span className="text-[8px] text-orange-300 bg-orange-900/60 px-1.5 py-0.5 rounded ml-2" title="Whisper Selected">W</span>
                                        )}
                                    </div>

                                    {/* Layers container */}
                                    <div className="flex gap-2 items-center">
                                        {/* DNA Cover Thumbnail */}
                                        <div onClick={() => { setSelectedChunkIndex(idx); setSelectedBrollIndex(null); }}
                                            className={`w-28 aspect-video rounded-lg shrink-0 relative cursor-pointer border-2 transition-all overflow-hidden ${selectedChunkIndex === idx && selectedBrollIndex === null ? 'border-violet-500 shadow-[0_0_12px_rgba(139,92,246,0.6)] z-10 scale-[1.02]' : 'border-transparent hover:border-white/20'}`}>
                                            {(dnaCoverUrl || chunk.imageUrl) ? <img src={(dnaCoverUrl || chunk.imageUrl) as string} className="w-full h-full object-cover opacity-80" /> : <div className="w-full h-full bg-white/5" />}
                                            <div className="absolute inset-x-0 bottom-0 flex justify-center pointer-events-none pb-1 bg-gradient-to-t from-black/80 to-transparent">
                                                <span className="text-[8px] font-bold text-white px-1 shadow-sm">DNA Cover</span>
                                            </div>
                                        </div>

                                        {/* B-Roll Thumbnails */}
                                        {chunk.visualCues && chunk.visualCues.length > 0 && (
                                            <>
                                                <div className="w-px h-8 bg-white/10 shrink-0 mx-0.5" />
                                                {chunk.visualCues.map((cue, j) => (
                                                    <div key={j} onClick={() => { setSelectedChunkIndex(idx); setSelectedBrollIndex(j); }}
                                                        className={`w-24 aspect-video rounded-lg shrink-0 relative cursor-pointer border-2 transition-all overflow-hidden ${selectedChunkIndex === idx && selectedBrollIndex === j ? 'border-violet-500 shadow-[0_0_12px_rgba(139,92,246,0.6)] z-10 scale-[1.02]' : 'border-transparent hover:border-white/20'}`}>
                                                        {cue.imageUrl ? <img src={cue.imageUrl} className="w-full h-full object-cover opacity-80" /> : <div className="w-full h-full flex items-center justify-center text-[8px] text-white/30 bg-white/5">B-Roll {j + 1}</div>}
                                                        <div className="absolute inset-x-0 bottom-0 flex justify-center pointer-events-none pb-1 bg-gradient-to-t from-black/80 to-transparent">
                                                            <span className="text-[8px] font-bold text-white px-1 shadow-sm">B-Roll {j + 1}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {parsedChunks.length === 0 && (
                                <div className="w-full h-16 flex items-center justify-center border border-dashed border-white/10 rounded-lg text-white/30 text-[10px]">
                                    ยังไม่มีข้อมูลฉาก (รอการสกัด Script)
                                </div>
                            )}
                        </div>

                        {/* Whisper track */}
                        {parsedChunks[selectedChunkIndex]?.subtitles && parsedChunks[selectedChunkIndex].subtitles!.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-white/5">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] text-orange-400 font-medium">Whisper Timestamps (ฉาก {selectedChunkIndex + 1})</span>
                                    <div className="flex gap-1.5">
                                        <button onClick={() => handleRegenerateSceneSubtitle(selectedChunkIndex)} disabled={generatingSubs}
                                            className="text-[9px] px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 hover:bg-orange-500/40 border border-orange-500/30 transition-colors disabled:opacity-40"
                                            title="สร้าง subtitle ใหม่เฉพาะฉากนี้">
                                            ⟳ สร้างใหม่ฉากนี้
                                        </button>
                                        <button onClick={() => updateChunk(selectedChunkIndex, { subtitles: [] })}
                                            className="text-[9px] px-2 py-0.5 rounded bg-red-500/20 text-red-300 hover:bg-red-500/40 border border-red-500/30 transition-colors"
                                            title="ลบ subtitle เฉพาะฉากนี้">
                                            ✕ ลบฉากนี้
                                        </button>
                                    </div>
                                </div>
                                <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
                                    {parsedChunks[selectedChunkIndex].subtitles!.map((sub, sIdx) => (
                                        <div key={sIdx} className="shrink-0 bg-white/5 border border-white/10 rounded px-2 py-1">
                                            <p className="text-[9px] text-white/80 whitespace-nowrap">{sub.text}</p>
                                            <p className="text-[8px] text-orange-500/80">{sub.start}s~{sub.end}s</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ── Packaging & Short Script (Tabbed) ── */}
                    {pkgPrompt && (
                        <div className="flex flex-col flex-1 bg-violet-900/10 border border-violet-500/20 rounded-xl p-4 min-h-0">
                            {/* Tab Header + Action Buttons */}
                            <div className="flex items-center justify-between gap-4 shrink-0">
                                {/* Tabs */}
                                <div className="flex items-center gap-1 bg-black/30 rounded-lg p-0.5">
                                    <button
                                        onClick={() => setOutputTab("packaging")}
                                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                                            outputTab === "packaging"
                                                ? "bg-violet-600/40 text-violet-200 border border-violet-500/40"
                                                : "text-white/40 hover:text-white/70"
                                        }`}>
                                        📦 Packaging
                                    </button>
                                    <button
                                        onClick={() => setOutputTab("short")}
                                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                                            outputTab === "short"
                                                ? "bg-pink-600/40 text-pink-200 border border-pink-500/40"
                                                : "text-white/40 hover:text-white/70"
                                        }`}>
                                        🎬 Short Script
                                    </button>
                                </div>
                                {/* Action buttons for active tab */}
                                <div className="flex items-center gap-2">
                                    {outputTab === "packaging" ? (
                                        <button onClick={handleGeneratePackaging} disabled={generatingPkg || !scriptText}
                                            className="px-4 py-1.5 bg-violet-600/20 border border-violet-500/30 text-violet-300 rounded-lg hover:bg-violet-600/30 text-xs font-medium disabled:opacity-50 flex items-center gap-1.5">
                                            {generatingPkg ? <><Loader2 size={12} className="animate-spin" /> กำลังคิด...</> : "สร้าง Packaging"}
                                        </button>
                                    ) : (
                                        <>
                                            <button onClick={handleGenerateShortScript} disabled={generatingShort || !scriptText}
                                                className="px-4 py-1.5 bg-pink-600/20 border border-pink-500/30 text-pink-300 rounded-lg hover:bg-pink-600/30 text-xs font-medium disabled:opacity-50 flex items-center gap-1.5">
                                                {generatingShort ? <><Loader2 size={12} className="animate-spin" /> กำลังคิด...</> : "สร้าง"}
                                            </button>
                                            {shortScriptText && (
                                                <>
                                                    <button onClick={handleDownloadShortScript}
                                                        className="px-3 py-1.5 bg-pink-600/20 border border-pink-500/30 text-pink-300 rounded-lg hover:bg-pink-600/30 text-xs font-medium flex items-center gap-1.5">
                                                        <Download size={11} /> ดาวน์โหลด
                                                    </button>
                                                    <button onClick={handleStartShortMode}
                                                        className="px-3 py-1.5 bg-gradient-to-r from-pink-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-[0_0_12px_rgba(236,72,153,0.3)] transition-all">
                                                        🎬 เริ่ม Short Mode → ไป Step 3
                                                    </button>
                                                </>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Tab Content */}
                            <div className="mt-3 pt-3 border-t border-white/5 flex flex-col flex-1 min-h-0">
                                {outputTab === "packaging" ? (
                                    packagingText ? (
                                        <div className="flex-1 bg-black/30 rounded-lg p-4 overflow-y-auto scrollbar-thin scrollbar-thumb-violet-500/30 min-h-0">
                                            <pre className="text-sm text-slate-200 whitespace-pre-wrap font-mono leading-relaxed">{packagingText}</pre>
                                        </div>
                                    ) : (
                                        <div className="flex-1 flex items-center justify-center text-white/30 text-xs border border-dashed border-white/10 rounded-lg">
                                            กด "สร้าง Packaging" เพื่อสร้าง Metadata & ปกคลิป
                                        </div>
                                    )
                                ) : (
                                    shortScriptText ? (
                                        <div className="flex-1 bg-black/30 rounded-lg p-4 overflow-y-auto scrollbar-thin scrollbar-thumb-pink-500/30 min-h-0">
                                            <pre className="text-sm text-slate-200 whitespace-pre-wrap font-mono leading-relaxed">{shortScriptText}</pre>
                                        </div>
                                    ) : (
                                        <div className="flex-1 flex items-center justify-center text-white/30 text-xs border border-dashed border-white/10 rounded-lg">
                                            กด "สร้าง" เพื่อสร้าง Short Script จาก Script หลัก
                                        </div>
                                    )
                                )}
                            </div>
                        </div>
                    )}


                </div>
                {/* ═══════════════════════════════════════════════════════════════════ */}

            </div>

            {/* Back button */}
            <button onClick={() => { setStep(4); router.push("/studio/visuals"); }}
                className="w-full mt-4 py-2 rounded-xl text-xs font-medium text-slate-400 border border-white/10 hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                <ArrowLeft size={12} /> กลับ: สร้างภาพ
            </button>

            <style jsx>{`
                @keyframes breathingGlow {
                    0%, 100% { text-shadow: 0 0 8px rgba(255,255,255,0.5), 0 2px 8px rgba(0,0,0,0.9); }
                    50% { text-shadow: 0 0 20px rgba(255,200,50,0.8), 0 2px 8px rgba(0,0,0,0.9); }
                }
            `}</style>

            <LoadingOverlay show={rendering} title="🚀 กำลังเตรียม Cloud Render..." subtitle="กำลังบีบอัดไฟล์ ZIP และส่งขึ้น Cloud" />
        </div>
    );
}
