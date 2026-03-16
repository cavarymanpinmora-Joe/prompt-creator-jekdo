'use client';

import { useState } from 'react';
import { usePersonaStore, useSettingsStore } from '@/lib/store';
import { callAI } from '@/lib/api';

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

    // Form inputs
    const [context, setContext] = useState('');
    const [location, setLocation] = useState('');
    const [extraNote, setExtraNote] = useState('');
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
            const rawResult = await callAI(prompt);
            const jsonMatch = rawResult.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error('AI ไม่ได้ตอบเป็น JSON');
            const parsed = JSON.parse(jsonMatch[0]);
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
                    <div className="flex flex-col gap-1">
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
