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
    const isSystemFactory = boxes.length >= 2;

    if (isUser) {
        return (
            <div className="flex justify-end">
                <div className="max-w-[80%] bg-purple-600/30 border border-purple-500/40 rounded-2xl px-4 py-3 text-sm text-white/90 whitespace-pre-wrap">
                    {msg.content}
                </div>
            </div>
        );
    }

    // Check if this is a 3-box System Factory output
    if (isSystemFactory) {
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
                    <div
                        key={i}
                        className={`relative rounded-2xl border p-4 ${boxColors[i % boxColors.length]}`}
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-bold text-white/90">
                                {boxIcons[i % boxIcons.length]} {box.label}
                            </span>
                            <button
                                onClick={() => navigator.clipboard.writeText(box.content)}
                                className="text-xs px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-colors"
                            >
                                Copy
                            </button>
                        </div>
                        <pre className="text-xs text-white/70 whitespace-pre-wrap font-mono leading-relaxed max-h-60 overflow-y-auto">
                            {box.content}
                        </pre>
                    </div>
                ))}
                {/* Copy all button */}
                <button
                    onClick={() => navigator.clipboard.writeText(msg.content)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors border border-white/10 w-full"
                >
                    📋 Copy ทั้งหมด (3 กล่อง)
                </button>
            </div>
        );
    }

    // Regular assistant message
    return (
        <div className="flex justify-start">
            <div className="max-w-[85%] bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white/80 whitespace-pre-wrap">
                {msg.content}
            </div>
        </div>
    );
}

export default function AssistantPage() {
    const { assistantPersonas, activeAssistantPersona, setActiveAssistantPersona } = usePersonaStore();
    const { messages, addMessage, clearMessages } = useAssistantStore();
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    const personaNames = Object.keys(assistantPersonas);
    const activeSystem = assistantPersonas[activeAssistantPersona] || '';
    const isSystemFactory = activeAssistantPersona === 'The System Factory';

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    async function handleSend() {
        if (!input.trim() || isLoading) return;

        // Validate API key via store
        const { aiProvider, geminiApiKey, openaiApiKey } = (await import('@/lib/store')).useSettingsStore.getState();
        const apiKey = aiProvider === 'openai' ? openaiApiKey : geminiApiKey;
        if (!apiKey) {
            alert('กรุณาตั้งค่า API Key ใน Settings ก่อน');
            return;
        }

        const userMsg = input.trim();
        setInput('');
        addMessage({ role: 'user', content: userMsg });
        setIsLoading(true);

        try {
            const systemBlock = activeSystem ? `[SYSTEM INSTRUCTION]\n${activeSystem}\n\n` : '';
            const prompt = `${systemBlock}[USER]\n${userMsg}`;
            const result = await callAI(prompt);
            addMessage({ role: 'assistant', content: result });
        } catch (e: unknown) {
            const err = e as Error;
            addMessage({ role: 'assistant', content: `❌ Error: ${err.message}` });
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="flex flex-col h-screen pt-16">
            {/* Header bar */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-black/20 backdrop-blur">
                <div className="flex-1 flex items-center gap-3">
                    <span className="text-lg">🤖</span>
                    <div>
                        <h1 className="font-bold text-white text-sm">AI Assistant</h1>
                        {isSystemFactory && (
                            <p className="text-xs text-purple-300/70">The System Factory — สร้าง 3 กล่อง Auto</p>
                        )}
                    </div>
                </div>

                {/* Persona selector */}
                <select
                    value={activeAssistantPersona}
                    onChange={(e) => {
                        setActiveAssistantPersona(e.target.value);
                        clearMessages();
                    }}
                    className="text-xs bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white/80 focus:outline-none focus:border-purple-400"
                >
                    {personaNames.map((name) => (
                        <option key={name} value={name} className="bg-gray-900">
                            {name}
                        </option>
                    ))}
                </select>

                {messages.length > 0 && (
                    <button
                        onClick={() => { if (confirm('ล้างประวัติการสนทนา?')) clearMessages(); }}
                        className="text-xs px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 transition-colors"
                    >
                        ล้าง
                    </button>
                )}
            </div>

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-4 text-white/40">
                        <div className="text-5xl">
                            {isSystemFactory ? '🏭' : '🤖'}
                        </div>
                        <div>
                            <p className="text-lg font-bold text-white/60">{activeAssistantPersona}</p>
                            {isSystemFactory ? (
                                <>
                                    <p className="text-sm mt-1">พิมพ์ข้อมูลช่อง แล้วรับ System Prompts 3 กล่อง</p>
                                    <div className="mt-4 grid gap-2 text-left max-w-sm">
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
                                </>
                            ) : (
                                <p className="text-sm mt-1">พิมพ์ข้อความเพื่อเริ่มสนทนา</p>
                            )}
                        </div>
                    </div>
                )}

                {messages.map((msg, i) => (
                    <MessageBubble key={i} msg={msg} />
                ))}

                {isLoading && (
                    <div className="flex justify-start">
                        <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-2">
                            <div className="flex gap-1">
                                {[0, 1, 2].map((j) => (
                                    <span
                                        key={j}
                                        className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
                                        style={{ animationDelay: `${j * 0.15}s` }}
                                    />
                                ))}
                            </div>
                            <span className="text-xs text-white/40">
                                {isSystemFactory ? 'กำลังสร้าง 3 กล่อง...' : 'กำลังคิด...'}
                            </span>
                        </div>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {/* Input bar */}
            <div className="px-4 py-3 border-t border-white/10 bg-black/20 backdrop-blur">
                {isSystemFactory && (
                    <p className="text-xs text-purple-300/50 mb-2">
                        💡 Create: พิมพ์ &quot;สไตล์ช่อง: ... / ชื่อช่อง: ...&quot; &nbsp;|&nbsp; Upgrade: วางบทบาทเดิมที่นี่
                    </p>
                )}
                <div className="flex gap-2">
                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend();
                            }
                        }}
                        placeholder={
                            isSystemFactory
                                ? 'สไตล์ช่อง: ...\nชื่อช่อง: ...'
                                : 'พิมพ์ข้อความ... (Enter ส่ง, Shift+Enter ขึ้นบรรทัดใหม่)'
                        }
                        rows={3}
                        className="flex-1 bg-white/5 border border-white/20 rounded-xl px-3 py-2 text-sm text-white placeholder-white/30 resize-none focus:outline-none focus:border-purple-400 focus:bg-white/8 transition-colors"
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
