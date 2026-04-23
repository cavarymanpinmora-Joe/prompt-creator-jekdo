import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { userScopedStorage, registerStoreForRehydration } from '@/lib/user-scoped-storage';

export type YoutubeWorkspaceKind = 'mine' | 'competitor';
export type YoutubeWorkspaceStage = 'idea' | 'building' | 'active';

export interface YoutubeWorkspace {
    id: string;
    userId: string;
    name: string;
    url: string;
    handle: string;
    niche: string;
    kind: YoutubeWorkspaceKind;
    stage: YoutubeWorkspaceStage;
    notes: string;
    language: string;
    targetAudience: string;
    positioning: string;
    primaryGoal: string;
    uploadCadence: string;
    createdAt: number;
    lastAnalyzedAt?: number;
    lastUploadedAt?: number;
    youtubeChannelId?: string;
    youtubeThumbnail?: string;
}

interface CreateWorkspaceInput {
    name: string;
    userId?: string;
    url?: string;
    handle?: string;
    niche?: string;
    kind: YoutubeWorkspaceKind;
    stage?: YoutubeWorkspaceStage;
    notes?: string;
    language?: string;
    targetAudience?: string;
    positioning?: string;
    primaryGoal?: string;
    uploadCadence?: string;
    youtubeChannelId?: string;
    youtubeThumbnail?: string;
}

interface YoutubeWorkspaceState {
    workspaces: YoutubeWorkspace[];
    activeWorkspaceId: string;
    setActiveWorkspace: (id: string) => void;
    addWorkspace: (input: CreateWorkspaceInput) => void;
    updateWorkspace: (id: string, patch: Partial<YoutubeWorkspace>) => void;
    removeWorkspace: (id: string) => void;
}

function makeId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `yt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useYoutubeWorkspaceStore = create<YoutubeWorkspaceState>()(
    persist(
        (set) => ({
            workspaces: [],
            activeWorkspaceId: '',
            setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),
            addWorkspace: (input) => set((state) => {
                const workspace: YoutubeWorkspace = {
                    id: makeId(),
                    userId: input.userId || '',
                    name: input.name.trim(),
                    url: input.url?.trim() || '',
                    handle: input.handle?.trim() || '',
                    niche: input.niche?.trim() || '',
                    kind: input.kind,
                    stage: input.stage || 'idea',
                    notes: input.notes?.trim() || '',
                    language: input.language?.trim() || '',
                    targetAudience: input.targetAudience?.trim() || '',
                    positioning: input.positioning?.trim() || '',
                    primaryGoal: input.primaryGoal?.trim() || '',
                    uploadCadence: input.uploadCadence?.trim() || '',
                    youtubeChannelId: input.youtubeChannelId || '',
                    youtubeThumbnail: input.youtubeThumbnail || '',
                    createdAt: Date.now(),
                };
                return {
                    workspaces: [workspace, ...state.workspaces],
                    activeWorkspaceId: state.activeWorkspaceId || workspace.id,
                };
            }),
            updateWorkspace: (id, patch) => set((state) => ({
                workspaces: state.workspaces.map((workspace) => (
                    workspace.id === id ? { ...workspace, ...patch } : workspace
                )),
            })),
            removeWorkspace: (id) => set((state) => {
                const remaining = state.workspaces.filter((workspace) => workspace.id !== id);
                return {
                    workspaces: remaining,
                    activeWorkspaceId: state.activeWorkspaceId === id ? (remaining[0]?.id || '') : state.activeWorkspaceId,
                };
            }),
        }),
        { name: 'youtube-workspaces', storage: createJSONStorage(() => userScopedStorage) }
    )
);

registerStoreForRehydration(() => useYoutubeWorkspaceStore.persist.rehydrate());
