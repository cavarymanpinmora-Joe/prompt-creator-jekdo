'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bot, ClipboardCopy, Lightbulb, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { useUserWorkspaces } from '@/lib/useUserWorkspaces';
import { useYoutubeStrategyStore } from '@/lib/youtube-strategy-store';
import { useYoutubePlannerStore } from '@/lib/youtube-planner-store';
import { useYoutubePerformanceStore } from '@/lib/youtube-performance-store';
import { callAI, getActiveTextAIConfig } from '@/lib/api';

const inputClass = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-fuchsia-400/40';
const labelClass = 'mb-1.5 block text-xs text-white/45';

type CoachMode = 'titles' | 'analyze' | 'topics';

const modeOptions: Array<{ value: CoachMode; label: string; desc: string; icon: typeof Sparkles }> = [
    { value: 'titles', label: 'Title Generator', desc: 'ใส่หัวข้อ → ได้ 10 title angles', icon: Sparkles },
    { value: 'analyze', label: 'Title Analyzer', desc: 'วิเคราะห์ title → ให้คะแนน', icon: Bot },
    { value: 'topics', label: 'Topic Recommender', desc: 'แนะนำหัวข้อจาก pillars', icon: Lightbulb },
];

function buildTitleGeneratorPrompt(topic: string, niche: string, persona: string, pillars: string, brandVoice: string, perfContext: string): string {
    return `You are a YouTube content strategist for a Thai YouTube channel.

Channel niche: ${niche || 'ไม่ระบุ'}
Target persona: ${persona || 'ไม่ระบุ'}
Brand voice: ${brandVoice || 'ไม่ระบุ'}
Content pillars: ${pillars || 'ไม่ระบุ'}
${perfContext}
The creator wants to make a video about: "${topic}"

Generate 10 compelling YouTube title options in Thai. For each title:
1. Use different angles (curiosity, fear, number, story, controversy, how-to, myth-busting, comparison)
2. Keep under 60 characters when possible
3. Include emotional triggers
4. Learn from the performance data above — titles similar to top-performing videos should be favored

Format your response as a numbered list. After the list, add a section "💡 Thumbnail Ideas" with 3 thumbnail concepts that pair with the best titles.

Respond in Thai.`;
}

function buildTitleAnalyzerPrompt(title: string, niche: string, persona: string, brandVoice: string, perfContext: string): string {
    return `You are a YouTube title optimization expert. Analyze this Thai YouTube title:

"${title}"

Channel niche: ${niche || 'ไม่ระบุ'}
Target persona: ${persona || 'ไม่ระบุ'}
Brand voice: ${brandVoice || 'ไม่ระบุ'}
${perfContext}
Score the title on these criteria (1-10 each):
- **Curiosity**: ทำให้อยากคลิกดูมั้ย?
- **Clarity**: เข้าใจทันทีว่าคลิปนี้เกี่ยวกับอะไร?
- **Emotion**: กระตุ้นอารมณ์ได้มั้ย?
- **Specificity**: มีตัวเลข ชื่อ หรือรายละเอียดที่ทำให้น่าเชื่อถือ?
- **CTR Potential**: โดยรวมคนจะคลิกมั้ย?

Use the performance data above to compare this title against historically successful titles from this channel.

Then provide:
1. Overall score (average)
2. What works well
3. What could improve
4. 3 alternative improved versions

Respond in Thai.`;
}

function buildTopicRecommenderPrompt(pillars: string, persona: string, niche: string, brandVoice: string, existingTopics: string, perfContext: string): string {
    return `You are a YouTube content strategist for a Thai YouTube channel.

Channel niche: ${niche || 'ไม่ระบุ'}
Target persona: ${persona || 'ไม่ระบุ'}
Brand voice: ${brandVoice || 'ไม่ระบุ'}
Content pillars: ${pillars || 'ไม่ระบุ'}
${existingTopics ? `Topics already planned/published:\n${existingTopics}` : ''}
${perfContext}
Recommend 10 video topic ideas that:
1. Fit within the content pillars
2. Appeal to the target persona
3. Have good search/discovery potential on YouTube
4. Mix evergreen and trending angles
5. Avoid duplicating existing topics listed above
6. Prioritize topics similar to top-performing videos from the channel's history

For each topic, provide:
- Title suggestion (Thai, under 60 chars)
- Which pillar it belongs to
- Why this topic would work now
- Estimated audience interest: 🔥 high / ⚡ medium / 💡 niche

Respond in Thai.`;
}

export default function YoutubeCoachPage() {
    const { activeWorkspace } = useUserWorkspaces();

    const { strategies } = useYoutubeStrategyStore();
    const strategy = useMemo(() => {
        if (!activeWorkspace) return null;
        return strategies.find((s) => s.workspaceId === activeWorkspace.id) || null;
    }, [activeWorkspace, strategies]);

    const { items: plannerItems } = useYoutubePlannerStore();
    const { entries: perfEntries } = useYoutubePerformanceStore();
    const existingTopics = plannerItems
        .filter((i) => activeWorkspace && i.workspaceId === activeWorkspace.id)
        .map((i) => i.title)
        .join(', ');

    const wsPerf = perfEntries.filter((e) => activeWorkspace && e.workspaceId === activeWorkspace.id);
    const perfContext = useMemo(() => {
        if (wsPerf.length === 0) return '';
        const sorted = [...wsPerf].sort((a, b) => parseInt(b.views || '0') - parseInt(a.views || '0'));
        const top5 = sorted.slice(0, 5);
        const lines = top5.map((v) => `- "${v.title}" (${v.views} views, CTR ${v.ctr || '?'}%, retention ${v.avgRetention || '?'}%) ${v.whatWorked ? '✅ ' + v.whatWorked : ''}`);
        return `\nHistorical performance data (top ${top5.length} videos by views):\n${lines.join('\n')}\n`;
    }, [wsPerf]);

    const pillarsText = strategy?.contentPillars.map((p) => p.name).filter(Boolean).join(', ') || '';
    const niche = activeWorkspace?.niche || '';
    const persona = strategy?.targetPersona || '';
    const brandVoice = strategy?.brandVoice || '';

    const [mode, setMode] = useState<CoachMode>('titles');
    const [input, setInput] = useState('');
    const [result, setResult] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    const aiConfig = useMemo(() => {
        try { return getActiveTextAIConfig(); } catch { return null; }
    }, []);
    const hasApiKey = !!aiConfig?.apiKey;

    function getPrompt(): string {
        switch (mode) {
            case 'titles':
                return buildTitleGeneratorPrompt(input, niche, persona, pillarsText, brandVoice, perfContext);
            case 'analyze':
                return buildTitleAnalyzerPrompt(input, niche, persona, brandVoice, perfContext);
            case 'topics':
                return buildTopicRecommenderPrompt(pillarsText, persona, niche, brandVoice, existingTopics, perfContext);
        }
    }

    async function handleGenerate() {
        const prompt = getPrompt();
        if (mode !== 'topics' && !input.trim()) {
            setError(mode === 'titles' ? 'กรุณาใส่หัวข้อที่อยากทำ' : 'กรุณาใส่ title ที่จะวิเคราะห์');
            return;
        }

        if (!hasApiKey) {
            setResult(prompt);
            setError('');
            return;
        }

        setLoading(true);
        setError('');
        setResult('');
        try {
            const response = await callAI(prompt);
            setResult(response);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            setLoading(false);
        }
    }

    async function handleCopy(text: string) {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    }

    const inputPlaceholder = mode === 'titles'
        ? 'เช่น ทำไมคนเราถึงผัดวันประกันพรุ่ง'
        : mode === 'analyze'
            ? 'วาง title ที่อยากวิเคราะห์ เช่น "5 นิสัยที่ทำให้คุณจนตลอดชีวิต"'
            : '';

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">AI Content Coach</p>
                <h1 className="mt-2 text-3xl font-black text-white">AI Content Coach</h1>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-white/55">
                    ใช้ AI ช่วยคิด title, วิเคราะห์ title ที่เขียน, แนะนำหัวข้อถัดไป — ดึงข้อมูลจาก Strategy Canvas ของคุณอัตโนมัติ
                    {aiConfig && <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-fuchsia-500/20 bg-fuchsia-500/10 px-2 py-0.5 text-[10px] text-fuchsia-200">Provider: {aiConfig.provider}</span>}
                </p>
            </div>

            {!activeWorkspace && (
                <div className="rounded-3xl border border-dashed border-white/10 bg-[#11111f] p-6 text-center shadow-xl">
                    <p className="text-sm text-white/45">สร้าง workspace ที่หน้า <Link href="/youtube/channels" className="text-fuchsia-200 underline underline-offset-2">Channels</Link> ก่อน</p>
                </div>
            )}

            {activeWorkspace && !strategy && (
                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
                    <p className="text-sm text-amber-200/70">แนะนำให้วาง <Link href="/youtube/strategy" className="underline underline-offset-2">Strategy Canvas</Link> ก่อน เพื่อให้ AI รู้จัก niche, persona, pillars ของคุณ — ใช้โดยไม่มีก็ได้แต่ผลจะกว้างเกินไป</p>
                </div>
            )}

            {!hasApiKey && (
                <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-4">
                    <p className="text-sm text-red-200/70">ยังไม่มี API Key ในหน้า Settings — กดปุ่มจะ copy prompt ให้ไปวางใน ChatGPT / Claude แทน</p>
                </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {modeOptions.map((m) => {
                    const Icon = m.icon;
                    const active = mode === m.value;
                    return (
                        <button
                            key={m.value}
                            type="button"
                            onClick={() => { setMode(m.value); setResult(''); setError(''); }}
                            className={`rounded-2xl border p-4 text-left transition ${active ? 'border-fuchsia-500/40 bg-fuchsia-500/10' : 'border-white/10 bg-[#11111f] hover:bg-white/[0.05]'}`}
                        >
                            <Icon size={18} className={active ? 'text-fuchsia-300' : 'text-white/30'} />
                            <h3 className="mt-2 text-sm font-bold text-white">{m.label}</h3>
                            <p className="mt-1 text-xs text-white/40">{m.desc}</p>
                        </button>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-300"><Wand2 size={18} /></div>
                        <div>
                            <h2 className="text-lg font-bold text-white">{modeOptions.find((m) => m.value === mode)?.label}</h2>
                            <p className="text-xs text-white/35">{activeWorkspace?.name || '—'}</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {strategy && (
                            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                                <p className="text-[10px] uppercase tracking-widest text-white/25">Auto-loaded from Strategy Canvas</p>
                                <div className="mt-2 space-y-1 text-xs text-white/40">
                                    {pillarsText && <p>Pillars: {pillarsText}</p>}
                                    {persona && <p className="line-clamp-1">Persona: {persona}</p>}
                                    {brandVoice && <p className="line-clamp-1">Voice: {brandVoice}</p>}
                                </div>
                            </div>
                        )}

                        {wsPerf.length > 0 && (
                            <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.03] p-3">
                                <p className="text-[10px] uppercase tracking-widest text-emerald-200/40">Performance data loaded ({wsPerf.length} videos)</p>
                                <p className="mt-1 text-xs text-emerald-200/30">AI จะใช้ข้อมูล views, CTR, retention จากคลิปที่เคย log ไว้เป็นบริบทในการแนะนำ</p>
                            </div>
                        )}

                        {mode !== 'topics' && (
                            <div>
                                <label className={labelClass}>{mode === 'titles' ? 'หัวข้อ / Topic' : 'Title ที่จะวิเคราะห์'}</label>
                                <textarea
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    rows={3}
                                    className={inputClass}
                                    placeholder={inputPlaceholder}
                                />
                            </div>
                        )}

                        {mode === 'topics' && existingTopics && (
                            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                                <p className="text-[10px] uppercase tracking-widest text-white/25">Existing topics from Planner ({plannerItems.filter((i) => activeWorkspace && i.workspaceId === activeWorkspace.id).length})</p>
                                <p className="mt-1 line-clamp-2 text-xs text-white/35">{existingTopics}</p>
                            </div>
                        )}

                        {error && <p className="text-xs text-red-300">{error}</p>}

                        <button
                            type="button"
                            onClick={handleGenerate}
                            disabled={loading}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 px-4 py-3 text-sm font-semibold text-white transition hover:from-fuchsia-500 hover:to-purple-500 disabled:opacity-50"
                        >
                            {loading ? <><Loader2 size={16} className="animate-spin" />กำลังคิด...</> : hasApiKey ? <><Sparkles size={16} />Generate with AI</> : <><ClipboardCopy size={16} />Copy Prompt</>}
                        </button>
                    </div>
                </div>

                <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-white">{hasApiKey ? 'AI Result' : 'Generated Prompt'}</h2>
                        {result && (
                            <button type="button" onClick={() => handleCopy(result)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/50 transition hover:bg-white/[0.08]">
                                <ClipboardCopy size={12} />
                                {copied ? 'Copied!' : 'Copy'}
                            </button>
                        )}
                    </div>

                    {!result && !loading ? (
                        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-8 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] text-white/35"><Bot size={24} /></div>
                            <h3 className="text-base font-semibold text-white/70">รอคำสั่ง</h3>
                            <p className="mx-auto mt-2 max-w-md text-sm text-white/40">
                                {hasApiKey
                                    ? 'ใส่ข้อมูลด้านซ้ายแล้วกด Generate — AI จะใช้ Strategy Canvas ของคุณเป็นบริบท'
                                    : 'กด Copy Prompt แล้วเอาไปวางใน ChatGPT, Claude หรือ AI ที่ชอบ'}
                            </p>
                        </div>
                    ) : loading ? (
                        <div className="flex items-center justify-center p-12">
                            <Loader2 size={32} className="animate-spin text-fuchsia-400" />
                        </div>
                    ) : (
                        <div className="prose prose-invert max-w-none">
                            <pre className="whitespace-pre-wrap rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-7 text-white/75">{result}</pre>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
