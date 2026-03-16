'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
    { href: '/studio', label: 'AI Studio', icon: '🎬' },
    { href: '/assistant', label: 'AI Assistant', icon: '🤖' },
    { href: '/story', label: 'Story Engine', icon: '🎙️' },
    { href: '/fashion', label: 'Fashion', icon: '👗' },
];

export default function Navbar() {
    const pathname = usePathname();

    // Hide nav on landing page
    if (pathname === '/') return null;

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a1a]/90 backdrop-blur border-b border-white/10 h-[52px] flex items-center px-4">
            <Link href="/" className="flex items-center gap-2 mr-6 shrink-0">
                <span className="text-xl">🎬</span>
                <span className="font-bold text-sm text-white/80 hidden sm:block">VAS Suite</span>
            </Link>

            <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
                {NAV_ITEMS.map((item) => {
                    const active = pathname.startsWith(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap
                                ${active
                                    ? 'bg-purple-600/40 text-white border border-purple-500/50'
                                    : 'text-white/50 hover:text-white hover:bg-white/8'
                                }`}
                        >
                            <span>{item.icon}</span>
                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
