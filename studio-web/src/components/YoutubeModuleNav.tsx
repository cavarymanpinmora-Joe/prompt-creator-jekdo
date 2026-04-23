'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Brain, LayoutDashboard, Sparkles, Tv } from 'lucide-react';

const items = [
    { href: '/youtube', label: 'Overview', icon: LayoutDashboard },
    { href: '/youtube/intelligence', label: 'Intelligence', icon: Brain },
    { href: '/youtube/ai-tools', label: 'AI Growth', icon: Sparkles },
    { href: '/youtube/uploader', label: 'Uploader', icon: Tv },
];

export default function YoutubeModuleNav() {
    const pathname = usePathname();

    return (
        <div className="flex items-center justify-end gap-1 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-1">
            {items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-medium transition-all duration-200 ${
                            active
                                ? 'bg-white/[0.08] text-white shadow-sm'
                                : 'text-white/40 hover:text-white/70'
                        }`}
                    >
                        <Icon size={14} className={active ? 'text-red-400' : ''} />
                        {item.label}
                    </Link>
                );
            })}
        </div>
    );
}
