import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { userScopedStorage, registerStoreForRehydration } from '@/lib/user-scoped-storage';

export interface VideoPerformance {
    id: string;
    workspaceId: string;
    pillarId: string;
    pillarName: string;
    title: string;
    publishedDate: string;
    format: string;
    views: string;
    ctr: string;
    avgRetention: string;
    likes: string;
    comments: string;
    newSubs: string;
    impressions: string;
    whatWorked: string;
    whatDidnt: string;
    lessonLearned: string;
    createdAt: number;
    updatedAt: number;
}

interface CreatePerformanceInput {
    workspaceId: string;
    pillarId?: string;
    pillarName?: string;
    title: string;
    publishedDate?: string;
    format?: string;
    views?: string;
    ctr?: string;
    avgRetention?: string;
    likes?: string;
    comments?: string;
    newSubs?: string;
    impressions?: string;
    whatWorked?: string;
    whatDidnt?: string;
    lessonLearned?: string;
}

interface YoutubePerformanceState {
    entries: VideoPerformance[];
    addEntry: (input: CreatePerformanceInput) => void;
    updateEntry: (id: string, patch: Partial<VideoPerformance>) => void;
    removeEntry: (id: string) => void;
}

function makeId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `yt-perf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useYoutubePerformanceStore = create<YoutubePerformanceState>()(
    persist(
        (set) => ({
            entries: [],

            addEntry: (input) => set((state) => {
                const now = Date.now();
                const entry: VideoPerformance = {
                    id: makeId(),
                    workspaceId: input.workspaceId,
                    pillarId: input.pillarId || '',
                    pillarName: input.pillarName || '',
                    title: input.title.trim(),
                    publishedDate: input.publishedDate || '',
                    format: input.format || 'Long-form',
                    views: input.views || '',
                    ctr: input.ctr || '',
                    avgRetention: input.avgRetention || '',
                    likes: input.likes || '',
                    comments: input.comments || '',
                    newSubs: input.newSubs || '',
                    impressions: input.impressions || '',
                    whatWorked: input.whatWorked || '',
                    whatDidnt: input.whatDidnt || '',
                    lessonLearned: input.lessonLearned || '',
                    createdAt: now,
                    updatedAt: now,
                };
                return { entries: [entry, ...state.entries] };
            }),

            updateEntry: (id, patch) => set((state) => ({
                entries: state.entries.map((e) =>
                    e.id === id ? { ...e, ...patch, updatedAt: Date.now() } : e
                ),
            })),

            removeEntry: (id) => set((state) => ({
                entries: state.entries.filter((e) => e.id !== id),
            })),
        }),
        { name: 'youtube-performance', storage: createJSONStorage(() => userScopedStorage) }
    )
);

registerStoreForRehydration(() => useYoutubePerformanceStore.persist.rehydrate());
