import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ── Types ──────────────────────────────────────────────────────────────────

export interface VisualCue {
    prompt: string;
    imageFile?: string;
    imageUrl?: string;
    triggerText?: string;
}

export interface SceneChunk {
    cue: string;       // ON-SCREEN TEXT label
    text: string;      // Narration text
    audioUrl?: string;
    audioBlob?: Blob;
    audioFilename?: string;
    audioDuration?: number;
    visualCues?: VisualCue[];
}

export interface IdeaCard {
    title: string;
    description: string;
    hook: string;
}

// ── Settings (persisted to localStorage) ──────────────────────────────────

interface SettingsState {
    // AI Provider
    aiProvider: 'gemini' | 'openai';
    geminiApiKey: string;
    geminiModel: string;
    openaiApiKey: string;
    openaiModel: string;
    // TTS
    ttsProvider: 'gemini' | 'kie' | 'elevenlabs';
    kieApiKey: string;
    elevenLabsApiKey: string;
    geminiTtsModel: string;
    // Image
    imageProvider: 'flux' | 'kie' | 'google';
    fluxBaseUrl: string;
    // Setters
    setSettings: (s: Partial<SettingsState>) => void;
}

export const useSettingsStore = create<SettingsState>()(
    persist(
        (set) => ({
            aiProvider: 'gemini',
            geminiApiKey: '',
            geminiModel: 'gemini-3-flash-preview',
            openaiApiKey: '',
            openaiModel: 'gpt-4o-mini',
            ttsProvider: 'gemini',
            kieApiKey: '',
            elevenLabsApiKey: '',
            geminiTtsModel: 'gemini-2.5-flash-preview-tts',
            imageProvider: 'flux',
            fluxBaseUrl: '',
            setSettings: (s) => set((state) => ({ ...state, ...s })),
        }),
        { name: 'studio-settings' }
    )
);

// ── Studio State (in-memory, reset on page load) ────────────────────────

interface StudioState {
    // Step navigation
    currentStep: 1 | 2 | 3 | 4 | 5;
    setStep: (step: 1 | 2 | 3 | 4 | 5) => void;

    // Step 1 — Ideator
    ideaInput: string;
    generatedIdeas: IdeaCard[];
    selectedIdea: IdeaCard | null;
    setIdeaInput: (v: string) => void;
    setGeneratedIdeas: (v: IdeaCard[]) => void;
    setSelectedIdea: (v: IdeaCard | null) => void;

    // Step 2 — Script
    topicInput: string;
    scriptText: string;
    setTopicInput: (v: string) => void;
    setScriptText: (v: string) => void;

    // Step 3 — Voice / TTS
    parsedChunks: SceneChunk[];
    setParsedChunks: (v: SceneChunk[]) => void;
    updateChunk: (idx: number, data: Partial<SceneChunk>) => void;

    // Step 4 — Visuals
    dnaCoverFile: File | null;
    dnaCoverUrl: string | null;
    setDnaCover: (file: File | null, url: string | null) => void;
    updateVisualCue: (chunkIdx: number, cueIdx: number, data: Partial<VisualCue>) => void;

    // Step 5 — Export
    isExporting: boolean;
    setIsExporting: (v: boolean) => void;
}

export const useStudioStore = create<StudioState>((set) => ({
    currentStep: 1,
    setStep: (step) => set({ currentStep: step }),

    ideaInput: '',
    generatedIdeas: [],
    selectedIdea: null,
    setIdeaInput: (v) => set({ ideaInput: v }),
    setGeneratedIdeas: (v) => set({ generatedIdeas: v }),
    setSelectedIdea: (v) => set({ selectedIdea: v }),

    topicInput: '',
    scriptText: '',
    setTopicInput: (v) => set({ topicInput: v }),
    setScriptText: (v) => set({ scriptText: v }),

    parsedChunks: [],
    setParsedChunks: (v) => set({ parsedChunks: v }),
    updateChunk: (idx, data) =>
        set((s) => {
            const chunks = [...s.parsedChunks];
            chunks[idx] = { ...chunks[idx], ...data };
            return { parsedChunks: chunks };
        }),

    dnaCoverFile: null,
    dnaCoverUrl: null,
    setDnaCover: (file, url) => set({ dnaCoverFile: file, dnaCoverUrl: url }),
    updateVisualCue: (chunkIdx, cueIdx, data) =>
        set((s) => {
            const chunks = [...s.parsedChunks];
            const cues = [...(chunks[chunkIdx].visualCues || [])];
            cues[cueIdx] = { ...cues[cueIdx], ...data };
            chunks[chunkIdx] = { ...chunks[chunkIdx], visualCues: cues };
            return { parsedChunks: chunks };
        }),

    isExporting: false,
    setIsExporting: (v) => set({ isExporting: v }),
}));
