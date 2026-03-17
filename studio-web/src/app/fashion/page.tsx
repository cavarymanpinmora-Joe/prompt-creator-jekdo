'use client';

import { useState, useRef } from 'react';
import { usePersonaStore, useSettingsStore, useFashionStore } from '@/lib/store';
import { callAI, callAIWithImages } from '@/lib/api';

const DEFAULT_FASHION_PERSONAS = {
    'Master Role (Studio)': 'MASTER_ROLE', // resolved from constants
    'UGC Mirror': 'UGC_ROLE',
};

const CONTEXT_LABELS = [
    'ชุดเซ็ต 2 ชิ้น / กางเกงขาสั้น',
    'ชุดเซ็ต 2 ชิ้น / กางเกงขายาว',
    'เสื้อฉีก / เดี่ยว',
    'ชุดเดรส',
    'Sportswear',
];

export default function FashionPage() {
    const { fashionPersonas, activeFashionPersona, setActiveFashionPersona } = usePersonaStore();
    const {
        productImageDataUrl, setProductImage,
        modelImageDataUrl, setModelImage
    } = useFashionStore();

    const productInputRef = useRef<HTMLInputElement>(null);
    const modelInputRef = useRef<HTMLInputElement>(null);

    // Form inputs
    const [context, setContext] = useState('');
    const [location, setLocation] = useState('');
    const [extraNote, setExtraNote] = useState('');

    // File upload logic
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (url: string | null) => void) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target?.result) {
                setter(event.target.result as string);
            }
        };
        reader.readAsDataURL(file);
    };

    const handlePasteUrl = async (url: string, setter: (url: string | null) => void) => {
        if (!url) return;
        try {
            const res = await fetch(url);
            const blob = await res.blob();
            const reader = new FileReader();
            reader.onload = (event) => {
                if (event.target?.result) {
                    setter(event.target.result as string);
                }
            };
            reader.readAsDataURL(blob);
        } catch (e) {
            alert('ไม่สามารถโหลดรูปภาพจาก URL นี้ได้');
        }
    };
    const [results, setResults] = useState<{
        imagePrompt: string;
        walkPrompt: string;
        zoomPrompt: string;
    } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const personaNames = Object.keys({ ...DEFAULT_FASHION_PERSONAS, ...fashionPersonas });

    function copy(key: string, text: string) {
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
    }

    async function handleGenerate() {
        const { geminiApiKey, openaiApiKey, aiProvider } = useSettingsStore.getState();
        const apiKey = aiProvider === 'openai' ? openaiApiKey : geminiApiKey;
        if (!apiKey) return alert('กรุณาตั้งค่า API Key ใน Settings');
        if (!context.trim()) return alert('กรุณาระบุบริบทสินค้า');
        if (!productImageDataUrl || !modelImageDataUrl) return alert('กรุณาอัปโหลดรูป สินค้า และ นางแบบ ให้ครบถ้วน');

        // Build the persona system prompt
        const personaSystem = fashionPersonas[activeFashionPersona]
            ? fashionPersonas[activeFashionPersona]
            : `คุณคือ AI Fashion Director สำหรับรูปแบบ ${activeFashionPersona} ออกแบบ Prompt สำหรับสร้างภาพแฟชั่นที่สวยงาม มืออาชีพ พร้อมใช้งาน`;

        const userRequest = [
            `Context: ${context}`,
            location ? `Location: ${location}` : '',
            extraNote ? `Note: ${extraNote}` : '',
        ].filter(Boolean).join('\n');

        setIsLoading(true);
        try {
            const prompt = `[SYSTEM INSTRUCTION]\n${personaSystem}\n\n[USER REQUEST]\n${userRequest}\n\n[OUTPUT FORMAT]
ตอบเป็น JSON เท่านั้น ดังนี้:
{
  "imagePrompt": "Prompt ภาษาอังกฤษสำหรับสร้างภาพนิ่ง",
  "walkPrompt": "Prompt สำหรับ Walk Video (JSON string หรือ Prompt ยาว)",
  "zoomPrompt": "Prompt สำหรับ Zoom/Detail Video (JSON string หรือ Prompt ยาว)"
}
ห้ามมีข้อความใดๆ นอก JSON`;

            const parseDataUrl = (dataUrl: string) => {
                const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
                if (!match) throw new Error("Invalid image format");
                return { mimeType: match[1], base64: match[2] };
            };

            const images = [
                parseDataUrl(productImageDataUrl),
                parseDataUrl(modelImageDataUrl)
            ];

            const rawResult = await callAIWithImages(prompt, images);
            const jsonMatch = rawResult.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error('AI ไม่ได้ตอบเป็น JSON');
            const parsed = JSON.parse(jsonMatch[0]);

            const isUGC = activeFashionPersona.toLowerCase().includes("ugc");
            if (isUGC) {
                // Hardcode UGC video prompts per legacy requirements
                parsed.walkPrompt = '{\n  "template_name": "UGC_Mirror_CameraFocus_NoSpeech",\n  "video_duration": "6 seconds",\n  "aspect_ratio": "9:16",\n  "style_raw": "UGC, authentic mirror selfie, raw smartphone footage, natural home environment",\n  "product_consistency": "STRICT PRODUCT LOCK: Maintain 100% visual fidelity of the outfit from image_0.png. STRICT ANATOMY LOCK: Ensure only two arms and two hands. LIP-SYNC LOCK: Mouth must remain completely still and closed as in image_0.png; no lip movement or talking.",\n  "video_prompt": "A silent handheld mirror selfie video of the woman in image_0.png.\\n\\nSTRICT BEHAVIOR RULES:\\n- NO SPEECH: The model is not speaking and there is no dialogue.\\n- ZERO MOUTH MOVEMENT: The lips must remain 100% stationary. The facial expression stays fixed as a natural smile or neutral look from image_0.png throughout the entire 6 seconds.\\n- FIXED POSE: The model remains in a natural standing position holding the phone, not turning her body.\\n\\nCAMERA CHOREOGRAPHY (The Only Movement):\\n- [0s-2s] The handheld camera slowly pushes in towards the mirror reflection to focus on the fabric texture and waistline detail.\\n- [2s-4s] A smooth, natural handheld pan down from the waist to the bottom of the garment (shorts/pants).\\n- [4s-6s] The camera gradually pulls back to the original framing, revealing the full look again.\\n\\nHANDHELD DYNAMICS:\\nThe only movement comes from the camera (phone in reflection). It must feature organic, slight micro-shakes and natural handheld drift to feel like a real person filming a quick fit check without speaking.",\n  "negative_prompt": "talking, mouth moving, lip-sync, whispering, smiling changes, teeth showing, body rotation, extra limbs, third arm, floating phone, robotic camera, static tripod, blurred face"\n}';
                parsed.zoomPrompt = '{\n  "template_name": "UGC_Mirror_ZoomPan_Reveal",\n  "video_duration": "6 seconds",\n  "aspect_ratio": "9:16",\n  "style_raw": "UGC, authentic mirror selfie, raw smartphone footage, natural home environment, dynamic camera movement",\n  "product_consistency": "STRICT PRODUCT LOCK: Maintain 100% visual fidelity of the outfit from image_0.png. No modifications to fabric, fit, or design.",\n  "video_prompt": "A dynamic handheld mirror selfie video of the woman in image_0.png, focusing on showcasing outfit details through camera movement.\\n\\nCAMERA & ACTION SEQUENCE (6s total):\\n\\n[0s - 3.0s: The Close-in & Pan Down]\\n- Start with a medium shot. The camera (holding smartphone) physically moves closer towards the mirror reflection.\\n- As it gets closer, the camera tilts smoothly downwards, starting focus on the chest/top area, scanning down past the waistline, and ending focused on the pants/shorts area.\\n- The movement should feel like a natural inspection of the fabric texture and fit.\\n\\n[3.0s - 6.0s: The Pull-back Reveal]\\n- Without cutting, the camera smoothly pulls back away from the mirror.\\n- The frame widens to reveal the full-body view of the woman standing naturally in the complete outfit, similar to the initial framing but now showing the whole look after seeing the details.\\n\\nHANDHELD DYNAMICS:\\nThe movements (push-in, tilt down, pull-back) must feel organic and handheld, not like a mechanical zoom lens or a robotic slider. Slight natural hand tremors and imperfect framing adjustments are essential for authenticity.",\n  "negative_prompt": "static shot, tripod stabilization, optical zoom lens effect, jerky camera movements, too fast, blurry details, breaking reflections"\n}';
            } else {
                parsed.walkPrompt = '{\n    "product_detected": "top",\n        "selected_case": "tiktok_seller_conversion_no_touch",\n            "movement_style": "slow natural vlog walk (continuous motion, no spin / no touch / identity-safe head turn)",\n                "video_prompt": "Use the same female model exactly as shown in Reference Image 1. Face, hairstyle, facial structure, skin tone, expression style, and hair accessories must match Reference Image 1 exactly. Use the background exactly as shown in Reference Image 1 without modification. The model is wearing the outfit exactly as shown in Reference Image 1.\\n\\nFraming: chest-up vertical 9:16 composition. Eye-level stabilized commercial tracking shot.\\n\\nLighting control: consistent soft frontal key light locked to the subject’s face at all times. The face must remain evenly illuminated throughout the entire clip regardless of camera pan. No harsh shadows under eyes. No dark patches across cheeks. Skin tone must appear bright, clean, and naturally radiant. Balanced exposure on face with soft highlight retention and smooth shadow roll-off. Background exposure remains natural and slightly softer than subject priority.\\n\\nScene action: The model performs a slow, natural TikTok-style continuous stroll toward the camera. Movement remains fluid from start to finish with no full stop and no static posing. She takes small relaxed steps forward while maintaining consistent rhythm. Arms swing naturally. Hands remain relaxed at her sides with loose fingers, never touching, holding, adjusting, or interacting with the outfit. No pocket posing. No fabric contact.\\n\\nCamera movement: dynamic lateral tracking pan with controlled parallax. The camera glides smoothly from left to right while simultaneously matching the model’s forward walking speed. The model remains perfectly centered in frame at all times, acting as the stable focal point. The outfit stays locked in the middle of the composition.\\n\\nParallax effect: background shifts visibly from left to right while the subject stays centered and stable, creating depth and premium fashion advertisement energy. No orbit. No circular movement. No arc spin. No vertical tilt. No zoom. Strict horizontal lateral glide only.\\n\\nMid-sequence, she performs a subtle micro weight shift while still walking, maintaining uninterrupted motion. Head movement is identity-safe: a gentle turn within 30–45 degrees maximum while walking, both eyes visible at all times. She reconnects eye contact naturally without stopping. No extreme angles. No spinning. No back view. No side-profile longer than one second.\\n\\nFabric selling through motion only: consistent walking bounce, subtle airflow response, slight rhythmic movement from step cadence. The structure, fit, and flow of the outfit are revealed purely through uninterrupted natural motion.\\n\\nEnding: lateral camera motion gradually softens but never fully stops. The model continues gentle forward motion until cut. No freeze. No static frame. No exit frame.\\n\\nMicro realism boost: subtle breathing movement in shoulders and chest, natural blink timing, gentle hair drift with motion, slight imperfect human rhythm in steps, smooth cinematic glide with minimal organic stabilization.",\n                    "audio_enabled": false,\n                        "audio_prompt": "silent",\n                            "audio_negative_prompt": "spinning, twirling, back-view, side-profile, touching outfit, adjusting clothes, speaking, music, morphing, orbit camera, circular camera movement, zooming, harsh shadows on face, underexposed face",\n                                "consistency_mode": "strict_character_lock_high_fidelity",\n                                    "camera_movement": "cinematic_lateral_tracking_pan_locked_center",\n                                        "style_raw": "natural lighting with locked frontal key light, bright clean skin tone, soft diffused highlights, premium fashion advertisement energy, realistic human movement, strong parallax depth",\n                                            "aspect_ratio": "9:16"\n}';
                parsed.zoomPrompt = '{\n    "product_detected": "top_or_two_piece_set",\n        "selected_case": "hard_product_lock_natural_lifestyle_master",\n            "movement_style": "short walk then natural relaxed stance",\n                "video_duration": "6 seconds",\n                    "video_prompt": "STRICT PRODUCT LOCK:\\nThe outfit must remain 100% identical to Reference Image 1.\\nNo redesign.\\nNo reinterpretation.\\nNo modification of garment structure.\\nNo change in fit, length, waistline, stitching, fabric pattern, sleeve length, shorts cut, waistband structure, or silhouette.\\nThe exact same garment proportions and construction must be preserved.\\nDo not add elastic waist if not present.\\nDo not tighten or loosen fit.\\nDo not alter print scale or placement.\\nThe system must animate the existing garment only and must not generate a new garment version.\\nPixel-level consistency with Reference Image 1 is required.\\n\\nSCENE LOCK:\\nBackground must remain exactly the same as the reference image.\\nDo not modify environment, lighting direction, time of day, or location context.\\n\\nSEQUENCE STRUCTURE (6 seconds total):\\n0.0–1.0s: The model takes one natural step forward and gradually slows down.\\nShe transitions into a relaxed stance without abrupt stopping.\\n\\nNATURAL LIFESTYLE BODY BEHAVIOR:\\nShe is not posing for a photoshoot.\\nShe is simply standing casually as if someone nearby is filming her naturally.\\n\\nBefore settling, she makes a small natural balance adjustment.\\nWeight shifts subtly and unconsciously, not exaggerated.\\nShoulders must not be perfectly level.\\nKnees relaxed.\\nHips neutral without intentional emphasis.\\n\\nArms must not be locked.\\nIf one hand is in a pocket, the other arm remains relaxed and loose.\\nIf she touches her hair, it must feel like a real small adjustment, not a styled pose.\\n\\nAvoid symmetrical straight posture.\\nAvoid dramatic fashion stance.\\nAvoid runway energy.\\n\\nAllow micro-transitions:\\nsubtle breathing movement,\\ntiny posture correction,\\nslight imperfect timing before settling,\\nnatural eye movement with brief soft glance.\\n\\nShe must feel alive and present, not frozen.\\n\\nCAMERA CHOREOGRAPHY:\\n1.0–2.5s: Natural close-in toward upper torso fabric to reveal visible weave texture and stitching detail. Not aggressive macro.\\n2.5–3.5s: Smooth vertical pan downward from chest level to waist level only.\\n3.5–6.0s: Smooth gradual pull-back revealing upper body and face framing.\\n\\nFraming must not go below waist level during downward phase.\\n\\nStrict restrictions:\\nNo garment redesign.\\nNo waistband modification.\\nNo silhouette alteration.\\nNo lifting hem.\\nNo pulling fabric upward.\\nNo exaggerated pose.\\nNo stiff frozen posture.\\nNo spinning.\\n\\nMicro realism boost:\\nvisible textile weave clarity,\\nnatural fabric micro-folds,\\nsubtle breathing movement,\\nslight handheld camera drift like casual smartphone filming,\\nrelaxed human posture dynamics.",\n                        "audio_enabled": false,\n                            "audio_prompt": "silent",\n                                "audio_negative_prompt": "garment redesign, altered waistband, modified silhouette, fabric pattern change, elastic waist modification, lifting hem, pulling fabric upward, exaggerated pose, runway stance, stiff posture, below waist framing during downward phase, spinning, morphing",\n                                    "consistency_mode": "strict_character_lock_high_fidelity",\n                                        "camera_movement": "close_in_then_pan_to_waist_then_pullback",\n                                            "style_raw": "natural lifestyle realism with hard product lock",\n                                                "aspect_ratio": "9:16"\n}';
            }

            // Format image prompt nicely if it came back as an object
            if (typeof parsed.imagePrompt === 'object' && parsed.imagePrompt !== null) {
                parsed.imagePrompt = JSON.stringify(parsed.imagePrompt, null, 2);
            }

            setResults(parsed);
        } catch (e: unknown) {
            alert('Error: ' + (e as Error).message);
        } finally {
            setIsLoading(false);
        }
    }

    const outputBlocks = results
        ? [
            { key: 'imagePrompt', label: '🖼️ Image Prompt (นิ่ง)', value: results.imagePrompt },
            { key: 'walkPrompt', label: '🚶 Walk Video Prompt', value: results.walkPrompt },
            { key: 'zoomPrompt', label: '🔍 Zoom/Detail Prompt', value: results.zoomPrompt },
        ]
        : [];

    return (
        <div className="min-h-screen pt-14 flex flex-col">
            {/* Toolbar */}
            <div className="border-b border-white/10 px-4 py-3 flex flex-wrap gap-3 items-end bg-black/20 backdrop-blur">
                <div className="flex flex-col gap-1">
                    <label className="text-xs text-white/40">บทบาท (Fashion Persona)</label>
                    <select
                        value={activeFashionPersona}
                        onChange={(e) => setActiveFashionPersona(e.target.value)}
                        className="text-sm bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-pink-400 min-w-[200px]"
                    >
                        {personaNames.map((name) => (
                            <option key={name} value={name} className="bg-gray-900">{name}</option>
                        ))}
                        {!activeFashionPersona && (
                            <option value="" className="bg-gray-900">-- เลือกบทบาท --</option>
                        )}
                    </select>
                </div>

                <button
                    onClick={handleGenerate}
                    disabled={isLoading || !context.trim()}
                    className="px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
                >
                    {isLoading ? (
                        <><span className="animate-spin inline-block mr-1">⏳</span> กำลังสร้าง...</>
                    ) : '✨ สร้าง Prompt'}
                </button>
            </div>

            {/* Main layout */}
            <div className="flex-1 flex flex-col md:flex-row divide-x divide-white/10">
                {/* Left — Form */}
                <div className="md:w-2/5 p-4 flex flex-col gap-4">

                    {/* Image Uploads */}
                    <div className="flex flex-col gap-4">
                        {/* Product Image */}
                        <div className="flex flex-col gap-1 relative">
                            <label className="text-xs text-white/50 uppercase tracking-wide">ภาพสินค้า / Reference 1 *</label>
                            <div
                                className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center transition-colors cursor-pointer min-h-[160px] ${productImageDataUrl ? 'border-pink-500/50 bg-pink-900/10' : 'border-white/20 bg-white/5 hover:border-pink-400/50'}`}
                                onClick={() => productInputRef.current?.click()}
                            >
                                {productImageDataUrl ? (
                                    <div className="relative w-full h-full flex items-center justify-center group">
                                        <img src={productImageDataUrl} alt="Product" className="max-h-[120px] object-contain rounded-lg" />
                                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                                            <span className="text-white text-xs">คลิกเพื่อเปลี่ยนรูป</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <div className="text-3xl">👗</div>
                                        <p className="text-sm text-white/60 font-medium">ภาพสินค้า / Reference 1</p>
                                        <p className="text-xs text-white/40">ลากวาง หรือ คลิกเพื่ออัปโหลด</p>
                                    </div>
                                )}
                            </div>
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                ref={productInputRef}
                                onChange={(e) => handleFileChange(e, setProductImage)}
                            />
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="หรือวาง URL รูปภาพสินค้า"
                                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/25 focus:outline-none focus:border-pink-400"
                                    onBlur={(e) => e.target.value && handlePasteUrl(e.target.value, setProductImage)}
                                    title="วาง URL แล้วคลิกที่อื่นเพื่อโหลดรูป"
                                />
                                {productImageDataUrl && (
                                    <button
                                        onClick={() => setProductImage(null)}
                                        className="px-3 py-1.5 bg-red-500/20 text-red-300 hover:bg-red-500/30 rounded-lg text-xs transition-colors"
                                    >
                                        ลบ
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Model Image */}
                        <div className="flex flex-col gap-1 relative">
                            <label className="text-xs text-white/50 uppercase tracking-wide">หน้าตานางแบบ / Reference 2 *</label>
                            <div
                                className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center transition-colors cursor-pointer min-h-[160px] ${modelImageDataUrl ? 'border-pink-500/50 bg-pink-900/10' : 'border-white/20 bg-white/5 hover:border-pink-400/50'}`}
                                onClick={() => modelInputRef.current?.click()}
                            >
                                {modelImageDataUrl ? (
                                    <div className="relative w-full h-full flex items-center justify-center group">
                                        <img src={modelImageDataUrl} alt="Model" className="max-h-[120px] object-contain rounded-lg" />
                                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                                            <span className="text-white text-xs">คลิกเพื่อเปลี่ยนรูป</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <div className="text-3xl">🧑</div>
                                        <p className="text-sm text-white/60 font-medium">หน้าตานางแบบ / Reference 2</p>
                                        <p className="text-xs text-white/40">ลากวาง หรือ คลิกเพื่ออัปโหลด</p>
                                    </div>
                                )}
                            </div>
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                ref={modelInputRef}
                                onChange={(e) => handleFileChange(e, setModelImage)}
                            />
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="หรือวาง URL รููปภาพนางแบบ"
                                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/25 focus:outline-none focus:border-pink-400"
                                    onBlur={(e) => e.target.value && handlePasteUrl(e.target.value, setModelImage)}
                                    title="วาง URL แล้วคลิกที่อื่นเพื่อโหลดรูป"
                                />
                                {modelImageDataUrl && (
                                    <button
                                        onClick={() => setModelImage(null)}
                                        className="px-3 py-1.5 bg-red-500/20 text-red-300 hover:bg-red-500/30 rounded-lg text-xs transition-colors"
                                    >
                                        ลบ
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1 pt-2">
                        <label className="text-xs text-white/50 uppercase tracking-wide">บริบทสินค้า (Context) *</label>
                        <div className="flex flex-wrap gap-2 mb-2">
                            {CONTEXT_LABELS.map((label) => (
                                <button
                                    key={label}
                                    onClick={() => setContext(label)}
                                    className={`text-xs px-3 py-1 rounded-full border transition-colors ${context === label
                                        ? 'bg-pink-600/40 border-pink-500/60 text-pink-200'
                                        : 'bg-white/5 border-white/15 text-white/50 hover:border-pink-400/50 hover:text-white/80'
                                        }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <input
                            type="text"
                            value={context}
                            onChange={(e) => setContext(e.target.value)}
                            placeholder="หรือพิมพ์เอง เช่น ชุดเซ็ตกางเกงขาสั้น สีพีช"
                            className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-pink-400 transition-colors"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs text-white/50 uppercase tracking-wide">สถานที่ (Location)</label>
                        <input
                            type="text"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="Default: Mountain view cafe balcony"
                            className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-pink-400 transition-colors"
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label className="text-xs text-white/50 uppercase tracking-wide">หมายเหตุเพิ่มเติม</label>
                        <textarea
                            value={extraNote}
                            onChange={(e) => setExtraNote(e.target.value)}
                            placeholder="เช่น เน้นโชว์ลาย, ขอท่า X, ใส่ accessories..."
                            rows={4}
                            className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 resize-none focus:outline-none focus:border-pink-400 transition-colors"
                        />
                    </div>

                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white/40 space-y-1">
                        <p className="font-semibold text-white/60">💡 วิธีใช้งาน</p>
                        <p>• ระบบจะสร้าง Prompt 3 ชุด: ภาพนิ่ง, Walk Video, Zoom Video</p>
                        <p>• ใช้ Nano Banana 2 / Kie.ai / Runway สำหรับ Image</p>
                        <p>• ใช้ Kling / Wan / Runway สำหรับ Video Prompt</p>
                        <p>• เพิ่ม Persona ของตัวเองได้ใน AI Assistant</p>
                    </div>
                </div>

                {/* Right — Output */}
                <div className="md:flex-1 p-4 flex flex-col gap-4">
                    {outputBlocks.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center text-white/30 space-y-3">
                            <div className="text-5xl">👗</div>
                            <p className="text-sm">เลือกบทบาทและระบุสินค้า แล้วกด &ldquo;สร้าง Prompt&rdquo;</p>
                        </div>
                    ) : (
                        outputBlocks.map((block) => (
                            <div key={block.key} className="flex flex-col gap-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-white/70">{block.label}</label>
                                    <button
                                        onClick={() => copy(block.key, block.value)}
                                        className="text-xs px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-colors"
                                    >
                                        {copiedKey === block.key ? '✅ Copied!' : '📋 Copy'}
                                    </button>
                                </div>
                                <textarea
                                    readOnly
                                    value={block.value}
                                    rows={7}
                                    className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white/70 font-mono resize-none focus:outline-none"
                                />
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
