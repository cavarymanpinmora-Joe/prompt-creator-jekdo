'use client';

import Link from 'next/link';
import { ArrowRight, BarChart3, Bot, Compass, Target, Tv, WandSparkles } from 'lucide-react';
import { useYoutubeWorkspaceStore } from '@/lib/youtube-store';
import { useYoutubeUploaderStore } from '@/lib/youtube-uploader-store';
import { useYoutubeAnalyzerStore } from '@/lib/youtube-analyzer-store';

const moduleCards = [
    {
        href: '/youtube/strategy',
        title: 'Strategy Canvas',
        icon: Compass,
        text: 'กำหนด Mission, Content Pillars, Persona และ Brand Voice ของช่องในหน้าเดียว เป็นฐานสำหรับทุกคอนเทนต์',
        accent: 'from-purple-500/20 to-purple-900/10 border-purple-500/20 text-purple-200',
    },
    {
        href: '/youtube/channels',
        title: 'Workspace Hub',
        icon: BarChart3,
        text: 'ศูนย์รวมช่องของคุณและช่องคู่แข่ง ใช้เป็นฐานสำหรับ uploader, dashboard และ competitor analysis ทุกอย่างในระบบ',
        accent: 'from-blue-500/20 to-blue-900/10 border-blue-500/20 text-blue-200',
    },
    {
        href: '/youtube/analyzer',
        title: 'Competitor Analyzer',
        icon: Target,
        text: 'เอาลิงก์ช่องคนอื่นมาแตก pattern ว่าเขาโตจากหัวข้อ, packaging, ความถี่โพสต์ และ format อะไร',
        accent: 'from-amber-500/20 to-amber-900/10 border-amber-500/20 text-amber-200',
    },
    {
        href: '/youtube/uploader',
        title: 'Uploader',
        icon: Tv,
        text: 'อัปโหลดวิดีโอ, ตั้งเวลาโพสต์, จัดการ thumbnail และ metadata หลายช่องจากหน้าเดียว',
        accent: 'from-red-500/20 to-red-900/10 border-red-500/20 text-red-200',
    },
];

export default function YoutubePage() {
    const { workspaces } = useYoutubeWorkspaceStore();
    const { uploads } = useYoutubeUploaderStore();
    const { sessions } = useYoutubeAnalyzerStore();

    const myChannels = workspaces.filter((w) => w.kind === 'mine').length;
    const competitorChannels = workspaces.filter((w) => w.kind === 'competitor').length;
    const uploadDrafts = uploads.filter((u) => u.status === 'draft' || u.status === 'queued').length;
    const analyzerSessions = sessions.length;

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1 text-xs text-red-200">
                            <WandSparkles size={14} />
                            Phase 1 Scaffold · Isolated from existing Studio flow
                        </div>
                        <h1 className="text-3xl font-black text-white">YouTube Intelligence Hub</h1>
                        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/55">
                            โมดูลใหม่สำหรับบริหารหลายช่อง YouTube, แยกช่องตัวเองกับช่องคู่แข่ง, วางระบบ uploader และสร้างฐานสำหรับ dashboard + competitor analysis ในขั้นต่อไป
                        </p>
                    </div>
                    <div className="grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                            <p className="text-xs uppercase tracking-widest text-white/30">My Channels</p>
                            <p className="mt-2 text-2xl font-black text-white">{myChannels}</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                            <p className="text-xs uppercase tracking-widest text-white/30">Competitors</p>
                            <p className="mt-2 text-2xl font-black text-white">{competitorChannels}</p>
                        </div>
                        <div className="rounded-2xl border border-blue-500/15 bg-blue-500/[0.04] p-4">
                            <p className="text-xs uppercase tracking-widest text-blue-200/40">Upload Queue</p>
                            <p className="mt-2 text-2xl font-black text-blue-200">{uploadDrafts}</p>
                        </div>
                        <div className="rounded-2xl border border-amber-500/15 bg-amber-500/[0.04] p-4">
                            <p className="text-xs uppercase tracking-widest text-amber-200/40">Analyses</p>
                            <p className="mt-2 text-2xl font-black text-amber-200">{analyzerSessions}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
                <Link href="/youtube/channels" className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl transition hover:border-red-500/25 hover:bg-[#141425]">
                    <p className="text-xs uppercase tracking-widest text-red-200/70">Step 1</p>
                    <h3 className="mt-2 text-lg font-bold text-white">สร้าง Workspace</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">แยกช่องตัวเอง + คู่แข่ง</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm text-red-200">Channels <ArrowRight size={15} /></span>
                </Link>
                <Link href="/youtube/strategy" className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl transition hover:border-purple-500/25 hover:bg-[#141425]">
                    <p className="text-xs uppercase tracking-widest text-purple-200/70">Step 2</p>
                    <h3 className="mt-2 text-lg font-bold text-white">วาง Strategy</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">Mission, Pillars, Persona</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm text-purple-200">Strategy <ArrowRight size={15} /></span>
                </Link>
                <Link href="/youtube/analyzer" className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl transition hover:border-amber-500/25 hover:bg-[#141425]">
                    <p className="text-xs uppercase tracking-widest text-amber-200/70">Step 3</p>
                    <h3 className="mt-2 text-lg font-bold text-white">วิเคราะห์ช่อง</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">แตก pattern คู่แข่ง + ช่องตัวเอง</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm text-amber-200">Analyzer <ArrowRight size={15} /></span>
                </Link>
                <Link href="/youtube/uploader" className="rounded-3xl border border-white/10 bg-[#11111f] p-5 shadow-xl transition hover:border-blue-500/25 hover:bg-[#141425]">
                    <p className="text-xs uppercase tracking-widest text-blue-200/70">Step 4</p>
                    <h3 className="mt-2 text-lg font-bold text-white">Upload + Schedule</h3>
                    <p className="mt-2 text-sm leading-6 text-white/50">เตรียม metadata + คิว upload</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm text-blue-200">Uploader <ArrowRight size={15} /></span>
                </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 2xl:grid-cols-4">
                {moduleCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <Link key={card.title} href={card.href} className={`rounded-3xl border bg-gradient-to-br p-5 transition hover:scale-[1.01] ${card.accent}`}>
                            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-black/20">
                                <Icon size={20} />
                            </div>
                            <h3 className="text-base font-bold text-white">{card.title}</h3>
                            <p className="mt-2 text-sm leading-6 text-white/65">{card.text}</p>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
