'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Compass, Crosshair, Megaphone, Plus, Sparkles, Target, Trash2, Users } from 'lucide-react';
import { useYoutubeWorkspaceStore } from '@/lib/youtube-store';
import { useYoutubeStrategyStore } from '@/lib/youtube-strategy-store';

const inputClass = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition focus:border-purple-400/40';
const labelClass = 'mb-1.5 block text-xs text-white/45';

function formatTime(ts: number) {
    return new Date(ts).toLocaleString('th-TH');
}

export default function YoutubeStrategyPage() {
    const { workspaces, activeWorkspaceId } = useYoutubeWorkspaceStore();
    const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0] || null;

    const {
        strategies,
        getByWorkspace,
        createStrategy,
        updateStrategy,
        addPillar,
        updatePillar,
        removePillar,
    } = useYoutubeStrategyStore();

    const strategy = useMemo(() => {
        if (!activeWorkspace) return null;
        return getByWorkspace(activeWorkspace.id) || null;
    }, [activeWorkspace, strategies]);

    function handleInit() {
        if (!activeWorkspace) return;
        createStrategy({ workspaceId: activeWorkspace.id });
    }

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">Strategy Canvas</p>
                <h1 className="mt-2 text-3xl font-black text-white">Channel Strategy Canvas</h1>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-white/55">
                    แผนที่ช่องของคุณในหน้าเดียว — กำหนด Mission, Content Pillars, Target Persona, Brand Voice และ Differentiator เพื่อเป็นฐานสำหรับทุกคอนเทนต์ที่จะทำ
                </p>
            </div>

            {!activeWorkspace ? (
                <div className="rounded-3xl border border-dashed border-white/10 bg-[#11111f] p-8 text-center shadow-xl">
                    <p className="text-sm text-white/45">สร้าง workspace ที่หน้า <Link href="/youtube/channels" className="text-purple-200 underline underline-offset-2">Channels</Link> ก่อน แล้วกลับมาวาง Strategy</p>
                </div>
            ) : !strategy ? (
                <div className="rounded-3xl border border-dashed border-white/10 bg-[#11111f] p-10 text-center shadow-xl">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-300">
                        <Compass size={28} />
                    </div>
                    <h3 className="text-lg font-bold text-white">ยังไม่มี Strategy Canvas สำหรับ "{activeWorkspace.name}"</h3>
                    <p className="mx-auto mt-2 max-w-md text-sm text-white/40">กดปุ่มด้านล่างเพื่อสร้าง Canvas แล้วเริ่มกำหนดทิศทางช่อง</p>
                    <button type="button" onClick={handleInit} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white transition hover:from-purple-500 hover:to-fuchsia-500">
                        <Sparkles size={16} />
                        สร้าง Strategy Canvas
                    </button>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs text-white/30">Canvas for: <span className="text-white/60">{activeWorkspace.name}</span></p>
                            <p className="text-[10px] text-white/20">Updated: {formatTime(strategy.updatedAt)}</p>
                        </div>
                    </div>

                    {/* Row 1: Mission + Value Prop */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                            <div className="mb-4 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-300"><Crosshair size={18} /></div>
                                <div>
                                    <h2 className="text-base font-bold text-white">Channel Mission</h2>
                                    <p className="text-xs text-white/35">ช่องนี้มีไว้เพื่ออะไร? คนดูจะได้อะไรจากการติดตาม?</p>
                                </div>
                            </div>
                            <textarea
                                value={strategy.channelMission}
                                onChange={(e) => updateStrategy(strategy.id, { channelMission: e.target.value })}
                                rows={4}
                                className={inputClass}
                                placeholder="เช่น ช่องนี้ช่วยให้คนวัยทำงานเข้าใจจิตวิทยาเบื้องหลังชีวิตประจำวัน เพื่อตัดสินใจดีขึ้นในทุกมิติ"
                            />
                        </div>

                        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                            <div className="mb-4 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300"><Sparkles size={18} /></div>
                                <div>
                                    <h2 className="text-base font-bold text-white">Value Proposition</h2>
                                    <p className="text-xs text-white/35">ทำไมคนต้องดูช่องคุณแทนที่จะดูช่องอื่น?</p>
                                </div>
                            </div>
                            <textarea
                                value={strategy.valueProposition}
                                onChange={(e) => updateStrategy(strategy.id, { valueProposition: e.target.value })}
                                rows={4}
                                className={inputClass}
                                placeholder="เช่น อธิบายจิตวิทยาด้วยตัวอย่างจากชีวิตจริงคนไทย ไม่ใช้ศัพท์วิชาการ ดูจบใน 8 นาทีใช้ได้เลย"
                            />
                        </div>
                    </div>

                    {/* Row 2: Content Pillars */}
                    <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-300"><Target size={18} /></div>
                                <div>
                                    <h2 className="text-base font-bold text-white">Content Pillars</h2>
                                    <p className="text-xs text-white/35">แกนหลัก 3-5 หัวข้อที่ช่องจะหมุนวน — ทุกคลิปต้องอยู่ในแกนใดแกนหนึ่ง</p>
                                </div>
                            </div>
                            {strategy.contentPillars.length < 6 && (
                                <button type="button" onClick={() => addPillar(strategy.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs text-blue-200 transition hover:bg-blue-500/20">
                                    <Plus size={13} /> เพิ่ม Pillar
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {strategy.contentPillars.map((pillar, idx) => (
                                <div key={pillar.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                                    <div className="mb-3 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="h-3 w-3 rounded-full" style={{ backgroundColor: pillar.color }} />
                                            <span className="text-[10px] uppercase tracking-widest text-white/30">Pillar {idx + 1}</span>
                                        </div>
                                        {strategy.contentPillars.length > 1 && (
                                            <button type="button" onClick={() => removePillar(strategy.id, pillar.id)} className="text-white/20 transition hover:text-red-300"><Trash2 size={13} /></button>
                                        )}
                                    </div>
                                    <div className="space-y-3">
                                        <div>
                                            <label className={labelClass}>ชื่อ Pillar</label>
                                            <input value={pillar.name} onChange={(e) => updatePillar(strategy.id, pillar.id, { name: e.target.value })} className={inputClass} placeholder="เช่น จิตวิทยาความรัก" />
                                        </div>
                                        <div>
                                            <label className={labelClass}>คำอธิบาย</label>
                                            <input value={pillar.description} onChange={(e) => updatePillar(strategy.id, pillar.id, { description: e.target.value })} className={inputClass} placeholder="ขอบเขตของ pillar นี้" />
                                        </div>
                                        <div>
                                            <label className={labelClass}>ตัวอย่างหัวข้อ</label>
                                            <textarea value={pillar.exampleTopics} onChange={(e) => updatePillar(strategy.id, pillar.id, { exampleTopics: e.target.value })} rows={2} className={inputClass} placeholder="หัวข้อที่เคยทำหรืออยากทำ คั่นด้วย comma" />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Row 3: Target Persona */}
                    <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300"><Users size={18} /></div>
                            <div>
                                <h2 className="text-base font-bold text-white">Target Persona</h2>
                                <p className="text-xs text-white/35">คนดูในอุดมคติของคุณคือใคร? ยิ่งชัดยิ่งทำคอนเทนต์ตรงจุด</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label className={labelClass}>Persona Description</label>
                                <textarea value={strategy.targetPersona} onChange={(e) => updateStrategy(strategy.id, { targetPersona: e.target.value })} rows={3} className={inputClass} placeholder="เช่น พนักงานออฟฟิศหญิง อายุ 25-34 สนใจพัฒนาตัวเอง ชอบดูคลิปก่อนนอน" />
                            </div>
                            <div className="space-y-4">
                                <div>
                                    <label className={labelClass}>Age Range</label>
                                    <input value={strategy.personaAge} onChange={(e) => updateStrategy(strategy.id, { personaAge: e.target.value })} className={inputClass} placeholder="25-34" />
                                </div>
                                <div>
                                    <label className={labelClass}>Pain Points (ปัญหาที่เขามี)</label>
                                    <textarea value={strategy.personaPainPoints} onChange={(e) => updateStrategy(strategy.id, { personaPainPoints: e.target.value })} rows={2} className={inputClass} placeholder="เหนื่อยจากงาน ไม่รู้จะพัฒนาตัวเองยังไง ความสัมพันธ์ไม่ราบรื่น" />
                                </div>
                            </div>
                        </div>
                        <div className="mt-4">
                            <label className={labelClass}>Desires (สิ่งที่เขาอยากได้)</label>
                            <textarea value={strategy.personaDesires} onChange={(e) => updateStrategy(strategy.id, { personaDesires: e.target.value })} rows={2} className={inputClass} placeholder="อยากเข้าใจตัวเอง อยากมี relationship ที่ดี อยาก productive มากขึ้น" />
                        </div>
                    </div>

                    {/* Row 4: Brand Voice + Differentiator */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                            <div className="mb-4 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pink-500/15 text-pink-300"><Megaphone size={18} /></div>
                                <div>
                                    <h2 className="text-base font-bold text-white">Brand Voice</h2>
                                    <p className="text-xs text-white/35">น้ำเสียงของช่องเป็นยังไง? formal, casual, สนุก, จริงจัง?</p>
                                </div>
                            </div>
                            <textarea
                                value={strategy.brandVoice}
                                onChange={(e) => updateStrategy(strategy.id, { brandVoice: e.target.value })}
                                rows={4}
                                className={inputClass}
                                placeholder="เช่น พูดแบบเพื่อนคุย ไม่สอน ไม่อวดรู้ ใช้ภาษาง่ายๆ มีอารมณ์ขัน"
                            />
                        </div>

                        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                            <div className="mb-4 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-500/15 text-red-300"><Crosshair size={18} /></div>
                                <div>
                                    <h2 className="text-base font-bold text-white">Differentiator</h2>
                                    <p className="text-xs text-white/35">อะไรที่ทำให้ช่องคุณต่างจากช่องอื่นในหมวดเดียวกัน?</p>
                                </div>
                            </div>
                            <textarea
                                value={strategy.differentiator}
                                onChange={(e) => updateStrategy(strategy.id, { differentiator: e.target.value })}
                                rows={4}
                                className={inputClass}
                                placeholder="เช่น ใช้ case study จากคนไทยจริงๆ ไม่แปลจากต่างประเทศ + มี action step ท้ายคลิปทุกครั้ง"
                            />
                        </div>
                    </div>

                    {/* Row 5: Goals */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                            <h2 className="mb-3 text-base font-bold text-white">Weekly Execution Goal</h2>
                            <textarea
                                value={strategy.weeklyGoal}
                                onChange={(e) => updateStrategy(strategy.id, { weeklyGoal: e.target.value })}
                                rows={3}
                                className={inputClass}
                                placeholder="เช่น ลงคลิป 3 ตัว/สัปดาห์ (จ-พ-ศ) + Shorts 2 ตัว + Community Post 1 ครั้ง"
                            />
                        </div>
                        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl">
                            <h2 className="mb-3 text-base font-bold text-white">Long-term Vision (6-12 เดือน)</h2>
                            <textarea
                                value={strategy.longTermVision}
                                onChange={(e) => updateStrategy(strategy.id, { longTermVision: e.target.value })}
                                rows={3}
                                className={inputClass}
                                placeholder="เช่น 50K subs ใน 6 เดือน, เปิดคอร์สออนไลน์, ได้ brand deal แรก"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
