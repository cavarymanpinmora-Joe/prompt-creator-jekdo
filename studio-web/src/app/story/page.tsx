'use client';

import { useState } from 'react';
import { usePersonaStore, useStoryEngineStore, useSettingsStore, StoryPersonaData, PackagingPersona } from '@/lib/store';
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

// ─── Persona Form Modal ──────────────────────────────────────────────────────

interface PersonaFormProps {
    initial?: { name: string; data: StoryPersonaData };
    onSave: (name: string, data: StoryPersonaData) => void;
    onClose: () => void;
    existingNames: string[];
}

function PersonaForm({ initial, onSave, onClose, existingNames }: PersonaFormProps) {
    const [name, setName] = useState(initial?.name ?? '');
    const [storyRole, setStoryRole] = useState(initial?.data.storyRole ?? '');
    const [storytellerPrompt, setStoryteller] = useState(initial?.data.storytellerPrompt ?? '');
    const [err, setErr] = useState('');

    function save() {
        const n = name.trim();
        if (!n) return setErr('กรุณาใส่ชื่อบทบาท');
        if (!storyRole.trim()) return setErr('กรุณาใส่ Story Role (Box 1)');
        if (!initial && existingNames.includes(n)) return setErr('ชื่อนี้มีอยู่แล้ว');
        onSave(n, { storyRole: storyRole.trim(), storytellerPrompt: storytellerPrompt.trim() });
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl bg-[#0d0d1f] border border-white/15 rounded-2xl p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between">
                    <h2 className="font-bold text-white text-base">
                        {initial ? '✏️ แก้ไขบทบาท' : '➕ เพิ่มบทบาทใหม่'} (Story Persona)
                    </h2>
                    <button onClick={onClose} className="text-white/40 hover:text-white/80 transition-colors text-xl leading-none">×</button>
                </div>

                {err && <p className="text-red-400 text-sm">{err}</p>}

                <div className="flex flex-col gap-1">
                    <label className="text-xs text-white/50 uppercase tracking-wide">ชื่อบทบาท *</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="เช่น Podcast พัฒนาตัวเอง"
                        disabled={!!initial}
                        className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-purple-400 disabled:opacity-50"
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-xs text-white/50 uppercase tracking-wide">Story Role Prompt (Box 1) *</label>
                    <p className="text-xs text-white/30">System prompt สำหรับ AI สร้างบทพูด copy มาจาก System Factory กล่องที่ 1 ได้เลย</p>
                    <textarea
                        value={storyRole}
                        onChange={(e) => setStoryRole(e.target.value)}
                        rows={8}
                        placeholder="[Role & Persona]\nคุณคือ..."
                        className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-white/20 font-mono resize-none focus:outline-none focus:border-purple-400"
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-xs text-white/50 uppercase tracking-wide">Storyteller Prompt เพิ่มเติม (ไม่บังคับ)</label>
                    <textarea
                        value={storytellerPrompt}
                        onChange={(e) => setStoryteller(e.target.value)}
                        rows={4}
                        placeholder="รายละเอียดเพิ่ม เช่น สไตล์การเล่า ton of voice..."
                        className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-white/20 font-mono resize-none focus:outline-none focus:border-purple-400"
                    />
                </div>

                <div className="flex gap-3 mt-2">
                    <button onClick={onClose} className="flex-1 py-2 rounded-xl text-sm text-white/60 border border-white/15 hover:bg-white/5 transition-colors">ยกเลิก</button>
                    <button onClick={save} className="flex-[2] py-2 rounded-xl text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 transition-colors">บันทึกบทบาท</button>
                </div>
            </div>
        </div>
    );
}

// ─── Packaging Persona Form Modal ─────────────────────────────────────────────

interface PackagingPersonaFormProps {
    initial?: { index: number; data: PackagingPersona };
    onSave: (index: number, data: PackagingPersona) => void;
    onClose: () => void;
}

function PackagingPersonaForm({ initial, onSave, onClose }: PackagingPersonaFormProps) {
    const [name, setName] = useState(initial?.data.name ?? '');
    const [system, setSystem] = useState(initial?.data.system ?? '');
    const [err, setErr] = useState('');

    function save() {
        const n = name.trim();
        if (!n) return setErr('กรุณาใส่ชื่อบทบาท');
        if (!system.trim()) return setErr('กรุณาใส่ System Prompt');
        onSave(initial?.index ?? -1, { name: n, system: system.trim() });
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl bg-[#0d0d1f] border border-white/15 rounded-2xl p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between">
                    <h2 className="font-bold text-white text-base">
                        {initial ? '✏️ แก้ไขบทบาท' : '➕ เพิ่มบทบาทใหม่'} (Packaging Persona)
                    </h2>
                    <button onClick={onClose} className="text-white/40 hover:text-white/80 transition-colors text-xl leading-none">×</button>
                </div>

                {err && <p className="text-red-400 text-sm">{err}</p>}

                <div className="flex flex-col gap-1">
                    <label className="text-xs text-white/50 uppercase tracking-wide">ชื่อบทบาท *</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="เช่น Packaging Standard, Packaging Short Clip"
                        className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-violet-400"
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-xs text-white/50 uppercase tracking-wide">System Prompt (Box 3) *</label>
                    <p className="text-xs text-white/30">System prompt สำหรับ AI สร้าง Packaging — copy มาจาก System Factory กล่องที่ 3 ได้เลย</p>
                    <textarea
                        value={system}
                        onChange={(e) => setSystem(e.target.value)}
                        rows={12}
                        placeholder="[Role: Packaging Persona สำหรับช่อง ...]&#10;คุณคือผู้เชี่ยวชาญด้าน YouTube Algorithm..."
                        className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-white/20 font-mono resize-none focus:outline-none focus:border-violet-400"
                    />
                </div>

                <div className="flex gap-3 mt-2">
                    <button onClick={onClose} className="flex-1 py-2 rounded-xl text-sm text-white/60 border border-white/15 hover:bg-white/5 transition-colors">ยกเลิก</button>
                    <button onClick={save} className="flex-[2] py-2 rounded-xl text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 transition-colors">บันทึกบทบาท</button>
                </div>
            </div>
        </div>
    );
}



// ─── Main Page ───────────────────────────────────────────────────────────────

export default function StoryPage() {
    const {
        storyPersonas, activeStoryPersona, setActiveStoryPersona,
        upsertStoryPersona, deleteStoryPersona,
        packagingPersonas, activePackagingIndex, setActivePackagingIndex,
        upsertPackagingPersona, deletePackagingPersona,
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

    // Story persona manager state
    const [showForm, setShowForm] = useState(false);
    const [editTarget, setEditTarget] = useState<string | null>(null);
    const [showPersonaPanel, setShowPersonaPanel] = useState(false);

    // Packaging persona manager state
    const [showPkgForm, setShowPkgForm] = useState(false);
    const [pkgEditTarget, setPkgEditTarget] = useState<number | null>(null);

    const personaNames = Object.keys(storyPersonas);
    const persona = storyPersonas[activeStoryPersona];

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
            const prompt = `[SYSTEM INSTRUCTION]\n${persona.storyRole}\n\n[REQUIREMENT]\n${getLengthInstruction()}\n\n[USER REQUEST]\n${topicInput.trim()}`;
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

    function handleSavePersona(name: string, data: StoryPersonaData) {
        upsertStoryPersona(name, data);
        setActiveStoryPersona(name);
        setShowForm(false);
        setEditTarget(null);
    }

    function handleDeletePersona(name: string) {
        if (!confirm(`ลบบทบาท "${name}" ออกหรือไม่?`)) return;
        deleteStoryPersona(name);
        if (activeStoryPersona === name) setActiveStoryPersona('');
    }

    function handleSavePkgPersona(index: number, data: PackagingPersona) {
        upsertPackagingPersona(index, data);
        // select the newly added/edited persona
        if (index < 0) {
            setActivePackagingIndex(packagingPersonas.length); // new item pushed to end
        }
        setShowPkgForm(false);
        setPkgEditTarget(null);
    }

    function handleDeletePkgPersona(index: number) {
        const name = packagingPersonas[index]?.name ?? '';
        if (!confirm(`ลบบทบาท "${name}" ออกหรือไม่?`)) return;
        deletePackagingPersona(index);
        if (activePackagingIndex === index) setActivePackagingIndex(-1);
    }

    const editPersonaData = editTarget ? { name: editTarget, data: storyPersonas[editTarget] } : undefined;

    return (
        <div className="flex flex-col h-screen">
            {/* Toolbar */}
            <div className="border-b border-white/10 px-4 py-2.5 flex flex-wrap gap-3 items-center bg-black/20 backdrop-blur shrink-0">
                {/* Persona selector + manage */}
                <div className="flex items-center gap-2">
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

                    {/* Add / Edit / Delete buttons */}
                    <button
                        onClick={() => { setEditTarget(null); setShowForm(true); }}
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 text-purple-300 border border-purple-500/40 transition-colors"
                        title="เพิ่มบทบาท"
                    >➕</button>
                    {activeStoryPersona && (
                        <>
                            <button
                                onClick={() => { setEditTarget(activeStoryPersona); setShowForm(true); }}
                                className="text-xs px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/60 border border-white/15 transition-colors"
                                title="แก้ไขบทบาทนี้"
                            >✏️</button>
                            <button
                                onClick={() => handleDeletePersona(activeStoryPersona)}
                                className="text-xs px-2.5 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-300 border border-red-500/30 transition-colors"
                                title="ลบบทบาทนี้"
                            >🗑️</button>
                        </>
                    )}
                </div>

                {/* Length selector */}
                <div className="flex items-center gap-2">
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
                            className="text-sm bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-purple-400 w-28"
                        />
                    )}
                </div>

                <button
                    onClick={handleGenerateStory}
                    disabled={isGeneratingStory || !activeStoryPersona || !topicInput.trim()}
                    className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors ml-auto"
                >
                    {isGeneratingStory ? <><span className="animate-spin inline-block mr-1">⏳</span> กำลังสร้าง...</> : '✍️ สร้างบท'}
                </button>
            </div>

            {/* Main */}
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden divide-x divide-white/10">
                {/* Left — Topic input */}
                <div className="md:w-2/5 flex flex-col gap-3 p-4 overflow-y-auto">
                    <label className="text-xs text-white/40 uppercase tracking-wide">หัวข้อ / เนื้อหาที่ต้องการ</label>
                    <textarea
                        value={topicInput}
                        onChange={(e) => setTopicInput(e.target.value)}
                        placeholder="พิมพ์หัวข้อหรือคำอธิบายที่ต้องการให้ AI เขียนบท..."
                        className="flex-1 min-h-[300px] bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-white/25 resize-none focus:outline-none focus:border-purple-400 transition-colors leading-relaxed"
                    />

                    {/* Hint about persona */}
                    {personaNames.length === 0 && (
                        <div className="text-xs text-yellow-400/70 bg-yellow-400/10 border border-yellow-400/20 rounded-xl p-3">
                            ⚠️ ยังไม่มีบทบาท — กด <strong>➕</strong> เพื่อสร้างบทบาทใหม่ หรือ copy prompt จาก System Factory
                        </div>
                    )}
                </div>

                {/* Right — Output */}
                <div className="md:flex-1 flex flex-col overflow-hidden">
                    {/* Tabs */}
                    <div className="flex border-b border-white/10 shrink-0">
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

                    {/* Tab content */}
                    <div className="flex-1 p-4 overflow-y-auto">
                        {activeTab === 'story' ? (
                            storyResult ? (
                                <textarea
                                    value={storyResult}
                                    onChange={(e) => setStoryResult(e.target.value)}
                                    className="w-full h-full min-h-[400px] bg-transparent text-sm text-white/80 resize-none focus:outline-none leading-relaxed font-mono"
                                />
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-center text-white/30 space-y-3">
                                    <div className="text-4xl">🎙️</div>
                                    <p className="text-sm">เลือกบทบาทและพิมพ์หัวข้อ แล้วกด &ldquo;สร้างบท&rdquo;</p>
                                </div>
                            )
                        ) : (
                            <div className="h-full flex flex-col gap-3">
                                {storyResult && (
                                    <div className="flex gap-2 items-center shrink-0 flex-wrap">
                                        {/* Packaging Persona selector + CRUD */}
                                        <select
                                            value={activePackagingIndex}
                                            onChange={(e) => setActivePackagingIndex(Number(e.target.value))}
                                            className="text-sm bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-violet-400 flex-1 min-w-[160px]"
                                        >
                                            <option value={-1} className="bg-gray-900">-- เลือก Packaging Persona --</option>
                                            {packagingPersonas.map((p, i) => (
                                                <option key={i} value={i} className="bg-gray-900">{p.name}</option>
                                            ))}
                                        </select>

                                        {/* Add button */}
                                        <button
                                            onClick={() => { setPkgEditTarget(null); setShowPkgForm(true); }}
                                            className="text-xs px-2.5 py-1.5 rounded-lg bg-violet-600/30 hover:bg-violet-600/50 text-violet-300 border border-violet-500/40 transition-colors"
                                            title="เพิ่ม Packaging Persona"
                                        >➕</button>

                                        {/* Edit + Delete (only when one is selected) */}
                                        {activePackagingIndex >= 0 && (
                                            <>
                                                <button
                                                    onClick={() => { setPkgEditTarget(activePackagingIndex); setShowPkgForm(true); }}
                                                    className="text-xs px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/60 border border-white/15 transition-colors"
                                                    title="แก้ไขบทบาทนี้"
                                                >✏️</button>
                                                <button
                                                    onClick={() => handleDeletePkgPersona(activePackagingIndex)}
                                                    className="text-xs px-2.5 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-300 border border-red-500/30 transition-colors"
                                                    title="ลบบทบาทนี้"
                                                >🗑️</button>
                                            </>
                                        )}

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
                                        className="flex-1 min-h-[300px] bg-transparent text-sm text-white/80 resize-none focus:outline-none leading-relaxed font-mono"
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

            {/* Story Persona Form Modal */}
            {showForm && (
                <PersonaForm
                    initial={editPersonaData}
                    onSave={handleSavePersona}
                    onClose={() => { setShowForm(false); setEditTarget(null); }}
                    existingNames={personaNames}
                />
            )}

            {/* Packaging Persona Form Modal */}
            {showPkgForm && (
                <PackagingPersonaForm
                    initial={pkgEditTarget !== null ? { index: pkgEditTarget, data: packagingPersonas[pkgEditTarget] } : undefined}
                    onSave={handleSavePkgPersona}
                    onClose={() => { setShowPkgForm(false); setPkgEditTarget(null); }}
                />
            )}

            {/* Suppress unused warning */}
            <span className="hidden">{showPersonaPanel ? '' : ''}</span>
        </div>
    );
}
