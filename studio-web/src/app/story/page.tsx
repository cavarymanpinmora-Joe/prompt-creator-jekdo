'use client';

import { useState } from 'react';
import { usePersonaStore, useStoryEngineStore, useSettingsStore } from '@/lib/store';
import { callAI } from '@/lib/api';

const LENGTH_MAP: Record<string, { min: number; max: number; label: string }> = {
    '5-8': { min: 2500, max: 4000, label: '5-8 นาที' },
    '8-10': { min: 4000, max: 5000, label: '8-10 นาที' },
    '10-13': { min: 5000, max: 6500, label: '10-13 นาที' },
    '13-16': { min: 6500, max: 8000, label: '13-16 นาที' },
    '16-20': { min: 8000, max: 10000, label: '16-20 นาที' },
    '20-30': { min: 12000, max: 15000, label: '20-30 นาที' },
    'custom': { min: 0, max: 0, label: 'กำหนดเอง' },
};

export default function StoryPage() {
    const {
        storyPersonas, activeStoryPersona, setActiveStoryPersona,
        packagingPersonas, activePackagingIndex, setActivePackagingIndex,
    } = usePersonaStore();

    const {
        topicInput, setTopicInput,
        lengthKey, setLengthKey,
        customLength, setCustomLength,
        storyResult, setStoryResult,
        packagingResult, setPackagingResult,
    } = useStoryEngineStore();

    const [isGeneratingStory, setIsGeneratingStory] = useState(false);
    const [isGeneratingPkg, setIsGeneratingPkg] = useState(false);
    const [activeTab, setActiveTab] = useState<'story' | 'packaging'>('story');
    const [copied, setCopied] = useState(false);

    const personaNames = Object.keys(storyPersonas);
    const persona = storyPersonas[activeStoryPersona];

    // Build length instruction
    function getLengthInstruction() {
        if (lengthKey === 'custom') return customLength ? `ความยาวที่ต้องการ: ${customLength}` : '';
        const len = LENGTH_MAP[lengthKey];
        return len ? `ความยาวที่ต้องการ: ${len.label} (ประมาณ ${len.min.toLocaleString()}-${len.max.toLocaleString()} ตัวอักษร)` : '';
    }

    async function handleGenerateStory() {
        if (!persona) return alert('กรุณาเลือกบทบาทก่อน');
        if (!topicInput.trim()) return alert('กรุณาพิมพ์หัวข้อ/เนื้อหาที่ต้องการ');

        const { geminiApiKey, openaiApiKey, aiProvider } = useSettingsStore.getState();
        const apiKey = aiProvider === 'openai' ? openaiApiKey : geminiApiKey;
        if (!apiKey) return alert('กรุณาตั้งค่า API Key ใน Settings');

        setIsGeneratingStory(true);
        try {
            const prompt = `[SYSTEM INSTRUCTION]\n${persona.storytellerPrompt}\n\n[REQUIREMENT]\n${getLengthInstruction()}\n\n[USER REQUEST]\n${topicInput.trim()}`;
            const result = await callAI(prompt);
            setStoryResult(result);
            setActiveTab('story');
        } catch (e: unknown) {
            alert('Error: ' + (e as Error).message);
        } finally {
            setIsGeneratingStory(false);
        }
    }

    async function handleGeneratePkg() {
        if (!storyResult) return alert('กรุณาสร้างบทก่อน');
        const pkgPersona = packagingPersonas[activePackagingIndex];
        if (!pkgPersona) return alert('กรุณาเลือก Packaging Persona');

        const { geminiApiKey, openaiApiKey, aiProvider } = useSettingsStore.getState();
        const apiKey = aiProvider === 'openai' ? openaiApiKey : geminiApiKey;
        if (!apiKey) return alert('กรุณาตั้งค่า API Key ใน Settings');

        setIsGeneratingPkg(true);
        try {
            const prompt = `[SYSTEM INSTRUCTION]\n${pkgPersona.system}\n\n[SCRIPT]\n${storyResult}`;
            const result = await callAI(prompt);
            setPackagingResult(result);
            setActiveTab('packaging');
        } catch (e: unknown) {
            alert('Error: ' + (e as Error).message);
        } finally {
            setIsGeneratingPkg(false);
        }
    }

    function copyResult() {
        const text = activeTab === 'story' ? storyResult : packagingResult;
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    return (
        <div className="min-h-screen pt-14 flex flex-col">
            {/* Toolbar */}
            <div className="border-b border-white/10 px-4 py-3 flex flex-wrap gap-3 items-end bg-black/20 backdrop-blur">
                <div className="flex flex-col gap-1">
                    <label className="text-xs text-white/40">บทบาท (Story Persona)</label>
                    <select
                        value={activeStoryPersona}
                        onChange={(e) => setActiveStoryPersona(e.target.value)}
                        className="text-sm bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-purple-400 min-w-[180px]"
                    >
                        <option value="" className="bg-gray-900">-- เลือกบทบาท --</option>
                        {personaNames.map((name) => (
                            <option key={name} value={name} className="bg-gray-900">{name}</option>
                        ))}
                    </select>
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-xs text-white/40">ความยาว</label>
                    <div className="flex gap-2">
                        <select
                            value={lengthKey}
                            onChange={(e) => setLengthKey(e.target.value)}
                            className="text-sm bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-purple-400"
                        >
                            {Object.entries(LENGTH_MAP).map(([key, v]) => (
                                <option key={key} value={key} className="bg-gray-900">{v.label}</option>
                            ))}
                        </select>
                        {lengthKey === 'custom' && (
                            <input
                                type="text"
                                value={customLength}
                                onChange={(e) => setCustomLength(e.target.value)}
                                placeholder="เช่น 25 นาที"
                                className="text-sm bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-purple-400 w-32"
                            />
                        )}
                    </div>
                </div>

                <button
                    onClick={handleGenerateStory}
                    disabled={isGeneratingStory || !activeStoryPersona || !topicInput.trim()}
                    className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
                >
                    {isGeneratingStory ? (
                        <><span className="animate-spin inline-block mr-1">⏳</span> กำลังสร้าง...</>
                    ) : '✍️ สร้างบท'}
                </button>
            </div>

            {/* Main area */}
            <div className="flex-1 flex flex-col md:flex-row gap-0 divide-x divide-white/10">
                {/* Left — Input */}
                <div className="md:w-2/5 flex flex-col gap-3 p-4">
                    <label className="text-xs text-white/40 uppercase tracking-wide">หัวข้อ / เนื้อหาที่ต้องการ</label>
                    <textarea
                        value={topicInput}
                        onChange={(e) => setTopicInput(e.target.value)}
                        placeholder="พิมพ์หัวข้อหรือคำอธิบายที่ต้องการให้ AI เขียนบท..."
                        rows={12}
                        className="flex-1 bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-white/25 resize-none focus:outline-none focus:border-purple-400 transition-colors leading-relaxed"
                    />
                </div>

                {/* Right — Output */}
                <div className="md:flex-1 flex flex-col">
                    {/* Tabs */}
                    <div className="flex border-b border-white/10">
                        <button
                            onClick={() => setActiveTab('story')}
                            className={`px-5 py-3 text-sm font-medium transition-colors ${activeTab === 'story' ? 'text-white border-b-2 border-purple-400' : 'text-white/40 hover:text-white/70'}`}
                        >
                            🎙️ บทพูด {storyResult && <span className="ml-1 text-xs text-green-400">✓</span>}
                        </button>
                        <button
                            onClick={() => setActiveTab('packaging')}
                            className={`px-5 py-3 text-sm font-medium transition-colors ${activeTab === 'packaging' ? 'text-white border-b-2 border-violet-400' : 'text-white/40 hover:text-white/70'}`}
                        >
                            📦 Packaging {packagingResult && <span className="ml-1 text-xs text-green-400">✓</span>}
                        </button>

                        {(storyResult || packagingResult) && (
                            <button
                                onClick={copyResult}
                                className="ml-auto mr-3 self-center text-xs px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-colors"
                            >
                                {copied ? '✅ Copied!' : '📋 Copy'}
                            </button>
                        )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 p-4">
                        {activeTab === 'story' ? (
                            storyResult ? (
                                <textarea
                                    value={storyResult}
                                    onChange={(e) => setStoryResult(e.target.value)}
                                    className="w-full h-full bg-transparent text-sm text-white/80 resize-none focus:outline-none leading-relaxed font-mono"
                                />
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-center text-white/30 space-y-3">
                                    <div className="text-4xl">🎙️</div>
                                    <p className="text-sm">เลือกบทบาทและพิมพ์หัวข้อ แล้วกด &ldquo;สร้างบท&rdquo;</p>
                                    {personaNames.length === 0 && (
                                        <p className="text-xs text-yellow-400/60 mt-2">
                                            ⚠️ ยังไม่มี Story Persona — สร้างได้ใน AI Assistant (System Factory)
                                        </p>
                                    )}
                                </div>
                            )
                        ) : (
                            // Packaging tab
                            <div className="h-full flex flex-col gap-3">
                                {storyResult && (
                                    <div className="flex gap-2 items-center">
                                        <select
                                            value={activePackagingIndex}
                                            onChange={(e) => setActivePackagingIndex(Number(e.target.value))}
                                            className="text-sm bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-violet-400 flex-1"
                                        >
                                            <option value={-1} className="bg-gray-900">-- เลือก Packaging Persona --</option>
                                            {packagingPersonas.map((p, i) => (
                                                <option key={i} value={i} className="bg-gray-900">{p.name}</option>
                                            ))}
                                        </select>
                                        <button
                                            onClick={handleGeneratePkg}
                                            disabled={isGeneratingPkg || activePackagingIndex < 0}
                                            className="px-4 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white font-semibold text-sm transition-colors"
                                        >
                                            {isGeneratingPkg ? '⏳' : '📦 Generate'}
                                        </button>
                                    </div>
                                )}
                                {packagingResult ? (
                                    <textarea
                                        value={packagingResult}
                                        onChange={(e) => setPackagingResult(e.target.value)}
                                        className="flex-1 bg-transparent text-sm text-white/80 resize-none focus:outline-none leading-relaxed font-mono"
                                    />
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center text-center text-white/30 space-y-2">
                                        <div className="text-4xl">📦</div>
                                        <p className="text-sm">
                                            {storyResult ? 'เลือก Packaging Persona และกด Generate' : 'สร้างบทพูดก่อน แล้ว Packaging จะพร้อมใช้'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
