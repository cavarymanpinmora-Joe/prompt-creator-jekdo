import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { userScopedStorage, registerStoreForRehydration } from '@/lib/user-scoped-storage';
import { useYoutubeWorkspaceStore } from '@/lib/youtube-store';

export interface YoutubeAnalyzerSession {
    id: string;
    workspaceId: string;
    channelUrl: string;
    channelName: string;
    subscriberRange: string;
    avgViews: string;
    topicClusters: string;
    packagingNotes: string;
    titlePatterns: string;
    thumbnailPatterns: string;
    formatBreakdown: string;
    cadenceNotes: string;
    strengths: string;
    weaknesses: string;
    opportunities: string;
    whatToSteal: string;
    nextActions: string;
    createdAt: number;
    updatedAt: number;
}

interface CreateAnalyzerSessionInput {
    workspaceId: string;
    channelUrl?: string;
    channelName?: string;
    subscriberRange?: string;
    avgViews?: string;
    topicClusters?: string;
    packagingNotes?: string;
    titlePatterns?: string;
    thumbnailPatterns?: string;
    formatBreakdown?: string;
    cadenceNotes?: string;
    strengths?: string;
    weaknesses?: string;
    opportunities?: string;
    whatToSteal?: string;
    nextActions?: string;
}

interface YoutubeAnalyzerState {
    sessions: YoutubeAnalyzerSession[];
    addSession: (input: CreateAnalyzerSessionInput) => void;
    updateSession: (id: string, patch: Partial<YoutubeAnalyzerSession>) => void;
    removeSession: (id: string) => void;
}

function makeId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `yt-analyzer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useYoutubeAnalyzerStore = create<YoutubeAnalyzerState>()(
    persist(
        (set) => ({
            sessions: [],
            addSession: (input) => set((state) => {
                const now = Date.now();
                const session: YoutubeAnalyzerSession = {
                    id: makeId(),
                    workspaceId: input.workspaceId,
                    channelUrl: input.channelUrl?.trim() || '',
                    channelName: input.channelName?.trim() || '',
                    subscriberRange: input.subscriberRange?.trim() || '',
                    avgViews: input.avgViews?.trim() || '',
                    topicClusters: input.topicClusters?.trim() || '',
                    packagingNotes: input.packagingNotes?.trim() || '',
                    titlePatterns: input.titlePatterns?.trim() || '',
                    thumbnailPatterns: input.thumbnailPatterns?.trim() || '',
                    formatBreakdown: input.formatBreakdown?.trim() || '',
                    cadenceNotes: input.cadenceNotes?.trim() || '',
                    strengths: input.strengths?.trim() || '',
                    weaknesses: input.weaknesses?.trim() || '',
                    opportunities: input.opportunities?.trim() || '',
                    whatToSteal: input.whatToSteal?.trim() || '',
                    nextActions: input.nextActions?.trim() || '',
                    createdAt: now,
                    updatedAt: now,
                };

                useYoutubeWorkspaceStore.getState().updateWorkspace(input.workspaceId, { lastAnalyzedAt: now });

                return {
                    sessions: [session, ...state.sessions],
                };
            }),
            updateSession: (id, patch) => set((state) => {
                const updatedAt = Date.now();
                const nextSessions = state.sessions.map((session) => (
                    session.id === id ? { ...session, ...patch, updatedAt } : session
                ));
                const updatedSession = nextSessions.find((session) => session.id === id);
                if (updatedSession) {
                    useYoutubeWorkspaceStore.getState().updateWorkspace(updatedSession.workspaceId, { lastAnalyzedAt: updatedAt });
                }
                return {
                    sessions: nextSessions,
                };
            }),
            removeSession: (id) => set((state) => ({
                sessions: state.sessions.filter((session) => session.id !== id),
            })),
        }),
        { name: 'youtube-analyzer', storage: createJSONStorage(() => userScopedStorage) }
    )
);

registerStoreForRehydration(() => useYoutubeAnalyzerStore.persist.rehydrate());
