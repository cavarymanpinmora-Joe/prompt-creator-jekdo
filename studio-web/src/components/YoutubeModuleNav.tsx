'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Bot, Brain, CalendarDays, LayoutDashboard, RadioTower, TrendingUp, Tv } from 'lucide-react';

const items = [
    { href: '/youtube', label: 'Overview', icon: LayoutDashboard },
    // { href: '/youtube/channels', label: 'Channels', icon: RadioTower },
    // { href: '/youtube/planner', label: 'Planner', icon: CalendarDays },
    // { href: '/youtube/coach', label: 'AI Coach', icon: Bot },
    { href: '/youtube/intelligence', label: 'Intelligence', icon: Brain },
    // { href: '/youtube/performance', label: 'Performance', icon: TrendingUp },
    // { href: '/youtube/analyzer', label: 'Analyzer', icon: BarChart3 },
    { href: '/youtube/uploader', label: 'Uploader', icon: Tv },
];

export default function YoutubeModuleNav() {
    const pathname = usePathname();

    return (
        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-3 shadow-xl">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">YouTube Module</p>
                    <h2 className="mt-1 text-lg font-bold text-white">Workspace + Uploader + Analyzer</h2>
                    <p className="mt-1 text-sm text-white/40">โมดูลนี้แยกจาก flow เดิมของ Studio และขยายต่อเป็นระบบ YouTube หลายช่องได้</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {items.map((item) => {
                        const Icon = item.icon;
                        const active = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${active
                                    ? 'border-red-500/40 bg-red-500/15 text-red-200'
                                    : 'border-white/10 bg-white/[0.04] text-white/55 hover:bg-white/[0.07] hover:text-white'
                                    }`}
                            >
                                <Icon size={15} />
                                {item.label}
                            </Link>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
