'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Settings, NotebookPen, LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSettingsStore } from '@/lib/store';
import SettingsModal from './SettingsModal';
import NotePanel from './NotePanel';

const NAV_GROUPS = [
    {
        label: 'TOOLS',
        items: [
            { href: '/assistant', icon: '🏭', label: 'System Factory' },
            { href: '/story', icon: '🎙️', label: 'Story Engine' },
        ],
    },
    {
        label: 'CREATIVE',
        items: [
            { href: '/studio', icon: '🎙️', label: 'Podcast' },
            { href: '/fashion', icon: '👗', label: 'Fashion' },
        ],
    },
];

const INACTIVITY_LOGOUT_MS = 60 * 60 * 1000;

export default function Sidebar() {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [showNotes, setShowNotes] = useState(false);
    const [openWithForm, setOpenWithForm] = useState(false);
    const supabase = createClient();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = '/login';
    };

    // Auto-load settings from cloud on first mount
    useEffect(() => {
        (async () => {
            try {
                const res = await fetch('/api/user/settings');
                if (!res.ok) return;
                const cloud = await res.json();
                if (cloud && Object.keys(cloud).length > 0) {
                    const local = useSettingsStore.getState();
                    // If local has no API keys set, apply cloud settings
                    if (!local.geminiApiKey && !local.kieApiKey && !local.openaiApiKey && !local.wavespeedLlmApiKey) {
                        useSettingsStore.getState().setSettings(cloud);
                    }
                }
            } catch { /* offline, skip */ }
        })();
    }, []);

    // N = toggle panel | Alt+N = เปิดพร้อม form เพิ่ม note
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement).tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

            if (e.altKey && (e.key === 'n' || e.key === 'N')) {
                e.preventDefault();
                setOpenWithForm(true);
                setShowNotes(true);
            } else if (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'n' || e.key === 'N')) {
                setOpenWithForm(false);
                setShowNotes(prev => !prev);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        if (pathname.startsWith('/login')) return;

        let timeoutId: number | null = null;
        let signingOut = false;

        const resetTimer = () => {
            if (signingOut) return;
            if (timeoutId) window.clearTimeout(timeoutId);

            timeoutId = window.setTimeout(async () => {
                if (signingOut) return;
                signingOut = true;
                await supabase.auth.signOut();
                window.location.href = '/login';
            }, INACTIVITY_LOGOUT_MS);
        };

        const events: Array<keyof WindowEventMap> = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
        events.forEach((eventName) => window.addEventListener(eventName, resetTimer));
        resetTimer();

        return () => {
            if (timeoutId) window.clearTimeout(timeoutId);
            events.forEach((eventName) => window.removeEventListener(eventName, resetTimer));
        };
    }, [pathname]);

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

                {/* Bottom actions: Notes + Settings + Collapse */}
                <div className="border-t border-white/8 p-2 shrink-0 space-y-1">
                    {/* Notes button */}
                    <button
                        onClick={() => { setOpenWithForm(false); setShowNotes(true); }}
                        title={collapsed ? 'Notes (Alt+N)' : undefined}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/45 hover:text-white hover:bg-white/6 transition-colors text-sm font-medium group"
                    >
                        <NotebookPen size={16} className="shrink-0" />
                        {!collapsed && (
                            <>
                                <span>Notes</span>
                                <kbd className="ml-auto text-[9px] px-1.5 py-0.5 bg-white/6 rounded text-white/20 font-mono group-hover:bg-white/10 transition-colors">Alt+N</kbd>
                            </>
                        )}
                    </button>

                    {/* Settings button */}
                    <button
                        onClick={() => setShowSettings(true)}
                        title={collapsed ? 'ตั้งค่า' : undefined}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/45 hover:text-white hover:bg-white/6 transition-colors text-sm font-medium"
                    >
                        <Settings size={16} className="shrink-0" />
                        {!collapsed && <span>ตั้งค่า</span>}
                    </button>

                    {/* Logout button */}
                    <button
                        onClick={handleLogout}
                        title={collapsed ? 'ออกจากระบบ' : undefined}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-400/60 hover:text-red-400 hover:bg-red-400/10 transition-colors text-sm font-medium"
                    >
                        <LogOut size={16} className="shrink-0" />
                        {!collapsed && <span>ออกจากระบบ</span>}
                    </button>

                    {/* Collapse toggle */}
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-white/30 hover:text-white/70 hover:bg-white/6 transition-colors text-sm"
                    >
                        <span className={`transition-transform ${collapsed ? 'rotate-180' : ''}`}>◀</span>
                        {!collapsed && <span className="text-xs">Collapse</span>}
                    </button>
                </div>

                {/* Modals */}
                {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
            </aside>

            {/* Note Panel */}
            {showNotes && <NotePanel onClose={() => { setShowNotes(false); setOpenWithForm(false); }} openWithForm={openWithForm} />}

            {/* Spacer — pushes main content right */}
            <div className={`shrink-0 transition-all duration-300 ${collapsed ? 'w-[60px]' : 'w-[220px]'}`} />
        </>
    );
}
