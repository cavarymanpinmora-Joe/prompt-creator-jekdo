'use client';

import YoutubeWorkspaceHub from '@/components/YoutubeWorkspaceHub';

export default function YoutubeChannelsPage() {
    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#121228] via-[#10101f] to-[#15152d] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/25">Channels</p>
                <h1 className="mt-2 text-3xl font-black text-white">Channel Workspace Manager</h1>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-white/55">
                    เชื่อมต่อช่อง YouTube แล้วระบบจะสร้าง Workspace อัตโนมัติ ข้อมูลช่อง, สถิติ และทุกฟีเจอร์พร้อมใช้งานทันที
                </p>
            </div>

            <YoutubeWorkspaceHub />
        </div>
    );
}
