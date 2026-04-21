import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ContentPillar {
    id: string;
    name: string;
    description: string;
    color: string;
    exampleTopics: string;
}

export interface YoutubeStrategy {
    id: string;
    workspaceId: string;
    channelMission: string;
    valueProposition: string;
    brandVoice: string;
    targetPersona: string;
    personaAge: string;
    personaPainPoints: string;
    personaDesires: string;
    contentPillars: ContentPillar[];
    differentiator: string;
    weeklyGoal: string;
    longTermVision: string;
    createdAt: number;
    updatedAt: number;
}

interface CreateStrategyInput {
    workspaceId: string;
}

const PILLAR_COLORS = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#a855f7'];

function makeId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `yt-strat-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function makePillarId() {
    return `pillar-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface YoutubeStrategyState {
    strategies: YoutubeStrategy[];
    getByWorkspace: (workspaceId: string) => YoutubeStrategy | undefined;
    createStrategy: (input: CreateStrategyInput) => YoutubeStrategy;
    updateStrategy: (id: string, patch: Partial<YoutubeStrategy>) => void;
    addPillar: (strategyId: string) => void;
    updatePillar: (strategyId: string, pillarId: string, patch: Partial<ContentPillar>) => void;
    removePillar: (strategyId: string, pillarId: string) => void;
    removeStrategy: (id: string) => void;
}

export const useYoutubeStrategyStore = create<YoutubeStrategyState>()(
    persist(
        (set, get) => ({
            strategies: [],

            getByWorkspace: (workspaceId) => {
                return get().strategies.find((s) => s.workspaceId === workspaceId);
            },

            createStrategy: (input) => {
                const now = Date.now();
                const strategy: YoutubeStrategy = {
                    id: makeId(),
                    workspaceId: input.workspaceId,
                    channelMission: '',
                    valueProposition: '',
                    brandVoice: '',
                    targetPersona: '',
                    personaAge: '',
                    personaPainPoints: '',
                    personaDesires: '',
                    contentPillars: [
                        { id: makePillarId(), name: '', description: '', color: PILLAR_COLORS[0], exampleTopics: '' },
                        { id: makePillarId(), name: '', description: '', color: PILLAR_COLORS[1], exampleTopics: '' },
                        { id: makePillarId(), name: '', description: '', color: PILLAR_COLORS[2], exampleTopics: '' },
                    ],
                    differentiator: '',
                    weeklyGoal: '',
                    longTermVision: '',
                    createdAt: now,
                    updatedAt: now,
                };
                set((state) => ({ strategies: [strategy, ...state.strategies] }));
                return strategy;
            },

            updateStrategy: (id, patch) => set((state) => ({
                strategies: state.strategies.map((s) =>
                    s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s
                ),
            })),

            addPillar: (strategyId) => set((state) => ({
                strategies: state.strategies.map((s) => {
                    if (s.id !== strategyId) return s;
                    const colorIdx = s.contentPillars.length % PILLAR_COLORS.length;
                    return {
                        ...s,
                        contentPillars: [...s.contentPillars, {
                            id: makePillarId(),
                            name: '',
                            description: '',
                            color: PILLAR_COLORS[colorIdx],
                            exampleTopics: '',
                        }],
                        updatedAt: Date.now(),
                    };
                }),
            })),

            updatePillar: (strategyId, pillarId, patch) => set((state) => ({
                strategies: state.strategies.map((s) => {
                    if (s.id !== strategyId) return s;
                    return {
                        ...s,
                        contentPillars: s.contentPillars.map((p) =>
                            p.id === pillarId ? { ...p, ...patch } : p
                        ),
                        updatedAt: Date.now(),
                    };
                }),
            })),

            removePillar: (strategyId, pillarId) => set((state) => ({
                strategies: state.strategies.map((s) => {
                    if (s.id !== strategyId) return s;
                    return {
                        ...s,
                        contentPillars: s.contentPillars.filter((p) => p.id !== pillarId),
                        updatedAt: Date.now(),
                    };
                }),
            })),

            removeStrategy: (id) => set((state) => ({
                strategies: state.strategies.filter((s) => s.id !== id),
            })),
        }),
        { name: 'youtube-strategy' }
    )
);
