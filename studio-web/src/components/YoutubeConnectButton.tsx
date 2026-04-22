'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, Unplug, Youtube } from 'lucide-react';
import { useYoutubeWorkspaceStore } from '@/lib/youtube-store';
import { useAuthUser } from '@/lib/useAuthUser';

interface ChannelInfo {
    id: string;
    title: string;
    thumbnail: string;
    subscriberCount: string;
    videoCount: string;
    viewCount: string;
    customUrl: string;
}

export default function YoutubeConnectButton() {
    const [connected, setConnected] = useState(false);
    const [channel, setChannel] = useState<ChannelInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [disconnecting, setDisconnecting] = useState(false);
    const { userId } = useAuthUser();

    const syncWorkspace = useCallback((ch: ChannelInfo) => {
        if (!userId) return;
        const store = useYoutubeWorkspaceStore.getState();
        const existing = store.workspaces.find((w) => w.youtubeChannelId === ch.id);
        if (existing) {
            store.updateWorkspace(existing.id, {
                name: ch.title,
                handle: ch.customUrl || '',
                url: ch.customUrl ? `https://www.youtube.com/${ch.customUrl}` : '',
                youtubeThumbnail: ch.thumbnail || '',
            });
            store.setActiveWorkspace(existing.id);
        } else {
            store.addWorkspace({
                name: ch.title,
                userId,
                kind: 'mine',
                stage: 'active',
                handle: ch.customUrl || '',
                url: ch.customUrl ? `https://www.youtube.com/${ch.customUrl}` : '',
                youtubeChannelId: ch.id,
                youtubeThumbnail: ch.thumbnail || '',
            });
            const latest = useYoutubeWorkspaceStore.getState().workspaces;
            const created = latest.find((w) => w.youtubeChannelId === ch.id);
            if (created) store.setActiveWorkspace(created.id);
        }
    }, [userId]);

    const checkStatus = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/youtube/status');
            const data = await res.json();
            setConnected(data.connected);

            if (data.connected) {
                const chRes = await fetch('/api/youtube/channel');
                const chData = await chRes.json();
                if (chData.channel) {
                    setChannel(chData.channel);
                    syncWorkspace(chData.channel);
                }
            }
        } catch {
            setConnected(false);
        } finally {
            setLoading(false);
        }
    }, [syncWorkspace]);

    useEffect(() => {
        checkStatus();
    }, [checkStatus]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('yt_connected') === 'true') {
            checkStatus();
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, [checkStatus]);

    function handleConnect() {
        const origin = window.location.origin;
        window.location.href = `/api/auth/youtube?origin=${encodeURIComponent(origin)}`;
    }

    async function handleDisconnect() {
        setDisconnecting(true);
        try {
            await fetch('/api/youtube/status', { method: 'DELETE' });
            if (channel) {
                const store = useYoutubeWorkspaceStore.getState();
                const synced = store.workspaces.find((w) => w.youtubeChannelId === channel.id);
                if (synced) store.removeWorkspace(synced.id);
            }
            setConnected(false);
            setChannel(null);
        } finally {
            setDisconnecting(false);
        }
    }

    if (loading) {
        return (
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
                <Loader2 size={16} className="animate-spin text-white/30" />
                <span className="text-xs text-white/30">กำลังตรวจสอบ YouTube...</span>
            </div>
        );
    }

    if (connected && channel) {
        return (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-4">
                <div className="flex items-center gap-3">
                    {channel.thumbnail && (
                        <img src={channel.thumbnail} alt={channel.title} className="h-10 w-10 rounded-full" />
                    )}
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <Youtube size={14} className="text-red-400" />
                            <span className="truncate text-sm font-semibold text-white">{channel.title}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-[11px] text-white/40">
                            <span>{Number(channel.subscriberCount).toLocaleString()} subs</span>
                            <span>{Number(channel.videoCount).toLocaleString()} videos</span>
                            <span>{Number(channel.viewCount).toLocaleString()} views</span>
                        </div>
                    </div>
                    <button
                        onClick={handleDisconnect}
                        disabled={disconnecting}
                        className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-white/40 transition hover:bg-red-500/10 hover:text-red-200"
                    >
                        {disconnecting ? <Loader2 size={12} className="animate-spin" /> : <Unplug size={12} />}
                    </button>
                </div>
            </div>
        );
    }

    if (connected && !channel) {
        return (
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
                <div className="flex items-center gap-2">
                    <Youtube size={16} className="text-amber-300" />
                    <span className="text-xs text-amber-200">เชื่อมต่อแล้ว แต่ไม่พบข้อมูลช่อง</span>
                    <button
                        onClick={handleDisconnect}
                        className="ml-auto text-[11px] text-white/40 underline underline-offset-2 hover:text-red-200"
                    >
                        ตัดการเชื่อมต่อ
                    </button>
                </div>
            </div>
        );
    }

    return (
        <button
            onClick={handleConnect}
            className="inline-flex items-center gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-200 transition hover:bg-red-500/20"
        >
            <Youtube size={18} />
            Connect YouTube Channel
        </button>
    );
}
