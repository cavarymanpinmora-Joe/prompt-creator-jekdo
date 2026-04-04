'use client';

import { useState, useRef } from 'react';
import { useSettingsStore, useFashionStore } from '@/lib/store';
import { buildFashionPrompt, generateFashionImage, callFashionVideo } from '@/lib/api';
import {
    VIDEO_PROMPT_WALK, VIDEO_PROMPT_ZOOM,
    UGC_VIDEO_PROMPT_MIRROR, UGC_VIDEO_PROMPT_ZOOM,
    FASHION_POSES,
} from '@/lib/fashion-types';
import type {
    FashionImageProvider, FashionJobState,
    ProductCategory, BottomPairing, ScenePreset, Mood, Accessory,
    VideoMotionType, FashionVideoProvider, FashionVideoJobState, PoseId,
} from '@/lib/fashion-types';

// ── Constants ────────────────────────────────────────────────────────────────

const PRODUCT_CATEGORIES: ProductCategory[] = [
    'เสื้อตัวเดียว',
    'ชุดเซ็ตขาสั้น',
    'ชุดเซ็ตขายาว',
    'กางเกง',
    'กระโปรง',
    'ชุดเดรส',
];

const BOTTOM_PAIRINGS: BottomPairing[] = [
    'กางเกงยีนขาว',
    'กางเกงขาสั้นสีดำ',
    'กระโปรงมินิ',
    'กางเกงสีครีม',
    'Auto (AI เลือก)',
];

const SCENE_PRESETS: ScenePreset[] = [
    'คาเฟ่ balcony',
    'ริมทะเล',
    'ในบ้านมินิมอล',
    'สตูดิโอขาว',
    'ตลาดนัดสาย',
    'Custom...',
];

const MOODS: Mood[] = [
    'สนุก/มีความสุข',
    'มั่นใจ',
    'สบายๆ ธรรมชาติ',
    'Professional',
    'Auto',
];

const ACCESSORIES: Accessory[] = [
    'Minimal Jewelry',
    'Smartwatch',
    'Bag',
    'Auto match',
];

const PROVIDERS: { value: FashionImageProvider; label: string }[] = [
    { value: 'kie', label: 'Kie.ai' },
    { value: 'google', label: 'Google (Gemini)' },
    { value: 'wavespeed', label: 'WaveSpeed' },
];

// ── Helper ────────────────────────────────────────────────────────────────────

function parseDataUrl(dataUrl: string): { base64: string; mimeType: string } {
    const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (!match) throw new Error('Invalid image data URL format');
    return { mimeType: match[1], base64: match[2] };
}

function maskKey(key: string): string {
    if (!key || key.length < 8) return key ? '••••••••' : '— ไม่ได้ตั้งค่า —';
    return '••••••' + key.slice(-4);
}

// ── Component ────────────────────────────────────────────────────────────────

export default function FashionPage() {
    const {
        productImageDataUrl, setProductImage,
        modelImageDataUrl, setModelImage,
        fashionImageProvider, setFashionImageProvider,
        fashionPersonas, activeFashionPersona, setActiveFashionPersona,
        addFashionPersona, deleteFashionPersona,
        selectedImageUrl, setSelectedImageUrl,
        videoResultUrl, setVideoResultUrl,
    } = useFashionStore();
    const settings = useSettingsStore();

    // Refs
    const productInputRef = useRef<HTMLInputElement>(null);
    const modelInputRef = useRef<HTMLInputElement>(null);
    const directPhotoRef = useRef<HTMLInputElement>(null);

    // ── Provider / API Key panel ───────────────────────────────────────────────────────
    const [providerTab, setProviderTab] = useState<'image' | 'video'>('image');
    const [editingKey, setEditingKey] = useState(false);
    const [keyDraft, setKeyDraft] = useState('');
    const [videoEditingKey, setVideoEditingKey] = useState(false);
    const [videoKeyDraft, setVideoKeyDraft] = useState('');

    const currentApiKey = () => {
        if (fashionImageProvider === 'google') return settings.geminiApiKey;
        if (fashionImageProvider === 'kie') return settings.kieApiKey;
        return settings.wavespeedApiKey;
    };

    const saveApiKey = () => {
        if (fashionImageProvider === 'google') settings.setSettings({ geminiApiKey: keyDraft });
        else if (fashionImageProvider === 'kie') settings.setSettings({ kieApiKey: keyDraft });
        else settings.setSettings({ wavespeedApiKey: keyDraft });
        setEditingKey(false);
        setKeyDraft('');
    };

    const currentVideoApiKey = () => {
        if (videoProvider === 'kie') return settings.kieApiKey;
        return settings.wavespeedApiKey;
    };
    const saveVideoApiKey = () => {
        if (videoProvider === 'kie') settings.setSettings({ kieApiKey: videoKeyDraft });
        else settings.setSettings({ wavespeedApiKey: videoKeyDraft });
        setVideoEditingKey(false);
        setVideoKeyDraft('');
    };

    // ── Form inputs ───────────────────────────────────────────────────────
    const [productCategory, setProductCategory] = useState<ProductCategory | ''>('');
    const [bottomPairing, setBottomPairing] = useState<BottomPairing | ''>('');
    const [scene, setScene] = useState<ScenePreset | ''>('');
    const [customScene, setCustomScene] = useState('');
    const [mood, setMood] = useState<Mood | ''>('');
    const [accessories, setAccessories] = useState<Accessory[]>([]);
    const [extraDetails, setExtraDetails] = useState('');
    const [pose, setPose] = useState<PoseId>('random');

    // ── Persona manager state ─────────────────────────────────────────────
    const [newPersonaName, setNewPersonaName] = useState('');

    // ── Job state ───────────────────────────────────────────────────────────
    const [job, setJob] = useState<FashionJobState>({ status: 'idle', resultUrl: null, error: null });
    // NOTE: selectedImageUrl and videoResultUrl are persisted in useFashionStore

    // ── Video state ────────────────────────────────────────────────
    const [videoMotion, setVideoMotion] = useState<VideoMotionType>('walk');
    const [videoProvider, setVideoProvider] = useState<FashionVideoProvider>('kie');
    const [videoJob, setVideoJob] = useState<FashionVideoJobState>({ status: 'idle', resultUrl: null, error: null });
    const [videoPromptOverride, setVideoPromptOverride] = useState(''); // custom prompt, empty = use preset
    const [showCustomPrompt, setShowCustomPrompt] = useState(false);

    // ── File upload ───────────────────────────────────────────────────────
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (url: string | null) => void) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => { if (ev.target?.result) setter(ev.target.result as string); };
        reader.readAsDataURL(file);
    };

    const handlePasteUrl = async (url: string, setter: (url: string | null) => void) => {
        if (!url) return;
        try {
            const res = await fetch(url);
            const blob = await res.blob();
            const reader = new FileReader();
            reader.onload = (ev) => { if (ev.target?.result) setter(ev.target.result as string); };
            reader.readAsDataURL(blob);
        } catch {
            alert('ไม่สามารถโหลดรูปภาพจาก URL นี้ได้');
        }
    };

    // ── Toggle accessory ──────────────────────────────────────────────────
    const toggleAccessory = (acc: Accessory) => {
        setAccessories(prev =>
            prev.includes(acc) ? prev.filter(a => a !== acc) : [...prev, acc]
        );
    };

    // ── Generate ──────────────────────────────────────────────────────────
    const handleGenerate = async () => {
        if (!productImageDataUrl || !modelImageDataUrl) {
            return alert('กรุณาอัปโหลดรูปสินค้า (Ref1) และรูปนางแบบ (Ref2) ให้ครบ');
        }
        if (!productCategory) {
            return alert('กรุณาเลือกประเภทสินค้า');
        }
        const apiKey = currentApiKey();
        if (!apiKey) {
            return alert(`กรุณาตั้งค่า API Key สำหรับ ${fashionImageProvider} ใน Settings`);
        }

        setJob({ status: 'building_prompt', resultUrl: null, error: null });

        try {
            const finalScene = scene === 'Custom...' ? customScene : scene;
            const selectedPose = FASHION_POSES.find(p => p.id === pose);
            const prompt = buildFashionPrompt({
                productCategory,
                bottomPairing: bottomPairing || undefined,
                scene: finalScene || undefined,
                mood: mood || undefined,
                accessories,
                extraDetails,
                posePromptEn: selectedPose?.promptEn || '',
                isUGC: activeFashionPersona.toLowerCase().includes('ugc'),
            });

            setJob(j => ({ ...j, status: 'generating' }));

            const refImages = [
                parseDataUrl(productImageDataUrl),
                parseDataUrl(modelImageDataUrl),
            ];

            const resultUrl = await generateFashionImage({
                prompt,
                aspect: '9:16',
                refImages,
                provider: fashionImageProvider,
                apiKey,
            });

            setJob({ status: 'done', resultUrl, error: null });
            setSelectedImageUrl(resultUrl);
        } catch (e: unknown) {
            setJob({ status: 'failed', resultUrl: null, error: (e as Error).message });
        }
    };

    const handleRegen = () => {
        setSelectedImageUrl(null);
        setVideoResultUrl(null);
        setJob({ status: 'idle', resultUrl: null, error: null });
        setVideoJob({ status: 'idle', resultUrl: null, error: null });
    };

    const handleDownload = () => {
        if (!selectedImageUrl) return;
        const a = document.createElement('a');
        a.href = selectedImageUrl;
        a.download = `fashion-${Date.now()}.jpg`;
        a.click();
    };

    // ── Direct Phase 4 upload ───────────────────────────────────────────────
    const handleDirectPhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            if (ev.target?.result) {
                const url = ev.target.result as string;
                setSelectedImageUrl(url);
                setVideoResultUrl(null);
                setVideoJob({ status: 'idle', resultUrl: null, error: null });
                setJob({ status: 'done', resultUrl: url, error: null });
            }
        };
        reader.readAsDataURL(file);
    };

    const handleDirectPhotoUrl = (url: string) => {
        if (!url.startsWith('http')) {
            alert('กรุณาใส่ URL ที่เป็น https:// เพื่อให้ Grok Video ประมวลผลได้');
            return;
        }
        setSelectedImageUrl(url);
        setVideoResultUrl(null);
        setVideoJob({ status: 'idle', resultUrl: null, error: null });
        setJob({ status: 'done', resultUrl: url, error: null });
    };

    // ── Generate Video ────────────────────────────────────────────────
    const isUGC = activeFashionPersona.toLowerCase().includes('ugc');

    const getVideoPrompt = () => {
        // User override takes priority
        if (videoPromptOverride.trim()) return videoPromptOverride.trim();
        if (isUGC) return videoMotion === 'ugc_mirror' ? UGC_VIDEO_PROMPT_MIRROR : UGC_VIDEO_PROMPT_ZOOM;
        return videoMotion === 'walk' ? VIDEO_PROMPT_WALK : VIDEO_PROMPT_ZOOM;
    };

    const handleGenerateVideo = async () => {
        if (!selectedImageUrl) return;
        const apiKey = currentVideoApiKey();
        if (!apiKey) return alert(`กรุณาตั้งค่า ${videoProvider === 'kie' ? 'Kie.ai' : 'WaveSpeed'} API Key`);
        setVideoJob({ status: 'generating', resultUrl: null, error: null });
        try {
            const videoUrl = await callFashionVideo({
                imageUrl: selectedImageUrl,
                videoPrompt: getVideoPrompt(),
                provider: videoProvider,
                apiKey,
                duration: videoProvider === 'kie' ? 6 : 5,
            });
            setVideoJob({ status: 'done', resultUrl: videoUrl, error: null });
            setVideoResultUrl(videoUrl);
        } catch (e: unknown) {
            setVideoJob({ status: 'failed', resultUrl: null, error: (e as Error).message });
        }
    };

    const handleDownloadVideo = () => {
        const url = videoResultUrl || videoJob.resultUrl;
        if (!url) return;
        const a = document.createElement('a');
        a.href = url;
        a.download = `fashion-video-${Date.now()}.mp4`;
        a.click();
    };

    const isGenerating = job.status === 'building_prompt' || job.status === 'generating';

    return (
        <div className="min-h-screen pt-14 flex flex-col bg-[#0d0d14]">

            {/* ── Top Bar ── */}
            <div className="border-b border-white/10 px-5 py-3 flex flex-wrap gap-3 items-center bg-black/30 backdrop-blur-sm">
                <div className="flex flex-col gap-0.5">
                    <label className="text-[10px] text-white/40 uppercase tracking-widest">Fashion Persona</label>
                    <div className="flex items-center gap-1.5">
                        <select
                            value={activeFashionPersona}
                            onChange={(e) => setActiveFashionPersona(e.target.value)}
                            className="text-sm bg-white/8 border border-white/15 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-pink-400 min-w-[150px] transition-colors"
                        >
                            {fashionPersonas.length === 0 && (
                                <option value="" className="bg-gray-900">— ยังไม่มี Persona —</option>
                            )}
                            {fashionPersonas.map(name => (
                                <option key={name} value={name} className="bg-gray-900">{name}</option>
                            ))}
                        </select>
                        {/* Delete current persona (protect defaults) */}
                        {activeFashionPersona && !['MASTER_ROLE', 'UGC Style'].includes(activeFashionPersona) && (
                            <button
                                onClick={() => deleteFashionPersona(activeFashionPersona)}
                                className="p-1.5 bg-red-500/20 hover:bg-red-500/35 text-red-300 rounded-lg text-xs transition-colors"
                                title="ลบ Persona นี้"
                            >🗑️</button>
                        )}
                        {/* Add persona */}
                        {newPersonaName ? (
                            <>
                                <input
                                    type="text"
                                    value={newPersonaName}
                                    onChange={e => setNewPersonaName(e.target.value)}
                                    placeholder="ชื่อ Persona..."
                                    className="w-28 bg-white/8 border border-pink-400/40 rounded-lg px-2 py-1 text-xs text-white placeholder-white/25 focus:outline-none"
                                    autoFocus
                                />
                                <button
                                    onClick={() => { if (newPersonaName.trim()) { addFashionPersona(newPersonaName.trim()); setNewPersonaName(''); } }}
                                    className="px-2 py-1 bg-pink-600 hover:bg-pink-500 text-white rounded-lg text-xs"
                                >✓</button>
                                <button
                                    onClick={() => setNewPersonaName('')}
                                    className="px-2 py-1 bg-white/8 hover:bg-white/15 text-white/50 rounded-lg text-xs"
                                >✕</button>
                            </>
                        ) : (
                            <button
                                onClick={() => setNewPersonaName(' ')}
                                className="px-2.5 py-1.5 bg-white/8 hover:bg-pink-600/30 border border-white/12 hover:border-pink-400/50 text-white/60 hover:text-pink-200 rounded-lg text-xs transition-all"
                                title="เพิ่ม Persona ใหม่"
                            >＋</button>
                        )}
                    </div>
                </div>

                <div className="ml-auto flex items-center gap-2">
                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || !productCategory || !productImageDataUrl || !modelImageDataUrl}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-500 hover:to-rose-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all shadow-lg shadow-pink-900/30"
                    >
                        {isGenerating ? (
                            <><span className="inline-block animate-spin mr-1.5">⏳</span>
                                {job.status === 'building_prompt' ? 'กำลัง Build Prompt...' : 'กำลังสร้างภาพ... (nano-banana-2)'}</>
                        ) : '✨ สร้างภาพแฟชั่น'}
                    </button>
                </div>
            </div>

            {/* ── Main Layout ── */}
            <div className="flex-1 flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-white/8">

                {/* ═══ LEFT PANEL — Form ═══ */}
                <div className="lg:w-[420px] xl:w-[460px] flex flex-col gap-0 overflow-y-auto">

                    {/* Section A: Provider Panel — Tabs */}
                    <div className="p-4 border-b border-white/8">
                        {/* Tab toggle */}
                        <div className="flex gap-1 p-1 bg-white/5 rounded-xl mb-4">
                            <button
                                onClick={() => setProviderTab('image')}
                                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${providerTab === 'image' ? 'bg-pink-600/40 text-pink-200 shadow-sm border border-pink-500/30' : 'text-white/40 hover:text-white/70'}`}
                            >🖼️ Image API</button>
                            <button
                                onClick={() => setProviderTab('video')}
                                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${providerTab === 'video' ? 'bg-violet-600/40 text-violet-200 shadow-sm border border-violet-500/30' : 'text-white/40 hover:text-white/70'}`}
                            >🎬 Video API</button>
                        </div>

                        {/* ── IMAGE tab ── */}
                        {providerTab === 'image' && (
                            <>
                                <div className="flex gap-2 flex-wrap mb-3">
                                    {PROVIDERS.map(p => (
                                        <button
                                            key={p.value}
                                            onClick={() => { setFashionImageProvider(p.value); setEditingKey(false); }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${fashionImageProvider === p.value ? 'bg-pink-600/30 border-pink-500/60 text-pink-200' : 'bg-white/5 border-white/12 text-white/50 hover:border-pink-400/40 hover:text-white/80'}`}
                                        >{p.label}</button>
                                    ))}
                                </div>
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="text-[10px] text-white/35 uppercase tracking-wider">Model:</span>
                                    <span className="text-xs text-emerald-400 font-mono font-semibold">nano-banana-2</span>
                                </div>
                                {editingKey ? (
                                    <div className="flex gap-2 items-center">
                                        <input type="text" value={keyDraft} onChange={e => setKeyDraft(e.target.value)}
                                            placeholder="วาง API Key ใหม่ที่นี่..." autoFocus
                                            className="flex-1 bg-white/8 border border-pink-500/40 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/25 focus:outline-none focus:border-pink-400" />
                                        <button onClick={saveApiKey} className="px-3 py-1.5 bg-pink-600 hover:bg-pink-500 text-white rounded-lg text-xs font-medium">Save</button>
                                        <button onClick={() => setEditingKey(false)} className="px-3 py-1.5 bg-white/8 text-white/50 rounded-lg text-xs">ยกเลิก</button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-mono text-white/40 flex-1">{maskKey(currentApiKey())}</span>
                                        <button onClick={() => { setEditingKey(true); setKeyDraft(''); }}
                                            className="px-3 py-1 bg-white/8 hover:bg-white/15 text-white/50 hover:text-white rounded-lg text-xs border border-white/10 transition-colors">แก้ไข Key</button>
                                    </div>
                                )}
                            </>
                        )}

                        {/* ── VIDEO tab ── */}
                        {providerTab === 'video' && (
                            <>
                                <p className="text-[10px] text-violet-400/70 uppercase tracking-widest mb-2">Grok 720p Image-to-Video</p>
                                <div className="flex gap-2 flex-wrap mb-3">
                                    {(['kie', 'wavespeed'] as FashionVideoProvider[]).map(p => (
                                        <button key={p} onClick={() => { setVideoProvider(p); setVideoEditingKey(false); }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${videoProvider === p ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/5 border-white/12 text-white/50 hover:border-violet-400/40 hover:text-white/80'}`}>
                                            {p === 'kie' ? 'Kie.ai [Grok]' : 'WaveSpeed [Grok]'}
                                        </button>
                                    ))}
                                </div>
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="text-[10px] text-white/35 uppercase tracking-wider">Model:</span>
                                    <span className="text-xs text-violet-400 font-mono font-semibold">{videoProvider === 'kie' ? 'grok-imagine/i2v' : 'xai/grok-imagine-i2v'}</span>
                                </div>
                                {videoEditingKey ? (
                                    <div className="flex gap-2 items-center">
                                        <input type="text" value={videoKeyDraft} onChange={e => setVideoKeyDraft(e.target.value)}
                                            placeholder="วาง API Key..." autoFocus
                                            className="flex-1 bg-white/8 border border-violet-500/40 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/25 focus:outline-none focus:border-violet-400" />
                                        <button onClick={saveVideoApiKey} className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs font-medium">Save</button>
                                        <button onClick={() => setVideoEditingKey(false)} className="px-3 py-1.5 bg-white/8 text-white/50 rounded-lg text-xs">ยกเลิก</button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-mono text-white/40 flex-1">{maskKey(currentVideoApiKey())}</span>
                                        <button onClick={() => { setVideoEditingKey(true); setVideoKeyDraft(''); }}
                                            className="px-3 py-1 bg-white/8 hover:bg-white/15 text-white/50 hover:text-white rounded-lg text-xs border border-white/10 transition-colors">แก้ไข Key</button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* Section B: Reference Image Upload */}
                    <div className="p-4 border-b border-white/8">
                        <p className="text-[10px] text-pink-400/80 uppercase tracking-widest font-semibold mb-3">📸 Reference Images</p>
                        <div className="grid grid-cols-2 gap-3">

                            {/* Ref 1 — Product */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] text-white/45 uppercase tracking-wider">Ref 1 — สินค้า *</label>
                                <div
                                    onClick={() => productInputRef.current?.click()}
                                    className={`border-2 border-dashed rounded-xl p-3 flex flex-col items-center justify-center text-center cursor-pointer min-h-[130px] transition-all ${productImageDataUrl ? 'border-pink-500/50 bg-pink-900/10' : 'border-white/15 bg-white/4 hover:border-pink-400/40'}`}
                                >
                                    {productImageDataUrl ? (
                                        <div className="relative w-full h-full flex items-center justify-center group">
                                            <img src={productImageDataUrl} alt="Product" className="max-h-[100px] object-contain rounded-lg" />
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                                                <span className="text-white text-[10px]">คลิกเพื่อเปลี่ยน</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-1">
                                            <div className="text-2xl">👗</div>
                                            <p className="text-[10px] text-white/40">อัปโหลดรูปสินค้า</p>
                                        </div>
                                    )}
                                </div>
                                <input type="file" accept="image/*" className="hidden" ref={productInputRef} onChange={e => handleFileChange(e, setProductImage)} />
                                <div className="flex gap-1">
                                    <input type="text" placeholder="หรือวาง URL..." className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-[10px] text-white placeholder-white/20 focus:outline-none focus:border-pink-400" onBlur={e => e.target.value && handlePasteUrl(e.target.value, setProductImage)} />
                                    {productImageDataUrl && <button onClick={() => setProductImage(null)} className="px-2 py-1 bg-red-500/20 text-red-300 rounded-lg text-[10px]">ลบ</button>}
                                </div>
                            </div>

                            {/* Ref 2 — Model */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] text-white/45 uppercase tracking-wider">Ref 2 — นางแบบ *</label>
                                <div
                                    onClick={() => modelInputRef.current?.click()}
                                    className={`border-2 border-dashed rounded-xl p-3 flex flex-col items-center justify-center text-center cursor-pointer min-h-[130px] transition-all ${modelImageDataUrl ? 'border-pink-500/50 bg-pink-900/10' : 'border-white/15 bg-white/4 hover:border-pink-400/40'}`}
                                >
                                    {modelImageDataUrl ? (
                                        <div className="relative w-full h-full flex items-center justify-center group">
                                            <img src={modelImageDataUrl} alt="Model" className="max-h-[100px] object-contain rounded-lg" />
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                                                <span className="text-white text-[10px]">คลิกเพื่อเปลี่ยน</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-1">
                                            <div className="text-2xl">🧑</div>
                                            <p className="text-[10px] text-white/40">อัปโหลดรูปนางแบบ</p>
                                        </div>
                                    )}
                                </div>
                                <input type="file" accept="image/*" className="hidden" ref={modelInputRef} onChange={e => handleFileChange(e, setModelImage)} />
                                <div className="flex gap-1">
                                    <input type="text" placeholder="หรือวาง URL..." className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-[10px] text-white placeholder-white/20 focus:outline-none focus:border-pink-400" onBlur={e => e.target.value && handlePasteUrl(e.target.value, setModelImage)} />
                                    {modelImageDataUrl && <button onClick={() => setModelImage(null)} className="px-2 py-1 bg-red-500/20 text-red-300 rounded-lg text-[10px]">ลบ</button>}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Section C: Structured Form */}
                    <div className="p-4 flex flex-col gap-4">
                        <p className="text-[10px] text-pink-400/80 uppercase tracking-widest font-semibold">📋 Structured Form</p>

                        {/* Product Category */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">ประเภทสินค้า <span className="text-pink-400">*</span></label>
                            <div className="flex flex-wrap gap-1.5">
                                {PRODUCT_CATEGORIES.map(cat => (
                                    <button
                                        key={cat}
                                        onClick={() => { setProductCategory(cat); if (cat !== 'เสื้อตัวเดียว') setBottomPairing(''); }}
                                        className={`px-3 py-1.5 rounded-full text-xs border transition-all ${productCategory === cat
                                            ? 'bg-pink-600/40 border-pink-500/70 text-pink-100 font-semibold'
                                            : 'bg-white/5 border-white/12 text-white/50 hover:border-pink-400/40 hover:text-white/80'
                                            }`}
                                    >{cat}</button>
                                ))}
                            </div>
                        </div>

                        {/* Bottom Pairing — conditional */}
                        {productCategory === 'เสื้อตัวเดียว' && (
                            <div className="flex flex-col gap-2">
                                <label className="text-xs text-white/55 font-medium">จับคู่กับ (Bottom)</label>
                                <div className="flex flex-wrap gap-1.5">
                                    {BOTTOM_PAIRINGS.map(bp => (
                                        <button
                                            key={bp}
                                            onClick={() => setBottomPairing(bp === bottomPairing ? '' : bp)}
                                            className={`px-3 py-1.5 rounded-full text-xs border transition-all ${bottomPairing === bp
                                                ? 'bg-violet-600/40 border-violet-500/60 text-violet-100 font-semibold'
                                                : 'bg-white/5 border-white/12 text-white/50 hover:border-violet-400/40 hover:text-white/80'
                                                }`}
                                        >{bp}</button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Scene Preset */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">ฉาก (Scene)</label>
                            <div className="flex flex-wrap gap-1.5">
                                {SCENE_PRESETS.map(s => (
                                    <button
                                        key={s}
                                        onClick={() => setScene(s === scene ? '' : s)}
                                        className={`px-3 py-1.5 rounded-full text-xs border transition-all ${scene === s
                                            ? 'bg-sky-600/40 border-sky-500/60 text-sky-100 font-semibold'
                                            : 'bg-white/5 border-white/12 text-white/50 hover:border-sky-400/40 hover:text-white/80'
                                            }`}
                                    >{s}</button>
                                ))}
                            </div>
                            {scene === 'Custom...' && (
                                <input
                                    type="text"
                                    value={customScene}
                                    onChange={e => setCustomScene(e.target.value)}
                                    placeholder="พิมพ์ฉากที่ต้องการ เช่น: ดาดฟ้าโรงแรมตอนพระอาทิตย์ตก"
                                    className="bg-white/5 border border-sky-500/30 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-sky-400 transition-colors"
                                />
                            )}
                        </div>

                        {/* Mood */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">อารมณ์ภาพ (Mood)</label>
                            <div className="flex flex-wrap gap-1.5">
                                {MOODS.map(m => (
                                    <button
                                        key={m}
                                        onClick={() => setMood(m === mood ? '' : m)}
                                        className={`px-3 py-1.5 rounded-full text-xs border transition-all ${mood === m
                                            ? 'bg-amber-600/40 border-amber-500/60 text-amber-100 font-semibold'
                                            : 'bg-white/5 border-white/12 text-white/50 hover:border-amber-400/40 hover:text-white/80'
                                            }`}
                                    >{m}</button>
                                ))}
                            </div>
                        </div>

                        {/* Accessories */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">Accessories (เลือกได้หลายอย่าง)</label>
                            <div className="flex flex-wrap gap-1.5">
                                {ACCESSORIES.map(acc => (
                                    <button
                                        key={acc}
                                        onClick={() => toggleAccessory(acc)}
                                        className={`px-3 py-1.5 rounded-full text-xs border transition-all ${accessories.includes(acc)
                                            ? 'bg-emerald-600/40 border-emerald-500/60 text-emerald-100 font-semibold'
                                            : 'bg-white/5 border-white/12 text-white/50 hover:border-emerald-400/40 hover:text-white/80'
                                            }`}
                                    >{acc}</button>
                                ))}
                            </div>
                        </div>

                        {/* Pose Selector */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">💃 ท่าโพส (Pose)</label>
                            <select
                                value={pose}
                                onChange={e => setPose(e.target.value as PoseId)}
                                className="bg-white/5 border border-white/12 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-pink-400 transition-colors"
                            >
                                {FASHION_POSES.map(p => (
                                    <option key={p.id} value={p.id} className="bg-gray-900">{p.label}</option>
                                ))}
                            </select>
                            {pose !== 'random' && (
                                <p className="text-[10px] text-white/30 leading-relaxed">
                                    {FASHION_POSES.find(p => p.id === pose)?.promptEn}
                                </p>
                            )}
                        </div>

                        {/* Extra Details */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs text-white/55 font-medium">รายละเอียดเพิ่มเติม</label>
                            <textarea
                                value={extraDetails}
                                onChange={e => setExtraDetails(e.target.value)}
                                placeholder="เช่น: ให้นางแบบสวมเสื้อฮาวายเป็นตัวคลุม ด้านในเป็นเสื้อเกาะอกสีขาว"
                                rows={3}
                                className="bg-white/5 border border-white/12 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 resize-none focus:outline-none focus:border-pink-400 transition-colors"
                            />
                        </div>
                    </div>
                </div>

                {/* ═══ RIGHT PANEL — Result ═══ */}
                <div className="flex-1 p-5 flex flex-col gap-4">

                    {/* Idle / Empty State—Phase 4 shown directly in yellow box */}
                    {job.status === 'idle' && !selectedImageUrl && (
                        <div className="flex-1 flex flex-col gap-4 overflow-y-auto">
                            {/* Header strip */}
                            <div className="text-center pt-6 pb-1">
                                <div className="text-4xl mb-2">👗</div>
                                <p className="text-sm font-medium text-white/40">Creative Fashion Mode</p>
                                <p className="text-xs text-white/20 mt-1">อัปโหลดรูปสินค้า + นางแบบ → สร้างภาพ → สร้างวิดีโอ</p>
                            </div>

                            {/* Phase 4 — in yellow box */}
                            <div className="mx-4 border border-yellow-400/35 rounded-2xl overflow-hidden bg-yellow-400/3 shadow-lg shadow-yellow-400/5">
                                <div className="px-4 py-3 bg-gradient-to-r from-yellow-900/30 to-amber-900/20 border-b border-yellow-400/15">
                                    <p className="text-xs font-semibold text-yellow-300/90">🎬 Phase 4 — ข้ามไปสร้างวิดีโอโดยตรง</p>
                                    <p className="text-[10px] text-white/30 mt-0.5">วาง URL หรืออัปโหลดภาพที่มีอยู่แล้ว → Grok 720p</p>
                                </div>
                                <div className="p-4 flex flex-col gap-3">
                                    {/* URL */}
                                    <div className="flex flex-col gap-1">
                                        <label className="text-[10px] text-white/40 uppercase tracking-wider">🔗 URL รูปภาพ (https://) — แนะนำสำหรับ Grok</label>
                                        <input type="text" placeholder="https://example.com/image.jpg"
                                            className="bg-white/8 border border-yellow-400/25 rounded-xl px-3 py-2 text-xs text-white placeholder-white/25 focus:outline-none focus:border-yellow-400/60 transition-colors"
                                            onKeyDown={e => { if (e.key === 'Enter') handleDirectPhotoUrl((e.target as HTMLInputElement).value); }}
                                            onBlur={e => e.target.value && handleDirectPhotoUrl(e.target.value)} />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 h-px bg-white/8" /><span className="text-[10px] text-white/25">หรือ</span><div className="flex-1 h-px bg-white/8" />
                                    </div>
                                    <button onClick={() => directPhotoRef.current?.click()}
                                        className="w-full py-2 rounded-xl bg-white/6 hover:bg-yellow-400/12 border border-white/10 hover:border-yellow-400/35 text-white/40 hover:text-yellow-200 text-xs transition-all">
                                        📁 อัปโหลดไฟล์ภาพ (jpg/png)
                                    </button>
                                    <input type="file" accept="image/*" className="hidden" ref={directPhotoRef} onChange={handleDirectPhotoFile} />

                                    {/* Provider row */}
                                    <div className="flex flex-col gap-1">
                                        <label className="text-[10px] text-white/40 uppercase tracking-wider">Video Provider</label>
                                        <div className="flex gap-2">
                                            {(['kie', 'wavespeed'] as FashionVideoProvider[]).map(p => (
                                                <button key={p} onClick={() => setVideoProvider(p)}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${videoProvider === p ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>
                                                    {p === 'kie' ? 'Kie.ai [Grok]' : 'WaveSpeed [Grok]'}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Motion + Custom toggle */}
                                    <div className="flex flex-col gap-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] text-white/40 uppercase tracking-wider">รูปแบบการเคลื่อนไหว</label>
                                            <button
                                                onClick={() => { setShowCustomPrompt(!showCustomPrompt); if (!showCustomPrompt && !videoPromptOverride) setVideoPromptOverride(getVideoPrompt()); }}
                                                className={`px-2 py-1 rounded-lg text-[10px] font-medium border transition-all ${showCustomPrompt ? 'bg-amber-500/25 border-amber-500/50 text-amber-300' : 'bg-white/6 border-white/12 text-white/35 hover:text-white/60'}`}>
                                                ✏️ Custom
                                            </button>
                                        </div>
                                        {!showCustomPrompt && (
                                            <div className="flex gap-2 flex-wrap">
                                                {isUGC ? (<>
                                                    <button onClick={() => setVideoMotion('ugc_mirror')} className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${videoMotion === 'ugc_mirror' ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>🪞 Mirror Focus</button>
                                                    <button onClick={() => setVideoMotion('ugc_zoom')} className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${videoMotion === 'ugc_zoom' ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>🔍 Mirror Zoom</button>
                                                </>) : (<>
                                                    <button onClick={() => setVideoMotion('walk')} className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${videoMotion === 'walk' ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>🚶 Walk (มุมเดิน)</button>
                                                    <button onClick={() => setVideoMotion('zoom')} className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${videoMotion === 'zoom' ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>🔍 Zoom/Detail</button>
                                                </>)}
                                            </div>
                                        )}
                                        {showCustomPrompt && (
                                            <div className="flex flex-col gap-1">
                                                <textarea value={videoPromptOverride} onChange={e => setVideoPromptOverride(e.target.value)}
                                                    placeholder="วาง Custom Prompt ที่นี่..." rows={5}
                                                    className="bg-white/5 border border-amber-500/30 rounded-xl px-3 py-2 text-xs text-white placeholder-white/25 resize-none focus:outline-none focus:border-amber-400/60 transition-colors leading-relaxed" />
                                                <button onClick={() => { setVideoPromptOverride(''); setShowCustomPrompt(false); }}
                                                    className="self-start text-[10px] text-white/30 hover:text-red-300 transition-colors">↩ กลับใช้ Preset</button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Generate */}
                                    <button onClick={handleGenerateVideo} disabled={videoJob.status === 'generating'}
                                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-40 text-white text-sm font-semibold transition-all">
                                        {videoJob.status === 'generating'
                                            ? <><span className="inline-block animate-spin mr-1.5">⏳</span>กำลังสร้างวิดีโอ...</>
                                            : '✨ สร้างวิดีโอ (จากภาพที่อัปโหลด)'}
                                    </button>
                                    {videoJob.status === 'failed' && (
                                        <div className="p-3 rounded-xl bg-red-900/20 border border-red-500/30">
                                            <p className="text-red-300 text-xs font-semibold mb-1">⚠️ Error</p>
                                            <p className="text-red-400/80 text-[11px]">{videoJob.error}</p>
                                            <button onClick={() => setVideoJob({ status: 'idle', resultUrl: null, error: null })} className="mt-2 text-[11px] px-3 py-1 bg-white/10 text-white rounded-lg">🔄 ลองใหม่</button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* How-to footer */}
                            <div className="mx-4 mb-4 p-3 rounded-xl bg-white/3 border border-white/6 text-xs text-white/25">
                                <p className="font-medium text-white/35 mb-1">💡 วิธีสร้างภาพแฟชั่น</p>
                                <p>• <span className="text-pink-400/60">Ref 1</span> = รูปสินค้า &nbsp;•&nbsp; <span className="text-pink-400/60">Ref 2</span> = หน้าตานางแบบ</p>
                                <p className="mt-0.5">• กด <span className="text-emerald-400/60">✨ สร้างภาพแฟชั่น</span> ที่แถบด้านบน</p>
                            </div>
                        </div>
                    )}

                    {/* Generating State */}
                    {isGenerating && (
                        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-5">
                            <div className="relative">
                                <div className="w-20 h-20 rounded-full border-4 border-pink-600/20 border-t-pink-500 animate-spin" />
                                <div className="absolute inset-0 flex items-center justify-center text-2xl">✨</div>
                            </div>
                            <div>
                                <p className="text-white/70 font-medium">
                                    {job.status === 'building_prompt' ? 'กำลัง Build Prompt...' : 'กำลังสร้างภาพ...'}
                                </p>
                                <p className="text-white/35 text-sm mt-1">nano-banana-2 · {PROVIDERS.find(p => p.value === fashionImageProvider)?.label}</p>
                            </div>
                        </div>
                    )}

                    {/* Failed State */}
                    {job.status === 'failed' && (
                        <div className="flex flex-col gap-4 items-center justify-center flex-1">
                            <div className="p-4 rounded-2xl bg-red-900/20 border border-red-500/30 max-w-lg w-full">
                                <p className="text-red-300 font-semibold mb-1">⚠️ เกิดข้อผิดพลาด</p>
                                <p className="text-red-400/80 text-sm">{job.error}</p>
                            </div>
                            <button
                                onClick={() => setJob({ status: 'idle', resultUrl: null, error: null })}
                                className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm transition-colors"
                            >🔄 ลองใหม่</button>
                        </div>
                    )}

                    {/* Done / Has Image — Image Result + Phase 4 Video */}
                    {selectedImageUrl && (
                        <div className="flex flex-col gap-5 items-center">

                            {/* Image Preview */}
                            <div className="relative group rounded-2xl overflow-hidden shadow-2xl shadow-pink-900/20 max-w-xs w-full">
                                <img src={selectedImageUrl} alt="Fashion Result" className="w-full object-contain rounded-2xl" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-end justify-center pb-4">
                                    <button onClick={handleDownload} className="px-4 py-2 bg-white/15 backdrop-blur-sm hover:bg-white/25 text-white rounded-xl text-sm font-medium border border-white/20">💾 ดาวน์โหลด</button>
                                </div>
                            </div>

                            {/* Image Action Buttons */}
                            <div className="flex gap-3 flex-wrap justify-center">
                                <button onClick={handleRegen} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-colors border border-white/10">🔄 สร้างใหม่</button>
                                <button onClick={handleDownload} className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-500 hover:to-rose-400 text-white text-sm font-medium transition-all">💾 ดาวน์โหลดภาพ</button>
                            </div>

                            {/* ═══ PHASE 4: Image-to-Video ═══ */}
                            <div className="w-full max-w-sm border border-white/10 rounded-2xl overflow-hidden bg-white/3">
                                <div className="px-4 py-3 bg-gradient-to-r from-violet-900/40 to-purple-900/30 border-b border-white/8">
                                    <p className="text-xs font-semibold text-violet-300">🎬 Phase 4 — Image to Video (Grok 720p)</p>
                                    <p className="text-[10px] text-white/30 mt-0.5">{videoProvider === 'kie' ? 'grok-imagine/image-to-video · Kie.ai · 720p · 6s' : 'xai/grok-imagine-image-to-video · WaveSpeed · 720p · 6s'}</p>
                                </div>

                                <div className="p-4 flex flex-col gap-3">

                                    {/* Video Provider — compact (also managed in API tab) */}
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-[10px] text-white/40 uppercase tracking-wider">Video Provider</label>
                                        <div className="flex gap-2">
                                            {(['kie', 'wavespeed'] as FashionVideoProvider[]).map(p => (
                                                <button key={p} onClick={() => setVideoProvider(p)}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${videoProvider === p ? 'bg-violet-600/40 border-violet-500/60 text-violet-200' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>
                                                    {p === 'kie' ? 'Kie.ai [Grok]' : 'WaveSpeed [Grok]'}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Motion + Custom toggle */}
                                    <div className="flex flex-col gap-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] text-white/40 uppercase tracking-wider">รูปแบบการเคลื่อนไหว</label>
                                            <button
                                                onClick={() => { setShowCustomPrompt(!showCustomPrompt); if (!showCustomPrompt && !videoPromptOverride) setVideoPromptOverride(getVideoPrompt()); }}
                                                className={`px-2 py-1 rounded-lg text-[10px] font-medium border transition-all ${showCustomPrompt ? 'bg-amber-500/25 border-amber-500/50 text-amber-300' : 'bg-white/6 border-white/12 text-white/35 hover:text-white/60'}`}
                                            >✏️ Custom</button>
                                        </div>
                                        {!showCustomPrompt && (
                                            <div className="flex gap-2 flex-wrap">
                                                {isUGC ? (<>
                                                    <button onClick={() => setVideoMotion('ugc_mirror')} className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${videoMotion === 'ugc_mirror' ? 'bg-violet-600/40 border-violet-500/60 text-violet-200 font-semibold' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>🪞 Mirror Focus</button>
                                                    <button onClick={() => setVideoMotion('ugc_zoom')} className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${videoMotion === 'ugc_zoom' ? 'bg-violet-600/40 border-violet-500/60 text-violet-200 font-semibold' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>🔍 Mirror Zoom</button>
                                                </>) : (<>
                                                    <button onClick={() => setVideoMotion('walk')} className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${videoMotion === 'walk' ? 'bg-violet-600/40 border-violet-500/60 text-violet-200 font-semibold' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>🚶 Walk (มุมเดิน)</button>
                                                    <button onClick={() => setVideoMotion('zoom')} className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${videoMotion === 'zoom' ? 'bg-violet-600/40 border-violet-500/60 text-violet-200 font-semibold' : 'bg-white/5 border-white/12 text-white/45 hover:border-violet-400/40'}`}>🔍 Zoom/Detail</button>
                                                </>)}
                                            </div>
                                        )}
                                        {showCustomPrompt && (
                                            <div className="flex flex-col gap-1">
                                                <textarea
                                                    value={videoPromptOverride}
                                                    onChange={e => setVideoPromptOverride(e.target.value)}
                                                    placeholder="วาง Custom Prompt ที่นี่..."
                                                    rows={5}
                                                    className="bg-white/5 border border-amber-500/30 rounded-xl px-3 py-2 text-xs text-white placeholder-white/25 resize-none focus:outline-none focus:border-amber-400/60 transition-colors leading-relaxed"
                                                />
                                                <button
                                                    onClick={() => { setVideoPromptOverride(''); setShowCustomPrompt(false); }}
                                                    className="self-start text-[10px] text-white/30 hover:text-red-300 transition-colors"
                                                >↩ กลับใช้ Preset</button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Generate Button */}
                                    {videoJob.status !== 'done' && !videoResultUrl && (
                                        <button
                                            onClick={handleGenerateVideo}
                                            disabled={videoJob.status === 'generating'}
                                            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all shadow-lg shadow-violet-900/30"
                                        >
                                            {videoJob.status === 'generating'
                                                ? <><span className="inline-block animate-spin mr-1.5">⏳</span>กำลังสร้างวิดีโอ... (อาจใช้เวลา 2-5 นาที)</>
                                                : '✨ สร้างวิดีโอ'}
                                        </button>
                                    )}

                                    {/* Video Failed */}
                                    {videoJob.status === 'failed' && (
                                        <div className="p-3 rounded-xl bg-red-900/20 border border-red-500/30">
                                            <p className="text-red-300 text-xs font-semibold mb-1">⚠️ เกิดข้อผิดพลาด</p>
                                            <p className="text-red-400/80 text-[11px]">{videoJob.error}</p>
                                            <button onClick={() => setVideoJob({ status: 'idle', resultUrl: null, error: null })} className="mt-2 text-[11px] px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg">🔄 ลองใหม่</button>
                                        </div>
                                    )}

                                    {/* Video Result */}
                                    {(videoJob.status === 'done' || videoResultUrl) && (videoResultUrl || videoJob.resultUrl) && (
                                        <div className="flex flex-col gap-2">
                                            <video
                                                src={videoResultUrl || videoJob.resultUrl || ''}
                                                controls autoPlay loop playsInline
                                                className="w-full rounded-xl border border-violet-500/20 max-h-[360px]"
                                            />
                                            <div className="flex gap-2">
                                                <button onClick={() => { setVideoResultUrl(null); setVideoJob({ status: 'idle', resultUrl: null, error: null }); }} className="flex-1 py-2 rounded-xl bg-white/8 hover:bg-white/15 text-white/70 text-xs transition-colors border border-white/10">🔄 สร้างใหม่</button>
                                                <button onClick={handleDownloadVideo} className="flex-1 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs font-medium transition-all">💾 ดาวน์โหลดวิดีโอ</button>
                                            </div>
                                        </div>
                                    )}

                                </div>
                            </div>

                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
