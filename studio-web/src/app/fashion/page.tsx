'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useSettingsStore, useFashionStore } from '@/lib/store';
import { buildFashionPrompt, generateFashionImage, callFashionVideo } from '@/lib/api';
import {
    VIDEO_PROMPT_WALK, VIDEO_PROMPT_ZOOM,
    UGC_VIDEO_PROMPT_MIRROR, UGC_VIDEO_PROMPT_ZOOM,
    FASHION_POSES, FASHION_IMAGE_SIZES,
} from '@/lib/fashion-types';
import type {
    FashionImageProvider,
    ProductCategory, BottomPairing, ScenePreset, Mood, Accessory,
    VideoMotionType, FashionVideoProvider, PoseId, ImageSizePreset,
} from '@/lib/fashion-types';

// ── Constants ─────────────────────────────────────────────────────────────────

const PRODUCT_CATEGORIES: ProductCategory[] = [
    'เสื้อตัวเดียว', 'ชุดเซ็ตขาสั้น', 'ชุดเซ็ตขายาว', 'ชุดเซ็ตกระโปรง',
    'กางเกง', 'กระโปรง', 'ชุดเดรส',
];
const BOTTOM_PAIRINGS: BottomPairing[] = [
    'กางเกงยีนขาว', 'กางเกงขาสั้นสีดำ', 'กระโปรงมินิ', 'กางเกงสีครีม', 'Auto (AI เลือก)', 'Custom...',
];
const SCENE_PRESETS: ScenePreset[] = [
    'คาเฟ่ balcony', 'ริมทะเล', 'ในบ้านมินิมอล', 'สตูดิโอขาว', 'ตลาดนัดสาย',
    'สวนในโรงแรม', 'ลอบบี้โรงแรม', 'สนามบิน', 'ริมสระว่ายน้ำ', 'ตรอกซอยวินเทจ', 'Custom...',
];
const MOODS: Mood[] = ['สนุก/มีความสุข', 'มั่นใจ', 'สบายๆ ธรรมชาติ', 'Professional', 'Auto'];
const ACCESSORIES: Accessory[] = ['Minimal Jewelry', 'Smartwatch', 'Bag', 'Auto match'];
const PROVIDERS: { value: FashionImageProvider; label: string }[] = [
    { value: 'kie', label: 'Kie.ai' },
    { value: 'google', label: 'Google (Gemini)' },
    { value: 'wavespeed', label: 'WaveSpeed' },
];
const VIDEO_EXPECTED_SECONDS = 120; // estimate for progress bar

// ── Types ─────────────────────────────────────────────────────────────────────

interface ImageJobState {
    status: 'idle' | 'generating' | 'done' | 'failed';
    resultUrl: string | null;
    error: string | null;
}

interface VideoJobState {
    status: 'idle' | 'generating' | 'done' | 'failed';
    resultUrl: string | null;
    error: string | null;
    progress: number;       // 0-100
    elapsedSeconds: number;
}

interface SlotState {
    id: number;
    // Images
    productImageDataUrl: string | null;
    modelImageDataUrl: string | null;
    // Results
    selectedImageUrl: string | null;
    imageJob: ImageJobState;
    videoJob: VideoJobState;
    // Video settings
    videoMotion: VideoMotionType;
    videoProvider: FashionVideoProvider;
    videoPromptOverride: string;
    showCustomPrompt: boolean;
}

function makeSlot(id: number): SlotState {
    return {
        id,
        productImageDataUrl: null,
        modelImageDataUrl: null,
        selectedImageUrl: null,
        imageJob: { status: 'idle', resultUrl: null, error: null },
        videoJob: { status: 'idle', resultUrl: null, error: null, progress: 0, elapsedSeconds: 0 },
        videoMotion: 'walk',
        videoProvider: 'kie',
        videoPromptOverride: '',
        showCustomPrompt: false,
    };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function parseDataUrl(dataUrl: string): { base64: string; mimeType: string } {
    const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (!match) throw new Error('Invalid image data URL format');
    return { mimeType: match[1], base64: match[2] };
}
function maskKey(key: string): string {
    if (!key || key.length < 8) return key ? '••••••••' : '— ไม่ได้ตั้งค่า —';
    return '••••••' + key.slice(-4);
}
function fmtTime(secs: number): string {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = Math.floor(secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

// ── FashionSlot Component ─────────────────────────────────────────────────────

interface SlotProps {
    slot: SlotState;
    onUpdate: (id: number, partial: Partial<SlotState>) => void;
    // Shared form settings
    productCategory: ProductCategory | '';
    bottomPairing: BottomPairing | '';
    customBottom: string;
    scene: ScenePreset | '';
    customScene: string;
    mood: Mood | '';
    accessories: Accessory[];
    extraDetails: string;
    pose: PoseId;
    imageSize: ImageSizePreset;
    isUGC: boolean;
    fashionImageProvider: FashionImageProvider;
    // API keys
    imageApiKey: string;
    kieApiKey: string;
    wavespeedApiKey: string;
}

function FashionSlot({ slot, onUpdate, productCategory, bottomPairing, customBottom, scene, customScene, mood, accessories, extraDetails, pose, imageSize, isUGC, fashionImageProvider, imageApiKey, kieApiKey, wavespeedApiKey }: SlotProps) {
    const productInputRef = useRef<HTMLInputElement>(null);
    const modelInputRef = useRef<HTMLInputElement>(null);
    const directPhotoRef = useRef<HTMLInputElement>(null);
    const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
    const videoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    // Collapse upload zone when image is ready
    const [showUploadZone, setShowUploadZone] = useState(true);
    const [viewMode, setViewMode] = useState<'image' | 'video'>('image');

    // Auto-collapse when image arrives, auto-expand when cleared
    useEffect(() => {
        if (slot.selectedImageUrl) setShowUploadZone(false);
        else setShowUploadZone(true);
    }, [!!slot.selectedImageUrl]);

    // Auto-switch to video view when video is done
    useEffect(() => {
        if (slot.videoJob.status === 'done' && slot.videoJob.resultUrl) setViewMode('video');
    }, [slot.videoJob.status, slot.videoJob.resultUrl]);

    const upd = (partial: Partial<SlotState>) => onUpdate(slot.id, partial);

    // File upload handler
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'productImageDataUrl' | 'modelImageDataUrl') => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            if (ev.target?.result) upd({ [field]: ev.target.result as string });
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const handleDirectPhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            if (ev.target?.result) {
                const url = ev.target.result as string;
                upd({ selectedImageUrl: url, imageJob: { status: 'done', resultUrl: url, error: null }, videoJob: { status: 'idle', resultUrl: null, error: null, progress: 0, elapsedSeconds: 0 } });
            }
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    // Video progress timer
    const startVideoTimer = useCallback(() => {
        if (videoTimerRef.current) clearInterval(videoTimerRef.current);
        let elapsed = 0;
        videoTimerRef.current = setInterval(() => {
            elapsed += 1;
            const pct = Math.min(95, Math.round((elapsed / VIDEO_EXPECTED_SECONDS) * 100));
            upd({ videoJob: { ...slot.videoJob, status: 'generating', progress: pct, elapsedSeconds: elapsed } });
        }, 1000);
    }, [slot.id]);

    const stopVideoTimer = useCallback(() => {
        if (videoTimerRef.current) { clearInterval(videoTimerRef.current); videoTimerRef.current = null; }
    }, []);

    useEffect(() => {
        return () => { if (videoTimerRef.current) clearInterval(videoTimerRef.current); };
    }, []);

    // Generate Image
    const handleGenerate = async () => {
        if (!slot.productImageDataUrl || !slot.modelImageDataUrl) return alert(`Slot ${slot.id}: กรุณาอัปโหลดรูปสินค้า (Ref1) และรูปนางแบบ (Ref2)`);
        if (!productCategory) return alert('กรุณาเลือกประเภทสินค้าในด้านซ้ายก่อน');
        if (!imageApiKey) return alert(`กรุณาตั้งค่า API Key สำหรับ ${fashionImageProvider}`);

        upd({ imageJob: { status: 'generating', resultUrl: null, error: null } });
        try {
            const finalScene = scene === 'Custom...' ? customScene : scene;
            const selectedPose = FASHION_POSES.find(p => p.id === pose);
            const prompt = buildFashionPrompt({ productCategory, bottomPairing: bottomPairing || undefined, customBottom, scene: finalScene || undefined, mood: mood || undefined, accessories, extraDetails, posePromptEn: selectedPose?.promptEn || '', isUGC });
            const refImages = [parseDataUrl(slot.productImageDataUrl), parseDataUrl(slot.modelImageDataUrl)];
            const resultUrl = await generateFashionImage({ prompt, aspect: '9:16', refImages, provider: fashionImageProvider, apiKey: imageApiKey, imageSize });
            upd({ imageJob: { status: 'done', resultUrl, error: null }, selectedImageUrl: resultUrl });
        } catch (e: unknown) {
            upd({ imageJob: { status: 'failed', resultUrl: null, error: (e as Error).message } });
        }
    };

    // Generate Video
    const handleGenerateVideo = async () => {
        if (!slot.selectedImageUrl) return;
        const apiKey = slot.videoProvider === 'kie' ? kieApiKey : wavespeedApiKey;
        if (!apiKey) return alert(`Slot ${slot.id}: กรุณาตั้งค่า ${slot.videoProvider === 'kie' ? 'Kie.ai' : 'WaveSpeed'} API Key`);

        upd({ videoJob: { status: 'generating', resultUrl: null, error: null, progress: 0, elapsedSeconds: 0 } });
        startVideoTimer();

        let videoPrompt = slot.videoPromptOverride.trim();
        if (!videoPrompt) {
            if (isUGC) videoPrompt = slot.videoMotion === 'ugc_mirror' ? UGC_VIDEO_PROMPT_MIRROR : UGC_VIDEO_PROMPT_ZOOM;
            else videoPrompt = slot.videoMotion === 'walk' ? VIDEO_PROMPT_WALK : VIDEO_PROMPT_ZOOM;
        }

        try {
            const videoUrl = await callFashionVideo({ imageUrl: slot.selectedImageUrl, videoPrompt, provider: slot.videoProvider, apiKey, duration: 6 });
            stopVideoTimer();
            upd({ videoJob: { status: 'done', resultUrl: videoUrl, error: null, progress: 100, elapsedSeconds: slot.videoJob.elapsedSeconds } });
        } catch (e: unknown) {
            stopVideoTimer();
            upd({ videoJob: { status: 'failed', resultUrl: null, error: (e as Error).message, progress: 0, elapsedSeconds: 0 } });
        }
    };

    const handleDownloadImage = () => {
        if (!slot.selectedImageUrl) return;
        const a = document.createElement('a'); a.href = slot.selectedImageUrl; a.download = `fashion-slot${slot.id}-${Date.now()}.jpg`; a.click();
    };
    const handleDownloadVideo = async () => {
        const url = slot.videoJob.resultUrl;
        if (!url) return;
        try {
            const res = await fetch(url);
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = blobUrl; a.download = `fashion-video-slot${slot.id}-${Date.now()}.mp4`; a.click();
            setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
        } catch {
            const a = document.createElement('a'); a.href = url; a.download = `fashion-video-slot${slot.id}-${Date.now()}.mp4`; a.target = '_blank'; a.click();
        }
    };

    const isImageGenerating = slot.imageJob.status === 'generating';
    const isVideoGenerating = slot.videoJob.status === 'generating';

    return (
        <div className="flex flex-col bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden min-w-0">
            {/* Slot Header */}
            <div className="px-3 py-2 bg-black/30 border-b border-white/8 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-pink-600/30 border border-pink-500/40 text-pink-200 text-xs font-bold flex items-center justify-center flex-shrink-0">{slot.id}</span>
                <span className="text-xs text-white/50 font-medium">Slot {slot.id}</span>

                {/* Status badge */}
                <div className="flex-1 flex justify-center">
                    {isImageGenerating && <span className="text-[10px] text-pink-300 animate-pulse">⏳ กำลังสร้างภาพ...</span>}
                    {isVideoGenerating && <span className="text-[10px] text-violet-300 animate-pulse">🎬 {slot.videoJob.progress}%</span>}
                    {slot.imageJob.status === 'done' && !isVideoGenerating && slot.videoJob.status !== 'done' && <span className="text-[10px] text-emerald-400">✓ ภาพพร้อม</span>}
                    {slot.videoJob.status === 'done' && <span className="text-[10px] text-violet-300">✓ วิดีโอพร้อม</span>}
                </div>

                {/* Collapse toggle button — show only if has refs uploaded */}
                {(slot.productImageDataUrl || slot.modelImageDataUrl || slot.selectedImageUrl) && (
                    <button
                        onClick={() => setShowUploadZone(v => !v)}
                        title={showUploadZone ? 'ซ่อนรูปต้นฉบับ' : 'แสดงรูปต้นฉบับ'}
                        className="ml-auto flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/12 border border-white/10 hover:border-pink-400/30 text-white/35 hover:text-pink-300 text-[10px] transition-all"
                    >
                        <span>{slot.productImageDataUrl ? '👗' : '○'}{slot.modelImageDataUrl ? '🧑' : '○'}</span>
                        <span>{showUploadZone ? '▲' : '▼'}</span>
                    </button>
                )}
            </div>

            <div className="flex flex-col gap-3 p-3 flex-1">

                {/* ── Upload Zone (Collapsible) ── */}
                {showUploadZone && (
                    <div className="flex flex-col gap-2.5">
                        <div className="grid grid-cols-2 gap-2">
                            {/* Ref 1 — Product */}
                            <div className="flex flex-col gap-1">
                                <label className="text-[9px] text-white/35 uppercase tracking-wider">สินค้า (Ref1)</label>
                                <div
                                    onClick={() => productInputRef.current?.click()}
                                    className={`border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all aspect-[3/2] ${slot.productImageDataUrl ? 'border-pink-500/50 bg-pink-900/10' : 'border-white/15 bg-white/4 hover:border-pink-400/40'}`}
                                >
                                    {slot.productImageDataUrl ? (
                                        <div className="relative w-full h-full flex items-center justify-center">
                                            <img src={slot.productImageDataUrl} alt="Product" className="max-h-full max-w-full object-contain rounded-lg p-1" />
                                            <button onClick={e => { e.stopPropagation(); upd({ productImageDataUrl: null }); }} className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center shadow border border-[#1a1a24]">×</button>
                                        </div>
                                    ) : (
                                        <div className="text-center p-2"><div className="text-xl">👗</div><p className="text-[9px] text-white/30 mt-0.5">อัปโหลด</p></div>
                                    )}
                                </div>
                                <input type="file" accept="image/*" className="hidden" ref={productInputRef} onChange={e => handleFileChange(e, 'productImageDataUrl')} />
                            </div>

                            {/* Ref 2 — Model */}
                            <div className="flex flex-col gap-1">
                                <label className="text-[9px] text-white/35 uppercase tracking-wider">นางแบบ (Ref2)</label>
                                <div
                                    onClick={() => modelInputRef.current?.click()}
                                    className={`border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all aspect-[3/2] ${slot.modelImageDataUrl ? 'border-pink-500/50 bg-pink-900/10' : 'border-white/15 bg-white/4 hover:border-pink-400/40'}`}
                                >
                                    {slot.modelImageDataUrl ? (
                                        <div className="relative w-full h-full flex items-center justify-center">
                                            <img src={slot.modelImageDataUrl} alt="Model" className="max-h-full max-w-full object-contain rounded-lg p-1" />
                                            <button onClick={e => { e.stopPropagation(); upd({ modelImageDataUrl: null }); }} className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center shadow border border-[#1a1a24]">×</button>
                                        </div>
                                    ) : (
                                        <div className="text-center p-2"><div className="text-xl">🧑</div><p className="text-[9px] text-white/30 mt-0.5">อัปโหลด</p></div>
                                    )}
                                </div>
                                <input type="file" accept="image/*" className="hidden" ref={modelInputRef} onChange={e => handleFileChange(e, 'modelImageDataUrl')} />
                            </div>
                        </div>

                        {/* Direct upload to video */}
                        <button onClick={() => directPhotoRef.current?.click()} className="w-full py-1.5 rounded-xl bg-white/4 hover:bg-violet-600/15 border border-white/8 hover:border-violet-400/30 text-white/35 hover:text-violet-300 text-[10px] transition-all"
                        >📁 อัปโหลดภาพสำเร็จ → สร้าง Video โดยตรง</button>
                        <input type="file" accept="image/*" className="hidden" ref={directPhotoRef} onChange={handleDirectPhotoFile} />

                        {/* ── Generate Image Button (inside collapse) ── */}
                        <button
                            onClick={handleGenerate}
                            disabled={isImageGenerating || !productCategory || !slot.productImageDataUrl || !slot.modelImageDataUrl}
                            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-500 hover:to-rose-400 disabled:opacity-35 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all shadow-lg shadow-pink-900/20"
                        >
                            {isImageGenerating
                                ? <><span className="inline-block animate-spin mr-1.5">⏳</span>กำลังสร้างภาพ...</>
                                : '✨ สร้างภาพแฟชั่น'}
                        </button>
                     </div>
                )}

                {/* Image Failed */}
                {slot.imageJob.status === 'failed' && (
                    <div className="p-2.5 rounded-xl bg-red-900/20 border border-red-500/25 text-[11px]">
                        <p className="text-red-300 font-semibold mb-0.5">⚠️ เกิดข้อผิดพลาด</p>
                        <p className="text-red-400/70 leading-relaxed">{slot.imageJob.error}</p>
                        <button onClick={() => upd({ imageJob: { status: 'idle', resultUrl: null, error: null } })} className="mt-1.5 px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg">🔄 ลองใหม่</button>
                    </div>
                )}

                {/* ── Image / Video Result ── */}
                {slot.selectedImageUrl && (
                    <div className="flex flex-col gap-2">
                        {/* Preview area — switches between image and video */}
                        <div className="relative rounded-xl overflow-hidden group">
                            {viewMode === 'video' && slot.videoJob.status === 'done' && slot.videoJob.resultUrl ? (
                                <video src={slot.videoJob.resultUrl} controls loop playsInline className="w-full rounded-xl" />
                            ) : (
                                <img
                                    src={slot.selectedImageUrl}
                                    alt={`Slot ${slot.id} result`}
                                    className="w-full object-contain rounded-xl cursor-zoom-in"
                                    onClick={() => setLightboxUrl(slot.selectedImageUrl)}
                                />
                            )}
                            <button
                                onClick={() => { upd({ selectedImageUrl: null, imageJob: { status: 'idle', resultUrl: null, error: null }, videoJob: { status: 'idle', resultUrl: null, error: null, progress: 0, elapsedSeconds: 0 } }); setViewMode('image'); }}
                                className="absolute top-2 right-2 w-7 h-7 bg-black/60 hover:bg-red-500 text-white rounded-full text-sm font-bold flex items-center justify-center border border-white/20 hover:border-red-400 transition-all z-10 opacity-0 group-hover:opacity-100"
                                title="ล้างรูปนี้"
                            >✕</button>
                        </div>

                        {/* Image/Video toggle + download */}
                        <div className="flex gap-1.5">
                            <button onClick={() => setViewMode('image')}
                                className={`flex-1 py-1.5 rounded-xl text-[10px] font-medium border transition-all ${viewMode === 'image' ? 'bg-pink-600/40 border-pink-500/60 text-pink-200' : 'bg-white/4 border-white/10 text-white/35 hover:border-pink-400/30'}`}
                            >🖼️ Image</button>
                            <button onClick={() => { if (slot.videoJob.status === 'done' && slot.videoJob.resultUrl) setViewMode('video'); }}
                                disabled={!slot.videoJob.resultUrl}
                                className={`flex-1 py-1.5 rounded-xl text-[10px] font-medium border transition-all ${viewMode === 'video' && slot.videoJob.resultUrl ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/4 border-white/10 text-white/35 hover:border-violet-400/30'} disabled:opacity-25 disabled:cursor-not-allowed`}
                            >🎬 Video</button>
                        </div>
                        {viewMode === 'video' && slot.videoJob.resultUrl ? (
                            <div className="flex gap-1.5">
                                <button onClick={() => { upd({ videoJob: { status: 'idle', resultUrl: null, error: null, progress: 0, elapsedSeconds: 0 } }); setViewMode('image'); }} className="flex-1 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 text-white/55 text-[10px] border border-white/10">🔄 สร้างวิดีโอใหม่</button>
                                <button onClick={handleDownloadVideo} className="flex-1 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-[10px] font-medium">💾 ดาวน์โหลดวิดีโอ</button>
                            </div>
                        ) : (
                            <button onClick={handleDownloadImage} className="w-full py-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-500 hover:to-rose-400 text-white text-xs font-medium transition-all">💾 ดาวน์โหลดภาพ</button>
                        )}

                        {/* ── Phase 4: Image → Video ── */}
                        <div className="border border-white/10 rounded-xl overflow-hidden bg-white/2">
                            <div className="px-3 py-2 bg-gradient-to-r from-violet-900/40 to-purple-900/30 border-b border-white/8">
                                <p className="text-[11px] font-semibold text-violet-300">🎬 Phase 4 — Image to Video (Grok 720p)</p>
                                <p className="text-[9px] text-white/25 mt-0.5">{slot.videoProvider === 'kie' ? 'grok-imagine/i2v · Kie.ai · 720p · 6s' : 'xai/grok-imagine-i2v · WaveSpeed · 720p · 6s'}</p>
                            </div>

                            <div className="p-3 flex flex-col gap-2.5">
                                {/* Video Provider */}
                                <div className="flex gap-1.5">
                                    {(['kie', 'wavespeed'] as FashionVideoProvider[]).map(p => (
                                        <button key={p} onClick={() => upd({ videoProvider: p })}
                                            className={`flex-1 px-2 py-1.5 rounded-lg text-[10px] font-medium border transition-all ${slot.videoProvider === p ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/4 border-white/10 text-white/35 hover:border-violet-400/30'}`}>
                                            {p === 'kie' ? 'Kie.ai' : 'WaveSpeed'}
                                        </button>
                                    ))}
                                </div>

                                {/* Motion */}
                                <div className="flex gap-1.5 flex-wrap">
                                    {isUGC ? (<>
                                        <button onClick={() => upd({ videoMotion: 'ugc_mirror', showCustomPrompt: false })} className={`px-2 py-1.5 rounded-lg text-[10px] border transition-all ${slot.videoMotion === 'ugc_mirror' && !slot.showCustomPrompt ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/4 border-white/10 text-white/35'}`}>🪞 Mirror</button>
                                        <button onClick={() => upd({ videoMotion: 'ugc_zoom', showCustomPrompt: false })} className={`px-2 py-1.5 rounded-lg text-[10px] border transition-all ${slot.videoMotion === 'ugc_zoom' && !slot.showCustomPrompt ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/4 border-white/10 text-white/35'}`}>🔍 Zoom</button>
                                    </>) : (<>
                                        <button onClick={() => upd({ videoMotion: 'walk', showCustomPrompt: false })} className={`px-2 py-1.5 rounded-lg text-[10px] border transition-all ${slot.videoMotion === 'walk' && !slot.showCustomPrompt ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/4 border-white/10 text-white/35'}`}>🚶 Walk</button>
                                        <button onClick={() => upd({ videoMotion: 'zoom', showCustomPrompt: false })} className={`px-2 py-1.5 rounded-lg text-[10px] border transition-all ${slot.videoMotion === 'zoom' && !slot.showCustomPrompt ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/4 border-white/10 text-white/35'}`}>🔍 Zoom</button>
                                    </>)}
                                    <button onClick={() => upd({ showCustomPrompt: !slot.showCustomPrompt })} className={`px-2 py-1.5 rounded-lg text-[10px] border transition-all ${slot.showCustomPrompt ? 'bg-amber-500/30 border-amber-500/50 text-amber-200' : 'bg-white/4 border-white/10 text-white/35'}`}>✏️ Custom</button>
                                </div>

                                {slot.showCustomPrompt && (
                                    <textarea
                                        value={slot.videoPromptOverride}
                                        onChange={e => upd({ videoPromptOverride: e.target.value })}
                                        placeholder="พิมพ์ Video Prompt ที่ต้องการ..."
                                        rows={3}
                                        className="bg-black/40 border border-amber-500/25 rounded-xl px-2.5 py-2 text-[10px] text-white placeholder-white/20 resize-none focus:outline-none focus:border-amber-400/50 transition-colors"
                                    />
                                )}

                                {/* Video Generating — Progress Bar */}
                                {isVideoGenerating && (
                                    <div className="flex flex-col gap-1.5">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] text-violet-300 animate-pulse">🎬 กำลังสร้างวิดีโอ... ({fmtTime(slot.videoJob.elapsedSeconds)})</span>
                                            <span className="text-[10px] text-violet-300 font-bold">{slot.videoJob.progress}%</span>
                                        </div>
                                        <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                                            <div
                                                className="h-full bg-gradient-to-r from-violet-600 to-purple-400 rounded-full transition-all duration-1000"
                                                style={{ width: `${slot.videoJob.progress}%` }}
                                            />
                                        </div>
                                        <p className="text-[9px] text-white/25">Grok Video ใช้เวลาประมาณ 1-2 นาที</p>
                                    </div>
                                )}

                                {/* Generate Video Button */}
                                {slot.videoJob.status !== 'done' && slot.videoJob.resultUrl === null && (
                                    <button
                                        onClick={handleGenerateVideo}
                                        disabled={isVideoGenerating}
                                        className="w-full py-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition-all"
                                    >
                                        {isVideoGenerating ? '⏳ กำลังสร้างวิดีโอ...' : '✨ สร้างวิดีโอ'}
                                    </button>
                                )}

                                {/* Video Failed */}
                                {slot.videoJob.status === 'failed' && (
                                    <div className="p-2 rounded-xl bg-red-900/20 border border-red-500/25 text-[10px]">
                                        <p className="text-red-300 font-semibold mb-0.5">⚠️ เกิดข้อผิดพลาด</p>
                                        <p className="text-red-400/70">{slot.videoJob.error}</p>
                                        <button onClick={() => upd({ videoJob: { status: 'idle', resultUrl: null, error: null, progress: 0, elapsedSeconds: 0 } })} className="mt-1 px-2 py-0.5 bg-white/10 hover:bg-white/20 text-white rounded-md">🔄 ลองใหม่</button>
                                    </div>
                                )}

                                {/* Video Done — indicator only (player moved to main preview) */}
                                {slot.videoJob.status === 'done' && slot.videoJob.resultUrl && (
                                    <p className="text-[10px] text-emerald-400 text-center py-1">✅ วิดีโอพร้อมแล้ว — ดูได้ที่ปุ่ม 🎬 Video ด้านบน</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Lightbox */}
            {lightboxUrl && (
                <div className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setLightboxUrl(null)}>
                    <button onClick={() => setLightboxUrl(null)} className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-red-500 text-white rounded-full text-lg font-bold flex items-center justify-center border border-white/20 transition-all z-10">✕</button>
                    <img src={lightboxUrl} alt="Enlarged" className="max-w-[90vw] max-h-[90vh] object-contain rounded-2xl shadow-2xl" onClick={e => e.stopPropagation()} />
                </div>
            )}
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function FashionPage() {
    const {
        fashionImageProvider, setFashionImageProvider,
        fashionPersonas, activeFashionPersona, setActiveFashionPersona,
        addFashionPersona, deleteFashionPersona,
    } = useFashionStore();
    const settings = useSettingsStore();

    // 4 independent slots
    const [slots, setSlots] = useState<SlotState[]>([makeSlot(1), makeSlot(2), makeSlot(3), makeSlot(4)]);

    const updateSlot = useCallback((id: number, partial: Partial<SlotState>) => {
        setSlots(prev => prev.map(s => s.id === id ? { ...s, ...partial } : s));
    }, []);

    // ── Provider / Key panel ──────────────────────────────────────────────────
    const [providerTab, setProviderTab] = useState<'image' | 'video'>('image');
    const [editingKey, setEditingKey] = useState(false);
    const [keyDraft, setKeyDraft] = useState('');

    const currentApiKey = () => {
        if (fashionImageProvider === 'google') return settings.geminiApiKey;
        if (fashionImageProvider === 'kie') return settings.kieApiKey;
        return settings.wavespeedApiKey;
    };
    const saveApiKey = () => {
        if (fashionImageProvider === 'google') settings.setSettings({ geminiApiKey: keyDraft });
        else if (fashionImageProvider === 'kie') settings.setSettings({ kieApiKey: keyDraft });
        else settings.setSettings({ wavespeedApiKey: keyDraft });
        setEditingKey(false); setKeyDraft('');
    };

    // ── Shared Form ───────────────────────────────────────────────────────────
    const [productCategory, setProductCategory] = useState<ProductCategory | ''>('');
    const [bottomPairing, setBottomPairing] = useState<BottomPairing | ''>('');
    const [customBottom, setCustomBottom] = useState('');
    const [scene, setScene] = useState<ScenePreset | ''>('');
    const [customScene, setCustomScene] = useState('');
    const [mood, setMood] = useState<Mood | ''>('');
    const [accessories, setAccessories] = useState<Accessory[]>([]);
    const [extraDetails, setExtraDetails] = useState('');
    const [pose, setPose] = useState<PoseId>('random');
    const [imageSize, setImageSize] = useState<ImageSizePreset>('hd');

    const [newPersonaName, setNewPersonaName] = useState('');
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const toggleAccessory = (acc: Accessory) => setAccessories(prev => prev.includes(acc) ? prev.filter(a => a !== acc) : [...prev, acc]);
    const isUGC = activeFashionPersona.toLowerCase().includes('ugc');

    const copyToClipboard = (text: string, key: string) => {
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const handleCopyImagePrompt = () => {
        if (!productCategory) return alert('กรุณาเลือกประเภทสินค้า');
        const finalScene = scene === 'Custom...' ? customScene : scene;
        const selectedPose = FASHION_POSES.find(p => p.id === pose);
        const prompt = buildFashionPrompt({ productCategory, bottomPairing: bottomPairing || undefined, customBottom, scene: finalScene || undefined, mood: mood || undefined, accessories, extraDetails, posePromptEn: selectedPose?.promptEn || '', isUGC });
        copyToClipboard(prompt, 'image');
    };

    const imageApiKey = currentApiKey();

    return (
        <div className="min-h-screen flex flex-col bg-[#0d0d14]">

            {/* ── Top Bar ── */}
            <div className="border-b border-white/10 px-5 py-3 flex flex-wrap gap-3 items-center bg-black/30 backdrop-blur-sm">
                {/* Persona */}
                <div className="flex flex-col gap-0.5">
                    <label className="text-[10px] text-white/40 uppercase tracking-widest">Fashion Persona</label>
                    <div className="flex items-center gap-1.5">
                        <select value={activeFashionPersona} onChange={e => setActiveFashionPersona(e.target.value)}
                            className="text-sm bg-white/8 border border-white/15 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-pink-400 min-w-[150px]">
                            {fashionPersonas.length === 0 && <option value="" className="bg-gray-900">— ยังไม่มี Persona —</option>}
                            {fashionPersonas.map(name => <option key={name} value={name} className="bg-gray-900">{name}</option>)}
                        </select>
                        {activeFashionPersona && !['MASTER_ROLE', 'UGC Style'].includes(activeFashionPersona) && (
                            <button onClick={() => deleteFashionPersona(activeFashionPersona)} className="p-1.5 bg-red-500/20 hover:bg-red-500/35 text-red-300 rounded-lg text-xs" title="ลบ Persona">🗑️</button>
                        )}
                        {newPersonaName ? (
                            <>
                                <input type="text" value={newPersonaName} onChange={e => setNewPersonaName(e.target.value)} placeholder="ชื่อ Persona..." className="w-28 bg-white/8 border border-pink-400/40 rounded-lg px-2 py-1 text-xs text-white placeholder-white/25 focus:outline-none" autoFocus />
                                <button onClick={() => { if (newPersonaName.trim()) { addFashionPersona(newPersonaName.trim()); setNewPersonaName(''); } }} className="px-2 py-1 bg-pink-600 hover:bg-pink-500 text-white rounded-lg text-xs">✓</button>
                                <button onClick={() => setNewPersonaName('')} className="px-2 py-1 bg-white/8 text-white/50 rounded-lg text-xs">✕</button>
                            </>
                        ) : (
                            <button onClick={() => setNewPersonaName(' ')} className="px-2.5 py-1.5 bg-white/8 hover:bg-pink-600/30 border border-white/12 hover:border-pink-400/50 text-white/60 hover:text-pink-200 rounded-lg text-xs transition-all" title="เพิ่ม Persona">＋</button>
                        )}
                    </div>
                </div>

                {/* Slot status indicators */}
                <div className="ml-auto flex gap-2 items-center">
                    {slots.map(s => (
                        <div key={s.id} className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] border ${s.videoJob.status === 'done' ? 'bg-violet-900/25 border-violet-500/30 text-violet-300' : s.imageJob.status === 'done' ? 'bg-emerald-900/20 border-emerald-500/25 text-emerald-400' : s.imageJob.status === 'generating' ? 'bg-pink-900/20 border-pink-500/30 text-pink-300' : s.videoJob.status === 'generating' ? 'bg-violet-900/25 border-violet-500/30 text-violet-300' : 'bg-white/3 border-white/8 text-white/25'}`}>
                            <span>{s.videoJob.status === 'generating' ? `🎬 ${s.videoJob.progress}%` : s.imageJob.status === 'generating' ? '⏳' : s.videoJob.status === 'done' ? '✓vid' : s.imageJob.status === 'done' ? '✓img' : '○'}{s.id}</span>
                        </div>
                    ))}

                    {/* Clear All button */}
                    <button
                        onClick={() => setSlots([makeSlot(1), makeSlot(2), makeSlot(3), makeSlot(4)])}
                        className="ml-1 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 hover:border-red-400/50 text-red-400/70 hover:text-red-300 text-[10px] font-medium transition-all"
                        title="เคลียร์ทุก Slot"
                    >
                        🗑️ Clear
                    </button>
                </div>
            </div>

            {/* ── Main Layout: Left Form + Right 4 Slots ── */}
            <div className="flex-1 flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-white/8 overflow-hidden">

                {/* ═══ LEFT PANEL — Shared Form ═══ */}
                <div className="lg:w-[360px] xl:w-[400px] flex flex-col gap-0 overflow-y-auto flex-shrink-0">

                    {/* Provider Panel */}
                    <div className="p-4 border-b border-white/8">
                        <div className="flex gap-1 p-1 bg-white/5 rounded-xl mb-4">
                            <button onClick={() => setProviderTab('image')} className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${providerTab === 'image' ? 'bg-pink-600/40 text-pink-200 border border-pink-500/30' : 'text-white/40 hover:text-white/70'}`}>🖼️ Image API</button>
                            <button onClick={() => setProviderTab('video')} className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${providerTab === 'video' ? 'bg-violet-600/40 text-violet-200 border border-violet-500/30' : 'text-white/40 hover:text-white/70'}`}>🎬 Video API</button>
                        </div>

                        {providerTab === 'image' && (
                            <>
                                <div className="flex gap-2 flex-wrap mb-3">
                                    {PROVIDERS.map(p => (
                                        <button key={p.value} onClick={() => { setFashionImageProvider(p.value); setEditingKey(false); }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${fashionImageProvider === p.value ? 'bg-pink-600/30 border-pink-500/60 text-pink-200' : 'bg-white/5 border-white/12 text-white/50 hover:border-pink-400/40 hover:text-white/80'}`}>
                                            {p.label}
                                        </button>
                                    ))}
                                </div>
                                {editingKey ? (
                                    <div className="flex gap-2 items-center">
                                        <input type="text" value={keyDraft} onChange={e => setKeyDraft(e.target.value)} placeholder="วาง API Key ใหม่..." autoFocus className="flex-1 bg-white/8 border border-pink-500/40 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/25 focus:outline-none focus:border-pink-400" />
                                        <button onClick={saveApiKey} className="px-3 py-1.5 bg-pink-600 hover:bg-pink-500 text-white rounded-lg text-xs font-medium">Save</button>
                                        <button onClick={() => setEditingKey(false)} className="px-3 py-1.5 bg-white/8 text-white/50 rounded-lg text-xs">ยกเลิก</button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-mono text-white/40 flex-1">{maskKey(currentApiKey())}</span>
                                        <button onClick={() => { setEditingKey(true); setKeyDraft(''); }} className="px-3 py-1 bg-white/8 hover:bg-white/15 text-white/50 hover:text-white rounded-lg text-xs border border-white/10 transition-colors">แก้ไข Key</button>
                                    </div>
                                )}
                            </>
                        )}

                        {providerTab === 'video' && (
                            <>
                                <p className="text-[10px] text-violet-400/70 uppercase tracking-widest mb-2">Grok 720p Image-to-Video</p>
                                <p className="text-xs text-white/35 mb-3">Video Provider ตั้งค่าต่อ Slot ได้ในแต่ละ Slot ของ API Keys ด้านล่าง</p>
                                <div className="flex flex-col gap-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] text-white/35 uppercase tracking-wider">Kie.ai Key:</span>
                                        <span className="text-xs font-mono text-white/40">{maskKey(settings.kieApiKey)}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] text-white/35 uppercase tracking-wider">WaveSpeed Key:</span>
                                        <span className="text-xs font-mono text-white/40">{maskKey(settings.wavespeedApiKey)}</span>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Shared Form */}
                    <div className="p-4 flex flex-col gap-4">
                        <p className="text-[10px] text-pink-400/80 uppercase tracking-widest font-semibold">📋 ตั้งค่าภาพ (ใช้ร่วมกันทุก Slot)</p>

                        {/* Product Category */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">ประเภทสินค้า <span className="text-pink-400">*</span></label>
                            <div className="flex flex-wrap gap-1.5">
                                {PRODUCT_CATEGORIES.map(cat => (
                                    <button key={cat} onClick={() => { setProductCategory(cat); if (cat !== 'เสื้อตัวเดียว') setBottomPairing(''); }}
                                        className={`px-3 py-1.5 rounded-full text-xs border transition-all ${productCategory === cat ? 'bg-pink-600/40 border-pink-500/70 text-pink-100 font-semibold' : 'bg-white/5 border-white/12 text-white/50 hover:border-pink-400/40 hover:text-white/80'}`}>
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Bottom Pairing */}
                        {productCategory === 'เสื้อตัวเดียว' && (
                            <div className="flex flex-col gap-2">
                                <label className="text-xs text-white/55 font-medium">จับคู่กับ (Bottom)</label>
                                <div className="flex flex-wrap gap-1.5">
                                    {BOTTOM_PAIRINGS.map(bp => (
                                        <button key={bp} onClick={() => setBottomPairing(bp === bottomPairing ? '' : bp)}
                                            className={`px-3 py-1.5 rounded-full text-xs border transition-all ${bottomPairing === bp ? 'bg-violet-600/40 border-violet-500/60 text-violet-100 font-semibold' : 'bg-white/5 border-white/12 text-white/50 hover:border-violet-400/40 hover:text-white/80'}`}>
                                            {bp}
                                        </button>
                                    ))}
                                </div>
                                {bottomPairing === 'Custom...' && (
                                    <input type="text" value={customBottom} onChange={e => setCustomBottom(e.target.value)} placeholder="พิมพ์กางเกง/กระโปรงที่ต้องการ..." className="bg-white/5 border border-violet-500/30 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-violet-400 transition-colors" />
                                )}
                            </div>
                        )}

                        {/* Scene */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">ฉาก (Scene)</label>
                            <div className="flex flex-wrap gap-1.5">
                                {SCENE_PRESETS.map(s => (
                                    <button key={s} onClick={() => setScene(s === scene ? '' : s)}
                                        className={`px-3 py-1.5 rounded-full text-xs border transition-all ${scene === s ? 'bg-sky-600/40 border-sky-500/60 text-sky-100 font-semibold' : 'bg-white/5 border-white/12 text-white/50 hover:border-sky-400/40 hover:text-white/80'}`}>
                                        {s}
                                    </button>
                                ))}
                            </div>
                            {scene === 'Custom...' && (
                                <input type="text" value={customScene} onChange={e => setCustomScene(e.target.value)} placeholder="พิมพ์ฉากที่ต้องการ..." className="bg-white/5 border border-sky-500/30 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-sky-400 transition-colors" />
                            )}
                        </div>

                        {/* Mood */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">อารมณ์ภาพ (Mood)</label>
                            <div className="flex flex-wrap gap-1.5">
                                {MOODS.map(m => (
                                    <button key={m} onClick={() => setMood(m === mood ? '' : m)}
                                        className={`px-3 py-1.5 rounded-full text-xs border transition-all ${mood === m ? 'bg-amber-600/40 border-amber-500/60 text-amber-100 font-semibold' : 'bg-white/5 border-white/12 text-white/50 hover:border-amber-400/40 hover:text-white/80'}`}>
                                        {m}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Accessories */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">Accessories</label>
                            <div className="flex flex-wrap gap-1.5">
                                {ACCESSORIES.map(acc => (
                                    <button key={acc} onClick={() => toggleAccessory(acc)}
                                        className={`px-3 py-1.5 rounded-full text-xs border transition-all ${accessories.includes(acc) ? 'bg-emerald-600/40 border-emerald-500/60 text-emerald-100 font-semibold' : 'bg-white/5 border-white/12 text-white/50 hover:border-emerald-400/40 hover:text-white/80'}`}>
                                        {acc}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Pose */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">💃 ท่าโพส (Pose)</label>
                            <select value={pose} onChange={e => setPose(e.target.value as PoseId)} className="bg-white/5 border border-white/12 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-pink-400 transition-colors">
                                {FASHION_POSES.map(p => <option key={p.id} value={p.id} className="bg-gray-900">{p.label}</option>)}
                            </select>
                        </div>

                        {/* Image Size */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">🖼️ ขนาดภาพ (Resolution)</label>
                            <div className="flex gap-1.5">
                                {FASHION_IMAGE_SIZES.map(s => (
                                    <button key={s.id} onClick={() => setImageSize(s.id)}
                                        className={`flex-1 px-3 py-1.5 rounded-xl text-xs border transition-all ${imageSize === s.id ? 'bg-pink-600/40 border-pink-500/60 text-pink-100 font-semibold' : 'bg-white/5 border-white/12 text-white/50 hover:border-pink-400/40 hover:text-white/80'}`}>
                                        {s.labelTh}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Extra Details */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">รายละเอียดเพิ่มเติม</label>
                            <textarea value={extraDetails} onChange={e => setExtraDetails(e.target.value)} placeholder="เช่น: ให้นางแบบสวมเสื้อฮาวายเป็นตัวคลุม..." rows={3} className="bg-white/5 border border-white/12 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 resize-none focus:outline-none focus:border-pink-400 transition-colors" />
                        </div>

                        {/* Copy Prompt Buttons */}
                        <div className="flex flex-col gap-2">
                            <button
                                onClick={handleCopyImagePrompt}
                                disabled={!productCategory}
                                className="w-full py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 hover:border-pink-400/40 text-white/60 hover:text-pink-200 text-sm font-medium transition-all disabled:opacity-30"
                            >
                                {copiedKey === 'image' ? '✅ Copied!' : '📋 Copy Image Prompt'}
                            </button>
                            <button
                                onClick={() => copyToClipboard(VIDEO_PROMPT_WALK, 'walk')}
                                className="w-full py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 hover:border-violet-400/40 text-white/60 hover:text-violet-200 text-sm font-medium transition-all"
                            >
                                {copiedKey === 'walk' ? '✅ Copied!' : '📋 Copy Walk Prompt'}
                            </button>
                            <button
                                onClick={() => copyToClipboard(VIDEO_PROMPT_ZOOM, 'zoom')}
                                className="w-full py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 hover:border-violet-400/40 text-white/60 hover:text-violet-200 text-sm font-medium transition-all"
                            >
                                {copiedKey === 'zoom' ? '✅ Copied! ' : '📋 Copy Zoom Prompt'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* ═══ RIGHT PANEL — 4 Slots Grid ═══ */}
                <div className="flex-1 overflow-auto">
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 min-h-full">
                        {slots.map(slot => (
                            <FashionSlot
                                key={slot.id}
                                slot={slot}
                                onUpdate={updateSlot}
                                productCategory={productCategory}
                                bottomPairing={bottomPairing}
                                customBottom={customBottom}
                                scene={scene}
                                customScene={customScene}
                                mood={mood}
                                accessories={accessories}
                                extraDetails={extraDetails}
                                pose={pose}
                                imageSize={imageSize}
                                isUGC={isUGC}
                                fashionImageProvider={fashionImageProvider}
                                imageApiKey={imageApiKey}
                                kieApiKey={settings.kieApiKey}
                                wavespeedApiKey={settings.wavespeedApiKey}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
