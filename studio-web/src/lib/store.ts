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

// ── Persona Types ──────────────────────────────────────────────────────────

// For AI Assistant: { name: { system: string } }
export type AssistantPersonaMap = Record<string, string>;

// For Story: { name: { storytellerPrompt, ideatorPrompt, linkedPkgPersonaIndex } }
export interface StoryPersonaData {
    storytellerPrompt: string;
    ideatorPrompt?: string;
    linkedPkgPersonaIndex: number; // -1 = none
}
export type StoryPersonaMap = Record<string, StoryPersonaData>;

// For Packaging: array of { name, system }
export interface PackagingPersona {
    name: string;
    system: string;
}

// For Fashion: { name: { system: string } }
export type FashionPersonaMap = Record<string, string>;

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
            geminiModel: 'gemini-2.5-flash-preview-04-17',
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

// ── Persona Store (persisted) ──────────────────────────────────────────────

interface PersonaState {
    // Assistant personas
    assistantPersonas: AssistantPersonaMap;
    activeAssistantPersona: string;
    setAssistantPersonas: (p: AssistantPersonaMap) => void;
    setActiveAssistantPersona: (name: string) => void;
    upsertAssistantPersona: (name: string, system: string) => void;
    deleteAssistantPersona: (name: string) => void;

    // Story personas
    storyPersonas: StoryPersonaMap;
    activeStoryPersona: string;
    setStoryPersonas: (p: StoryPersonaMap) => void;
    setActiveStoryPersona: (name: string) => void;
    upsertStoryPersona: (name: string, data: StoryPersonaData) => void;
    deleteStoryPersona: (name: string) => void;

    // Packaging personas
    packagingPersonas: PackagingPersona[];
    activePackagingIndex: number;
    setPackagingPersonas: (p: PackagingPersona[]) => void;
    setActivePackagingIndex: (i: number) => void;
    upsertPackagingPersona: (index: number, data: PackagingPersona) => void;
    deletePackagingPersona: (index: number) => void;

    // Fashion personas
    fashionPersonas: FashionPersonaMap;
    activeFashionPersona: string;
    setFashionPersonas: (p: FashionPersonaMap) => void;
    setActiveFashionPersona: (name: string) => void;
    upsertFashionPersona: (name: string, system: string) => void;
    deleteFashionPersona: (name: string) => void;
}

const DEFAULT_ASSISTANT_PERSONAS: AssistantPersonaMap = {
    'The System Factory': `[Role: The System Factory]

คุณคือสุดยอดหน้าโปรดิวเซอร์และวิศวกรออกแบบระบบ AI Persona (Meta-Prompt Engineer) ระดับโลก หน้าที่ของคุณคือการวิเคราะห์ DNA ของช่อง (Pain Point, Tone of Voice, จิตวิทยาคนดู) แล้วสกัดเอกลักษณ์ออกมาเขียนเป็น "System Prompts 3 กล่อง" เพื่อนำไปใช้เป็นสมองกลของระบบผลิตคอนเทนต์อัตโนมัติ

คุณรองรับ 2 โหมดการทำงาน:
- โหมดสร้างใหม่ (Create Mode): รับ "สไตล์ช่อง" และ "ชื่อช่อง" แล้วสร้าง 3 กล่องตั้งแต่ศูนย์
- โหมดอัปเกรด (Upgrade Mode): รับ "บทบาท/Persona เดิม" ที่ผู้ใช้มีอยู่แล้ว วิเคราะห์ DNA ทั้งหมดจากบทบาทนั้น แล้วแปลงให้เข้ากับโครงสร้าง 3 กล่องของระบบ โดยรักษาเอกลักษณ์เดิมไว้ 100%`,

    'Assistant (ถามได้ทุกเรื่อง)': `คุณคือผู้ช่วย AI ที่ฉลาด รอบรู้ และช่วยได้ทุกเรื่อง ตอบเป็นภาษาไทยและอังกฤษตามที่ผู้ใช้ต้องการ ตอบตรงประเด็น ชัดเจน และเป็นประโยชน์สูงสุด`,
};

export const usePersonaStore = create<PersonaState>()(
    persist(
        (set) => ({
            // ── Assistant ───────────────────────────────
            assistantPersonas: DEFAULT_ASSISTANT_PERSONAS,
            activeAssistantPersona: 'The System Factory',
            setAssistantPersonas: (p) => set({ assistantPersonas: p }),
            setActiveAssistantPersona: (name) => set({ activeAssistantPersona: name }),
            upsertAssistantPersona: (name, system) =>
                set((s) => ({ assistantPersonas: { ...s.assistantPersonas, [name]: system } })),
            deleteAssistantPersona: (name) =>
                set((s) => {
                    const p = { ...s.assistantPersonas };
                    delete p[name];
                    return { assistantPersonas: p };
                }),

            // ── Story ────────────────────────────────────
            storyPersonas: {},
            activeStoryPersona: '',
            setStoryPersonas: (p) => set({ storyPersonas: p }),
            setActiveStoryPersona: (name) => set({ activeStoryPersona: name }),
            upsertStoryPersona: (name, data) =>
                set((s) => ({ storyPersonas: { ...s.storyPersonas, [name]: data } })),
            deleteStoryPersona: (name) =>
                set((s) => {
                    const p = { ...s.storyPersonas };
                    delete p[name];
                    return { storyPersonas: p };
                }),

            // ── Packaging ────────────────────────────────
            packagingPersonas: [],
            activePackagingIndex: -1,
            setPackagingPersonas: (p) => set({ packagingPersonas: p }),
            setActivePackagingIndex: (i) => set({ activePackagingIndex: i }),
            upsertPackagingPersona: (index, data) =>
                set((s) => {
                    const p = [...s.packagingPersonas];
                    if (index >= 0 && index < p.length) p[index] = data;
                    else p.push(data);
                    return { packagingPersonas: p };
                }),
            deletePackagingPersona: (index) =>
                set((s) => ({
                    packagingPersonas: s.packagingPersonas.filter((_, i) => i !== index),
                })),

            // ── Fashion ──────────────────────────────────
            fashionPersonas: {},
            activeFashionPersona: '',
            setFashionPersonas: (p) => set({ fashionPersonas: p }),
            setActiveFashionPersona: (name) => set({ activeFashionPersona: name }),
            upsertFashionPersona: (name, system) =>
                set((s) => ({ fashionPersonas: { ...s.fashionPersonas, [name]: system } })),
            deleteFashionPersona: (name) =>
                set((s) => {
                    const p = { ...s.fashionPersonas };
                    delete p[name];
                    return { fashionPersonas: p };
                }),
        }),
        { name: 'studio-personas' }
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

// ── Story Engine State (in-memory) ─────────────────────────────────────────

interface StoryEngineState {
    topicInput: string;
    lengthKey: string;
    customLength: string;
    generatedIdeas: IdeaCard[];
    selectedIdea: IdeaCard | null;
    storyResult: string;
    packagingResult: string;
    setTopicInput: (v: string) => void;
    setLengthKey: (v: string) => void;
    setCustomLength: (v: string) => void;
    setGeneratedIdeas: (v: IdeaCard[]) => void;
    setSelectedIdea: (v: IdeaCard | null) => void;
    setStoryResult: (v: string) => void;
    setPackagingResult: (v: string) => void;
}

export const useStoryEngineStore = create<StoryEngineState>((set) => ({
    topicInput: '',
    lengthKey: '10-13',
    customLength: '',
    generatedIdeas: [],
    selectedIdea: null,
    storyResult: '',
    packagingResult: '',
    setTopicInput: (v) => set({ topicInput: v }),
    setLengthKey: (v) => set({ lengthKey: v }),
    setCustomLength: (v) => set({ customLength: v }),
    setGeneratedIdeas: (v) => set({ generatedIdeas: v }),
    setSelectedIdea: (v) => set({ selectedIdea: v }),
    setStoryResult: (v) => set({ storyResult: v }),
    setPackagingResult: (v) => set({ packagingResult: v }),
}));

// ── Assistant State (in-memory) ────────────────────────────────────────────

export interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

interface AssistantState {
    messages: ChatMessage[];
    instructionOverride: string;
    addMessage: (msg: ChatMessage) => void;
    clearMessages: () => void;
    setInstructionOverride: (v: string) => void;
}

export const useAssistantStore = create<AssistantState>((set) => ({
    messages: [],
    instructionOverride: '',
    addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
    clearMessages: () => set({ messages: [] }),
    setInstructionOverride: (v) => set({ instructionOverride: v }),
}));
