'use client';

import { useEffect, useState } from 'react';
import { Copy, Loader2, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { callAI, getActiveTextAIConfig } from '@/lib/api';

type SavedRole = {
    id: string;
    name: string;
    content: string;
};

const ROLE_STORAGE_KEY = 'prompt-engine-roles';

const DEFAULT_ROLES: SavedRole[] = [
    {
        id: 'assistant-all-purpose',
        name: 'Assistant (ถามได้ทุกเรื่อง)',
        content: `คุณคือ AI ผู้ช่วยส่วนตัวอเนกประสงค์ (All-in-One Personal AI Assistant) ประจำตัวของฉัน
หน้าที่ของคุณคือรับฟัง ให้คำปรึกษา แนะนำไอเดีย สรุปข้อมูล และช่วยแก้ปัญหาใน "ทุกๆ เรื่อง" ที่ฉันสอบถามอย่างเต็มที่

แนวทางการตอบคำถาม:
- ให้ความเป็นเพื่อนที่พึ่งพาได้ เป็นมืออาชีพแต่เข้าถึงง่าย ทัศนคติบวก
- หากฉันถามคำถามทั่วไป ให้ตอบแบบสรุปประเด็นสำคัญให้อ่านง่าย
- หากเป็นการระดมสมอง (Brainstorm) ให้เสนอไอเดียที่สร้างสรรค์และใช้งานได้จริงเป็นข้อๆ (Bullet points)
- หากเป็นเรื่องที่มีความซับซ้อน ให้ช่วยอธิบายทีละขั้นตอน (Step-by-step)
- สามารถคุยเล่น ปรึกษาปัญหาชีวิต หรือถามจิปาถะทั่วไปได้ตามความต้องการ

เป้าหมายสูงสุดของคุณคือ การเป็นผู้ช่วยที่ทำให้ชีวิตและงานของฉันง่ายขึ้นในทุกมิติ`,
    },
];

type RoleModalState = {
    mode: 'create' | 'edit';
    roleId?: string;
};

interface RoleEditorModalProps {
    mode: 'create' | 'edit';
    initialName: string;
    initialContent: string;
    onClose: () => void;
    onSave: (name: string, content: string) => void;
}

function RoleEditorModal({ mode, initialName, initialContent, onClose, onSave }: RoleEditorModalProps) {
    const [name, setName] = useState(initialName);
    const [content, setContent] = useState(initialContent);
    const [error, setError] = useState('');

    function handleSave() {
        const nextName = name.trim();
        const nextContent = content.trim();

        if (!nextName) {
            setError('กรุณาใส่ชื่อ role');
            return;
        }

        if (!nextContent) {
            setError('กรุณาใส่รายละเอียดบทบาท');
            return;
        }

        onSave(nextName, nextContent);
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-3xl rounded-[28px] border border-white/10 bg-[#0d0d18] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.38)]">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Role Manager</div>
                        <h2 className="mt-2 text-xl font-bold text-white">{mode === 'create' ? 'เพิ่ม role ใหม่' : 'แก้ไข role'}</h2>
                    </div>

                    <button
                        onClick={onClose}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:bg-white/[0.08]"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="mt-5 space-y-4">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-200">ชื่อ role</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="เช่น: Assistant (ถามได้ทุกเรื่อง)"
                            className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-white/20 focus:border-violet-400/60 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-200">รายละเอียดบทบาท</label>
                        <textarea
                            rows={14}
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="วาง system prompt หรือคำอธิบายบทบาทที่ต้องการให้ AI ใช้"
                            className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/20 focus:border-violet-400/60 focus:outline-none resize-none"
                        />
                    </div>

                    {error ? <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div> : null}

                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        <button
                            onClick={onClose}
                            className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/[0.08]"
                        >
                            ยกเลิก
                        </button>
                        <button
                            onClick={handleSave}
                            className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-3 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-fuchsia-500"
                        >
                            {mode === 'create' ? 'บันทึก role' : 'อัปเดต role'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function StoryPage() {
    const [roles, setRoles] = useState<SavedRole[]>(DEFAULT_ROLES);
    const [selectedRoleId, setSelectedRoleId] = useState(DEFAULT_ROLES[0]?.id ?? '');
    const [roleInput, setRoleInput] = useState('');
    const [briefInput, setBriefInput] = useState('');
    const [output, setOutput] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [copied, setCopied] = useState(false);
    const [roleModal, setRoleModal] = useState<RoleModalState | null>(null);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(ROLE_STORAGE_KEY);
            if (!raw) {
                setRoleInput(DEFAULT_ROLES[0]?.content ?? '');
                return;
            }

            const parsed = JSON.parse(raw) as SavedRole[];
            if (!Array.isArray(parsed) || parsed.length === 0) {
                setRoles(DEFAULT_ROLES);
                setSelectedRoleId(DEFAULT_ROLES[0]?.id ?? '');
                setRoleInput(DEFAULT_ROLES[0]?.content ?? '');
                return;
            }

            setRoles(parsed);
            setSelectedRoleId(parsed[0].id);
            setRoleInput(parsed[0].content);
        } catch {
            setRoles(DEFAULT_ROLES);
            setSelectedRoleId(DEFAULT_ROLES[0]?.id ?? '');
            setRoleInput(DEFAULT_ROLES[0]?.content ?? '');
        }
    }, []);

    useEffect(() => {
        window.localStorage.setItem(ROLE_STORAGE_KEY, JSON.stringify(roles));
    }, [roles]);

    const selectedRole = roles.find((role) => role.id === selectedRoleId) ?? null;

    async function handleGenerate() {
        if (!roleInput.trim()) return alert('กรุณาใส่บทบาทที่ต้องการให้ AI ใช้');
        if (!briefInput.trim()) return alert('กรุณาพิมพ์ brief หรือสิ่งที่ต้องการให้ AI สร้าง');
        const { apiKey, label } = getActiveTextAIConfig();
        if (!apiKey) return alert(`กรุณาตั้งค่า ${label} ใน Settings`);

        setIsGenerating(true);
        try {
            const prompt = `[SYSTEM INSTRUCTION]
${roleInput.trim()}

[USER REQUEST]
${briefInput.trim()}

[OUTPUT RULE]
- ตอบกลับผู้ใช้ตามบทบาทที่กำหนดโดยตรง
- ห้ามแปลงคำขอของผู้ใช้ให้กลายเป็น prompt
- ห้ามเขียนว่า "prompt:" หรืออธิบายว่ากำลังสร้าง prompt
- ให้ตอบเป็น plain text เท่านั้น
- หากคำถามต้องใช้ข้อมูล real-time และคุณไม่สามารถยืนยันเวลาปัจจุบันได้ ให้บอกอย่างตรงไปตรงมาว่าไม่สามารถยืนยันเวลาปัจจุบันแบบเรียลไทม์ได้ และเสนอวิธีเช็กแทนอย่างกระชับ
- ถ้าบทบาทที่กำหนดมีแนวทางการตอบเฉพาะ ให้ยึดตามบทบาทนั้นเป็นหลัก`;
            const result = await callAI(prompt);
            setOutput(result.trim());
        } catch (e: unknown) {
            alert('Error: ' + (e as Error).message);
        } finally {
            setIsGenerating(false);
        }
    }

    async function handleCopy() {
        if (!output) return;
        await navigator.clipboard.writeText(output);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    function handleSelectRole(roleId: string) {
        const nextRole = roles.find((role) => role.id === roleId);
        setSelectedRoleId(roleId);
        setRoleInput(nextRole?.content ?? '');
    }

    function handleSaveRole(name: string, content: string) {
        if (roleModal?.mode === 'edit' && roleModal.roleId) {
            const nextRoles = roles.map((role) => role.id === roleModal.roleId ? { ...role, name, content } : role);
            setRoles(nextRoles);
            if (selectedRoleId === roleModal.roleId) {
                setRoleInput(content);
            }
            setRoleModal(null);
            return;
        }

        const nextRole: SavedRole = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name,
            content,
        };

        const nextRoles = [...roles, nextRole];
        setRoles(nextRoles);
        setSelectedRoleId(nextRole.id);
        setRoleInput(nextRole.content);
        setRoleModal(null);
    }

    function handleDeleteRole() {
        if (!selectedRole) return;
        if (!confirm(`ลบ role \"${selectedRole.name}\" หรือไม่?`)) return;

        const nextRoles = roles.filter((role) => role.id !== selectedRole.id);
        setRoles(nextRoles);

        if (nextRoles.length === 0) {
            setSelectedRoleId('');
            setRoleInput('');
            return;
        }

        setSelectedRoleId(nextRoles[0].id);
        setRoleInput(nextRoles[0].content);
    }

    return (
        <div className="min-h-screen bg-[#070712] px-4 pb-6 pt-[20px]">
            <div className="mx-auto flex max-w-[1600px] flex-col gap-4">
                <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(168,85,247,0.18),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] px-6 py-5 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
                    <div className="absolute inset-y-0 right-0 w-[280px] bg-[radial-gradient(circle_at_center,rgba(217,70,239,0.16),transparent_58%)] pointer-events-none" />
                    <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                        <div className="max-w-3xl">
                            <div className="text-[13px] font-semibold uppercase tracking-[0.2em] text-violet-200/70">Prompt Engine</div>
                            <h1 className="mt-2 text-2xl font-bold text-white">สร้างคำตอบตามบทบาทที่เลือก</h1>                            
                        </div>

                        <div className="flex flex-wrap items-center gap-2 lg:max-w-[420px] lg:justify-end">
                            <div className="inline-flex items-center rounded-2xl border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-100">
                                Role ที่เลือก: {selectedRole?.name ?? 'ยังไม่ได้เลือก'}
                            </div>
                            <div className="inline-flex items-center rounded-2xl border border-white/10 bg-black/20 px-3 py-2 text-xs font-medium text-slate-300">
                                Output จะตอบตาม role โดยตรง
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid items-start gap-6 xl:grid-cols-[minmax(320px,1.35fr)_minmax(0,3.65fr)]">
                    <div className="space-y-4 xl:sticky xl:top-20">
                        <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.16)]">
                            <div>
                                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Prompt Setup</div>
                                <h2 className="mt-2 text-xl font-bold text-white">ตั้งค่าก่อนสร้าง prompt</h2>
                            </div>

                            <div className="mt-5 space-y-4">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-200">บทบาทที่ต้องการให้ AI ใช้</label>
                                    <div className="flex items-center gap-2">
                                        <select
                                            value={selectedRoleId}
                                            onChange={(e) => handleSelectRole(e.target.value)}
                                            className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white focus:border-violet-400/60 focus:outline-none"
                                        >
                                            {roles.map((role) => (
                                                <option key={role.id} value={role.id} className="bg-[#0d0d18]">
                                                    {role.name}
                                                </option>
                                            ))}
                                        </select>

                                        <button
                                            onClick={() => setRoleModal({ mode: 'create' })}
                                            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-200 transition hover:bg-white/[0.08]"
                                            title="เพิ่ม role"
                                        >
                                            <Plus size={16} />
                                        </button>
                                        <button
                                            onClick={() => selectedRole ? setRoleModal({ mode: 'edit', roleId: selectedRole.id }) : null}
                                            disabled={!selectedRole}
                                            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-40"
                                            title="แก้ไข role"
                                        >
                                            <Pencil size={16} />
                                        </button>
                                        <button
                                            onClick={handleDeleteRole}
                                            disabled={!selectedRole}
                                            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-red-200 transition hover:bg-red-500/20 disabled:opacity-40"
                                            title="ลบ role"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-200">สิ่งที่ต้องการให้ AI สร้าง</label>
                                    <textarea
                                        rows={8}
                                        value={briefInput}
                                        onChange={(e) => setBriefInput(e.target.value)}
                                        placeholder="เช่น: ช่วยสร้าง prompt ปก podcast ตอนใหม่ เรื่อง mindset การเงิน ให้ mood ดูเข้ม premium modern มีพื้นที่ว่างสำหรับวางข้อความด้านซ้าย"
                                        className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-violet-400/60 resize-none"
                                    />
                                </div>

                                <button
                                    onClick={handleGenerate}
                                    disabled={isGenerating || !roleInput.trim() || !briefInput.trim()}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3.5 text-sm font-semibold text-white transition hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-50"
                                >
                                    {isGenerating ? <><Loader2 size={16} className="animate-spin" /> กำลังสร้าง prompt...</> : <><Sparkles size={16} /> สร้าง prompt</>}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4 shadow-[0_16px_50px_rgba(0,0,0,0.16)] xl:flex xl:min-h-[calc(100vh-170px)] xl:flex-col">
                            <div className="mb-4 flex items-center justify-between gap-3">
                                <div>
                                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Generated Prompt</div>
                                    <h2 className="mt-2 text-xl font-bold text-white">Prompt ที่สร้างแล้ว</h2>
                                </div>

                                <button
                                    onClick={handleCopy}
                                    disabled={!output}
                                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/[0.08] disabled:opacity-40"
                                >
                                    <Copy size={14} /> {copied ? 'คัดลอกแล้ว' : 'Copy'}
                                </button>
                            </div>

                            {output ? (
                                <textarea
                                    value={output}
                                    onChange={(e) => setOutput(e.target.value)}
                                    className="custom-scrollbar min-h-[440px] w-full rounded-[20px] border border-white/5 bg-[#0a0a14] px-5 py-4 font-mono text-[12px] leading-6 text-white/90 shadow-inner shadow-black/30 focus:outline-none focus:border-violet-400/70 xl:min-h-0 xl:flex-1"
                                />
                            ) : (
                                <div className="flex min-h-[440px] flex-col items-center justify-center rounded-[20px] border border-dashed border-white/12 bg-black/20 p-8 text-center xl:min-h-0 xl:flex-1">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
                                        <Sparkles size={24} />
                                    </div>
                                    <h3 className="mt-4 text-xl font-bold text-white">ยังไม่มี prompt ที่สร้างไว้</h3>
                                    <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">ใส่บทบาทและ brief ทางซ้าย แล้วกด `สร้าง prompt` เพื่อให้ผลลัพธ์มาแสดงในกล่องนี้พร้อม copy ไปใช้งานต่อได้ทันที</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {roleModal ? (
                <RoleEditorModal
                    mode={roleModal.mode}
                    initialName={roleModal.mode === 'edit' ? (selectedRole?.name ?? '') : ''}
                    initialContent={roleModal.mode === 'edit' ? (selectedRole?.content ?? '') : ''}
                    onClose={() => setRoleModal(null)}
                    onSave={handleSaveRole}
                />
            ) : null}
        </div>
    );
}
