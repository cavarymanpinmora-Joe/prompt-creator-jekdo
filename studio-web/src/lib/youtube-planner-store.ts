import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { userScopedStorage, registerStoreForRehydration } from '@/lib/user-scoped-storage';

export type ContentStatus = 'idea' | 'script' | 'filmed' | 'edited' | 'scheduled' | 'published';

export const CONTENT_STATUSES: Array<{ value: ContentStatus; label: string; color: string }> = [
    { value: 'idea', label: 'Idea', color: '#a855f7' },
    { value: 'script', label: 'Script', color: '#3b82f6' },
    { value: 'filmed', label: 'Filmed', color: '#f59e0b' },
    { value: 'edited', label: 'Edited', color: '#10b981' },
    { value: 'scheduled', label: 'Scheduled', color: '#06b6d4' },
    { value: 'published', label: 'Published', color: '#6b7280' },
];

export interface ContentItem {
    id: string;
    workspaceId: string;
    pillarId: string;
    pillarName: string;
    title: string;
    angle: string;
    format: string;
    targetDate: string;
    status: ContentStatus;
    hookIdea: string;
    thumbnailIdea: string;
    notes: string;
    createdAt: number;
    updatedAt: number;
}

interface CreateContentInput {
    workspaceId: string;
    pillarId?: string;
    pillarName?: string;
    title: string;
    angle?: string;
    format?: string;
    targetDate?: string;
    status?: ContentStatus;
    hookIdea?: string;
    thumbnailIdea?: string;
    notes?: string;
}

interface YoutubePlannerState {
    items: ContentItem[];
    addItem: (input: CreateContentInput) => void;
    updateItem: (id: string, patch: Partial<ContentItem>) => void;
    moveStatus: (id: string, status: ContentStatus) => void;
    removeItem: (id: string) => void;
}

function makeId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `yt-plan-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useYoutubePlannerStore = create<YoutubePlannerState>()(
    persist(
        (set) => ({
            items: [],

            addItem: (input) => set((state) => {
                const now = Date.now();
                const item: ContentItem = {
                    id: makeId(),
                    workspaceId: input.workspaceId,
                    pillarId: input.pillarId || '',
                    pillarName: input.pillarName || '',
                    title: input.title.trim(),
                    angle: input.angle?.trim() || '',
                    format: input.format?.trim() || '',
                    targetDate: input.targetDate || '',
                    status: input.status || 'idea',
                    hookIdea: input.hookIdea?.trim() || '',
                    thumbnailIdea: input.thumbnailIdea?.trim() || '',
                    notes: input.notes?.trim() || '',
                    createdAt: now,
                    updatedAt: now,
                };
                return { items: [item, ...state.items] };
            }),

            updateItem: (id, patch) => set((state) => ({
                items: state.items.map((item) =>
                    item.id === id ? { ...item, ...patch, updatedAt: Date.now() } : item
                ),
            })),

            moveStatus: (id, status) => set((state) => ({
                items: state.items.map((item) =>
                    item.id === id ? { ...item, status, updatedAt: Date.now() } : item
                ),
            })),

            removeItem: (id) => set((state) => ({
                items: state.items.filter((item) => item.id !== id),
            })),
        }),
        { name: 'youtube-planner', storage: createJSONStorage(() => userScopedStorage) }
    )
);

registerStoreForRehydration(() => useYoutubePlannerStore.persist.rehydrate());
