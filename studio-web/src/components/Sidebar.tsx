'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const NAV_GROUPS = [
    {
        label: 'TOOLS',
        items: [
            { href: '/studio', icon: '🎬', label: 'AI Studio' },
            { href: '/studio/shorts-queue', icon: '📱', label: 'Shorts Queue' },
            { href: '/assistant', icon: '🏭', label: 'System Factory' },
            { href: '/story', icon: '🎙️', label: 'Story Engine' },
        ],
    },
    {
        label: 'CREATIVE',
        items: [
            { href: '/fashion', icon: '👗', label: 'Fashion' },
        ],
    },
];

export default function Sidebar() {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);

    if (pathname === '/') return null;

    return (
        <>
            {/* Sidebar */}
            <aside
                className={`fixed top-0 left-0 h-full z-40 flex flex-col bg-[#0d0d1f] border-r border-white/8 transition-all duration-300 ${collapsed ? 'w-[60px]' : 'w-[220px]'
                    }`}
            >
                {/* Logo */}
                <div className="flex items-center gap-3 px-4 h-14 border-b border-white/8 shrink-0">
                    <span className="text-xl shrink-0">🎬</span>
                    {!collapsed && (
                        <div className="overflow-hidden">
                            <p className="text-sm font-bold text-white leading-none">VAS Suite</p>
                            <p className="text-[10px] text-white/30 mt-0.5">Video Automation</p>
                        </div>
                    )}
                </div>

                {/* Nav groups */}
                <nav className="flex-1 overflow-y-auto py-4 space-y-5">
                    {NAV_GROUPS.map((group) => (
                        <div key={group.label}>
                            {!collapsed && (
                                <p className="px-4 mb-1 text-[10px] font-semibold text-white/25 tracking-widest uppercase">
                                    {group.label}
                                </p>
                            )}
                            <div className="space-y-0.5 px-2">
                                {group.items.map((item) => {
                                    const active = pathname.startsWith(item.href);
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            title={collapsed ? item.label : undefined}
                                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${active
                                                    ? 'bg-purple-600/30 text-white border border-purple-500/40'
                                                    : 'text-white/45 hover:text-white hover:bg-white/6'
                                                }`}
                                        >
                                            <span className="text-base shrink-0">{item.icon}</span>
                                            {!collapsed && (
                                                <span className="truncate">{item.label}</span>
                                            )}
                                            {!collapsed && active && (
                                                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0" />
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* Collapse toggle */}
                <div className="border-t border-white/8 p-2 shrink-0">
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-white/30 hover:text-white/70 hover:bg-white/6 transition-colors text-sm"
                    >
                        <span className={`transition-transform ${collapsed ? 'rotate-180' : ''}`}>◀</span>
                        {!collapsed && <span className="text-xs">Collapse</span>}
                    </button>
                </div>
            </aside>

            {/* Spacer — pushes main content right */}
            <div className={`shrink-0 transition-all duration-300 ${collapsed ? 'w-[60px]' : 'w-[220px]'}`} />
        </>
    );
}
