'use client';

import { useState, useRef, useEffect } from 'react';
import { usePersonaStore, useAssistantStore, ChatMessage } from '@/lib/store';
import { callAI } from '@/lib/api';

// Regex to detect the 3-box output from The System Factory
const BOX_REGEX = /###\s*(📦\s*กล่องที่\s*\d[\s\S]*?)(?=###\s*📦\s*กล่องที่|\s*$)/g;

function parseBoxes(text: string): { label: string; content: string }[] {
    const boxes: { label: string; content: string }[] = [];
    const matches = [...text.matchAll(BOX_REGEX)];
    if (matches.length >= 2) {
        matches.forEach((m) => {
            const full = m[1].trim();
            const firstNewline = full.indexOf('\n');
            const label = firstNewline > -1 ? full.slice(0, firstNewline).trim() : full;
            const content = firstNewline > -1 ? full.slice(firstNewline + 1).trim() : '';
            boxes.push({ label, content });
        });
    }
    return boxes;
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
    const isUser = msg.role === 'user';
    const boxes = !isUser ? parseBoxes(msg.content) : [];
    const isSystem = boxes.length >= 2;

    if (isUser) {
        return (
            <div className="flex justify-end">
                <div className="max-w-[80%] bg-purple-600/30 border border-purple-500/40 rounded-2xl px-4 py-3 text-sm text-white/90 whitespace-pre-wrap">
                    {msg.content}
                </div>
            </div>
        );
    }

    if (isSystem) {
        const boxColors = [
            'border-blue-500/50 bg-blue-900/20',
            'border-green-500/50 bg-green-900/20',
            'border-violet-500/50 bg-violet-900/20',
        ];
        const boxIcons = ['📦', '💡', '🎁'];
        return (
            <div className="space-y-3">
                <div className="text-xs text-white/40 ml-1 mb-2">✨ System Factory — 3 กล่องพร้อมใช้งาน</div>
                {boxes.map((box, i) => (
                    <div key={i} className={`relative rounded-2xl border p-4 ${boxColors[i % boxColors.length]}`}>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-bold text-white/90">{boxIcons[i % boxIcons.length]} {box.label}</span>
                            <button
                                onClick={() => navigator.clipboard.writeText(box.content)}
                                className="text-xs px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-colors"
                            >Copy</button>
                        </div>
                        <pre className="text-xs text-white/70 whitespace-pre-wrap font-mono leading-relaxed max-h-64 overflow-y-auto">{box.content}</pre>
                    </div>
                ))}
                <button
                    onClick={() => navigator.clipboard.writeText(msg.content)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors border border-white/10 w-full"
                >
                    📋 Copy ทั้งหมด (3 กล่อง)
                </button>
            </div>
        );
    }

    return (
        <div className="flex justify-start">
            <div className="max-w-[85%] bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white/80 whitespace-pre-wrap">
                {msg.content}
            </div>
        </div>
    );
}

export default function AssistantPage() {
    const { assistantPersonas } = usePersonaStore();
    const { messages, addMessage, clearMessages } = useAssistantStore();
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    // Always use The System Factory persona
    const systemPrompt = assistantPersonas['The System Factory'] || '';

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    async function handleSend() {
        if (!input.trim() || isLoading) return;
        const userMsg = input.trim();
        setInput('');
        addMessage({ role: 'user', content: userMsg });
        setIsLoading(true);
        try {
            const prompt = `[SYSTEM INSTRUCTION]\n${systemPrompt}\n\n[USER]\n${userMsg}`;
            const result = await callAI(prompt);
            addMessage({ role: 'assistant', content: result });
        } catch (e: unknown) {
            addMessage({ role: 'assistant', content: `❌ Error: ${(e as Error).message}` });
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="flex flex-col h-screen">
            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-3 border-b border-white/10 bg-black/20 backdrop-blur shrink-0">
                <span className="text-xl">🏭</span>
                <div className="flex-1">
                    <h1 className="font-bold text-white text-sm">The System Factory</h1>
                    <p className="text-[11px] text-purple-300/60">Meta-Prompt Engineer — สร้าง Persona 3 กล่องอัตโนมัติ</p>
                </div>
                {messages.length > 0 && (
                    <button
                        onClick={() => { if (confirm('ล้างประวัติการสนทนา?')) clearMessages(); }}
                        className="text-xs px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 transition-colors"
                    >
                        ล้าง
                    </button>
                )}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-4 text-white/40">
                        <div className="text-5xl">🏭</div>
                        <div className="max-w-sm">
                            <p className="font-bold text-white/60 text-base">The System Factory</p>
                            <p className="text-sm mt-1">พิมพ์ข้อมูลช่อง รับ System Prompts 3 กล่องพร้อมใช้</p>
                            <div className="mt-5 grid gap-2 text-left">
                                {[
                                    'สไตล์ช่อง: Podcast พัฒนาตัวเอง\nชื่อช่อง: จิตวิทยาชีวิต',
                                    'สไตล์ช่อง: เล่าเรื่องประวัติศาสตร์\nชื่อช่อง: ย้อนอดีต',
                                    '[Role] คุณคือผู้เชี่ยวชาญด้าน...\n(Upgrade Mode — วางบทบาทเดิม)',
                                ].map((ex, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setInput(ex)}
                                        className="text-xs px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/50 hover:text-white/80 border border-white/10 text-left transition-colors"
                                    >
                                        {ex}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
                {messages.map((msg, i) => <MessageBubble key={i} msg={msg} />)}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-2">
                            <div className="flex gap-1">
                                {[0, 1, 2].map((j) => (
                                    <span key={j} className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${j * 0.15}s` }} />
                                ))}
                            </div>
                            <span className="text-xs text-white/40">กำลังสร้าง 3 กล่อง...</span>
                        </div>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="px-5 py-4 border-t border-white/10 bg-black/20 backdrop-blur shrink-0">
                <p className="text-xs text-purple-300/40 mb-2">
                    💡 Create: <span className="text-white/40">พิมพ์ &ldquo;สไตล์ช่อง: ... / ชื่อช่อง: ...&rdquo;</span>
                    &nbsp;|&nbsp; Upgrade: <span className="text-white/40">วางบทบาทเดิม</span>
                </p>
                <div className="flex gap-2">
                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                        placeholder={'สไตล์ช่อง: ...\nชื่อช่อง: ...'}
                        rows={3}
                        className="flex-1 bg-white/5 border border-white/20 rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 resize-none focus:outline-none focus:border-purple-400 transition-colors"
                    />
                    <button
                        onClick={handleSend}
                        disabled={isLoading || !input.trim()}
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors self-end"
                    >
                        {isLoading ? '⏳' : '➤'}
                    </button>
                </div>
            </div>
        </div>
    );
}
