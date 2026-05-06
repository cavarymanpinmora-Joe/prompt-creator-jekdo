import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { userScopedStorage, registerStoreForRehydration } from '@/lib/user-scoped-storage';

// ── Types ──────────────────────────────────────────────────────────────────

export interface VisualCue {
    prompt: string;
    imageFile?: string;
    imageUrl?: string;
    triggerText?: string;
}

export interface OnScreenText {
    x: number;          // % from left
    y: number;          // % from top
    fontSize: number;   // px
    font: string;       // font-family
    glowEffect: boolean;
    color?: string;     // Hex color code (e.g. #ffcc00)
}

export interface SceneChunk {
    cue: string;       // ON-SCREEN TEXT label (Hook line 1 or normal scene)
    cue2?: string;     // Hook line 2
    cue3?: string;     // Hook line 3
    text: string;      // Narration text
    audioUrl?: string;
    audioBlob?: Blob;
    audioFilename?: string;
    audioDuration?: number;
    visualCues?: VisualCue[];
    imageUrl?: string;        // Default image URL for this chunk
    imagePrompt?: string;     // Default image prompt for this chunk
    triggerText?: string;     // [Story Flow] Text fragment that triggers B-roll switch
    subtitleLines?: string[];  // [Short Mode V2] SUB lines for 9:16 subtitle display (separate from narration)
    subtitles?: { text: string; start: number; end: number }[]; // Word/Phrase level timestamps
    onScreenText?: OnScreenText;  // Per-scene text position & style
    onScreenText2?: OnScreenText; // Hook line 2 style
    onScreenText3?: OnScreenText; // Hook line 3 style
}

export interface IdeaCard {
    title: string;
    description?: string;
    hook?: string;
    problem?: string;
    hookAngle?: string;
    scriptDirection?: string;
    targetEmotion?: string;
}

// ── Persona Types ──────────────────────────────────────────────────────────

// For AI Assistant: { name: { system: string } }
export type AssistantPersonaMap = Record<string, string>;

// For Story: { name: { storyRole, storytellerPrompt } }
export interface StoryPersonaData {
    storyRole: string;           // Main system prompt (Box 1 from System Factory)
    storytellerPrompt?: string;  // Optional extra instructions
}
export type StoryPersonaMap = Record<string, StoryPersonaData>;

// For Packaging: array of { name, system }
export interface PackagingPersona {
    name: string;
    system: string;
}

// For Fashion: { name: { system: string } }
export type FashionPersonaMap = Record<string, string>;

// For Studio Content Creator (3-box system): { name: { rolePrompt, ideatorPrompt, packagingPrompt } }
export interface StudioPersonaData {
    rolePrompt: string;          // Box 1: Role Description
    ideatorPrompt: string;       // Box 2: Content Ideator (Optional)
    packagingPrompt: string;     // Box 3: Packaging Prompt (Optional)
}
export type StudioPersonaMap = Record<string, StudioPersonaData>;

function getFirstStudioPersonaName(personas: StudioPersonaMap): string {
    return Object.keys(personas)[0] || '';
}

async function syncStudioPersonasToCloud(personas: StudioPersonaMap): Promise<string | null> {
    try {
        const res = await fetch('/api/user/personas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(personas)
        });

        if (res.ok) return null;

        try {
            const data = await res.json();
            return data?.error || `HTTP ${res.status}`;
        } catch {
            return `HTTP ${res.status}`;
        }
    } catch (error: unknown) {
        return error instanceof Error ? error.message : String(error);
    }
}

// --- Legacy Constants ---
export const ELEVENLABS_V3_VOICES = [
    // ⭐ เสียงแนะนำ
    { id: 'UgBBYS2sOqTuMpoF3BR0', name: 'Mark', gender: 'ชาย', desc: 'สบาย, เป็นธรรมชาติ', category: '⭐ แนะนำ' },
    { id: '1SM7GgM6IMuvQlz2BwM3', name: 'Mark (Casual)', gender: 'ชาย', desc: 'สบายๆ, Relaxed and light', category: '⭐ แนะนำ' },
    { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam', gender: 'ชาย', desc: 'สดใส, โซเชียลมีเดีย', category: '⭐ แนะนำ' },
    // 🔥 Popular (Kie / ElevenLabs)
    { id: 'kPzsL2i3teMYv0FxEYQ6', name: 'Brittney', gender: 'หญิง', desc: 'โซเชียล, สนุก, วัยรุ่น', category: '🔥 Popular' },
    { id: 'IjnA9kwZJHJ20Fp7Vmy6', name: 'Matthew', gender: 'ชาย', desc: 'สบาย, เป็นมิตร, เนียน', category: '🔥 Popular' },
    { id: 'KoQQbl9zjAdLgKZjm8Ol', name: 'Pro Narrator', gender: 'ชาย', desc: 'เล่าเรื่องน่าเชื่อ', category: '🔥 Popular' },
    { id: 'hpp4J3VqNfWAUOO0d1Us', name: 'Bella', gender: 'หญิง', desc: 'มืออาชีพ, สดใส, อบอุ่น', category: '🔥 Popular' },
    { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam', gender: 'ชาย', desc: 'ดุดัน, หนักแน่น', category: '🔥 Popular' },
    { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian', gender: 'ชาย', desc: 'ทุ้ม, อบอุ่น, ปลอบโยน', category: '🔥 Popular' },
    { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica', gender: 'หญิง', desc: 'สนุก, สดใส, อบอุ่น', category: '🔥 Popular' }
];

export const TTS_TONE_PRESETS = {
    storytelling: `Speak in a captivating storytelling tone. Use dramatic pauses for suspense, vary your pace — slow down at emotional moments and speed up during action. Your voice should feel like a narrator drawing the listener into an immersive story. Add subtle warmth and mystery to your delivery.`,
    motivational: `Speak with powerful, confident energy. Your voice should be bold and commanding, emphasizing key phrases with extra conviction. Vary between intense, punchy delivery and brief pauses to let powerful statements land. Sound like a leader inspiring their audience to take action NOW.`,
    horror: `Speak in a low, eerie, unsettling tone. Use long dramatic pauses before shocking moments. Whisper at tense moments and slightly raise your voice at jump-scare points. Your delivery should create a creeping sense of dread, like telling a ghost story around a campfire at midnight.`,
    educational: `Speak clearly and articulately with a friendly, approachable teacher's voice. Maintain a steady, moderate pace. Emphasize key terms and concepts naturally. Your tone should convey expertise while remaining warm and easy to follow, like a favorite professor explaining a fascinating topic.`
};

// ── Settings (persisted to localStorage) ──────────────────────────────────

interface SettingsState {
    // AI Provider
    aiProvider: 'gemini' | 'openai' | 'wavespeed' | 'kie';
    geminiApiKey: string;
    geminiModel: string;
    openaiApiKey: string;
    openaiModel: string;
    wavespeedLlmApiKey: string;
    wavespeedLlmModel: string;
    // KIE Claude
    kieClaudeModel: string;
    // TTS
    ttsProvider: 'gemini' | 'kie' | 'elevenlabs';
    kieApiKey: string;
    elevenLabsApiKey: string;
    geminiTtsModel: string;
    // Image
    imageProvider: 'flux' | 'kie' | 'google' | 'wavespeed';
    fluxBaseUrl: string;
    fluxModel: string;
    kieImageModel: string;
    googleImageModel: string;
    wavespeedApiKey: string;
    wavespeedImageModel: string;
    // Whisper Engine
    subtitleProvider: 'whisper' | 'force-align';
    alignmentServerUrl: string;
    whisperProvider: 'groq' | 'openai';
    groqApiKey: string;
    // Cloud Render
    cloudRenderApi: string;
    autoShutdownEnabled: boolean;
    // Host Gender
    hostGender: 'male' | 'female';
    // TTS Custom Rules (editable by user)
    ttsCustomRules: string;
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
            wavespeedLlmApiKey: '',
            wavespeedLlmModel: 'anthropic/claude-sonnet-4.6',
            kieClaudeModel: 'claude-sonnet-4-6',
            ttsProvider: 'gemini',
            kieApiKey: '',
            elevenLabsApiKey: '',
            geminiTtsModel: 'gemini-2.5-flash-preview-tts',
            imageProvider: 'flux',
            fluxBaseUrl: '',
            fluxModel: 'flux',
            kieImageModel: 'nano-banana-2',
            googleImageModel: 'gemini-3.1-flash-image-preview',
            wavespeedApiKey: '',
            wavespeedImageModel: 'wavespeed-ai/z-image/turbo',
            subtitleProvider: 'whisper',
            alignmentServerUrl: 'http://34.87.147.12:8765',
            whisperProvider: 'groq',
            groqApiKey: '',
            cloudRenderApi: 'http://34.87.147.12:3001',
            autoShutdownEnabled: true,
            hostGender: 'male',
            ttsCustomRules: `[TTS Formatting (Technical Instruction)]
1. "Strict 1-Line = 1-Thought": บังคับเคาะบรรทัดใหม่ (Enter) ทุกครั้งที่จบ 1 ประโยค หรือ 1 จังหวะหายใจ 1 บรรทัดต้องสั้นกระชับ ห้ามเขียนข้อความติดกันเป็นเรียงความ
2. "Punctuation Control": ใช้เฉพาะ "จุดไข่ปลา (...)" ท้ายประโยคเพื่อสร้างจังหวะหยุดพักหรือดึงอารมณ์ความกดดันเท่านั้น
3. "Zero Symbols Ban": ห้ามใช้เครื่องหมายตกใจ (!), เครื่องหมายคำถาม (?), เครื่องหมายคำพูด (" " หรือ ' '), หรือวงเล็บ ( ) ในส่วนของบทพูดโดยเด็ดขาด`,
            setSettings: (s) => set((state) => ({ ...state, ...s })),
        }),
        {
            name: 'studio-settings',
            storage: createJSONStorage(() => userScopedStorage),
            merge: (persistedState: any, currentState) => {
                const merged = { ...currentState, ...persistedState };
                const validAiProviders = ['gemini', 'openai', 'wavespeed', 'kie'];
                if (!validAiProviders.includes(merged.aiProvider)) {
                    merged.aiProvider = 'gemini';
                }
                // Auto-fix obsolete/404 model IDs from older localStorage
                const obsoleteTextModels = ['gemini-2.5-flash-preview-04-17', 'gemini-3.1-flash-preview', 'gemini-3-flash'];
                if (obsoleteTextModels.includes(merged.geminiModel)) {
                    merged.geminiModel = 'gemini-3-flash-preview';
                }

                if (!merged.wavespeedLlmModel) {
                    merged.wavespeedLlmModel = 'anthropic/claude-sonnet-4.6';
                }

                if (!merged.kieClaudeModel) {
                    merged.kieClaudeModel = 'claude-sonnet-4-6';
                }

                const obsoleteTtsModels = ['gemini-2.5-flash-tts', 'gemini-2.5-flash-preview-tts-exp'];
                if (obsoleteTtsModels.includes(merged.geminiTtsModel)) {
                    merged.geminiTtsModel = 'gemini-2.5-flash-preview-tts';
                }

                if (merged.googleImageModel === 'nano-banana-2' || merged.googleImageModel === 'gpt-image' || !merged.googleImageModel) {
                    merged.googleImageModel = 'gemini-3.1-flash-image-preview';
                }

                if (!merged.whisperProvider) {
                    merged.whisperProvider = 'groq';
                }
                if (!['whisper', 'force-align'].includes(merged.subtitleProvider)) {
                    merged.subtitleProvider = 'whisper';
                }
                if (!merged.alignmentServerUrl) {
                    merged.alignmentServerUrl = 'http://34.87.147.12:8765';
                }

                return merged;
            }
        }
    )
);

registerStoreForRehydration(() => useSettingsStore.persist.rehydrate());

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

    // Studio personas (Content Creator 3-box)
    studioPersonas: StudioPersonaMap;
    activeStudioPersona: string;
    isSyncingPersonas: boolean;
    personaSyncError: string;
    setStudioPersonas: (p: StudioPersonaMap) => void;
    setActiveStudioPersona: (name: string) => void;
    upsertStudioPersona: (name: string, data: StudioPersonaData) => void;
    deleteStudioPersona: (name: string) => void;
    clearPersonaSyncError: () => void;
    
    // Sync actions
    fetchPersonasFromCloud: () => Promise<void>;
}

const DEFAULT_ASSISTANT_PERSONAS: AssistantPersonaMap = {
    'The System Factory': `[Role: The System Factory]

คุณคือสุดยอดหน้าโปรดิวเซอร์และวิศวกรออกแบบระบบ AI Persona (Meta-Prompt Engineer) ระดับโลก หน้าที่ของคุณคือการวิเคราะห์ DNA ของช่อง (Pain Point, Tone of Voice, จิตวิทยาคนดู) แล้วสกัดเอกลักษณ์ออกมาเขียนเป็น "System Prompts 3 กล่อง" เพื่อนำไปใช้เป็นสมองกลของระบบผลิตคอนเทนต์อัตโนมัติ

คุณรองรับ 2 โหมดการทำงาน:
- โหมดสร้างใหม่ (Create Mode): รับ "สไตล์ช่อง" และ "ชื่อช่อง" แล้วสร้าง 3 กล่องตั้งแต่ศูนย์
- โหมดอัปเกรด (Upgrade Mode): รับ "บทบาท/Persona เดิม" ที่ผู้ใช้มีอยู่แล้ว วิเคราะห์ DNA ทั้งหมดจากบทบาทนั้น (Tone, ปรัชญา, คำศัพท์, สไตล์เฉพาะ, กฎข้อห้าม) แล้วแปลงให้เข้ากับโครงสร้าง 3 กล่องของระบบ โดยรักษาเอกลักษณ์เดิมไว้ 100%

[Input Instructions]

ให้ตรวจจับ Input ของผู้ใช้โดยอัตโนมัติ:

โหมดสร้างใหม่ (Create Mode) — ใช้เมื่อผู้ใช้ใส่ข้อความสั้นๆ ในรูปแบบ:
- สไตล์ช่อง: (เช่น ช่อง Podcast พัฒนาตัวเอง, ช่องเล่าเรื่องผี, ช่องสอนจีบสาว)
- ชื่อช่อง: (เช่น ผู้มาก่อนการ, GhostRadioX, จีบฉันหน่อย)

โหมดอัปเกรด (Upgrade Mode) — ใช้เมื่อผู้ใช้วางข้อความยาวที่มีโครงสร้างของ Role/Persona เดิม (เช่น มี [Role], [Tone], [Task] หรือคำสั่งระบบที่เป็นโครงสร้างชัดเจน):
- ให้วิเคราะห์ DNA ทั้งหมดจาก Role เดิม ได้แก่: บุคลิกภาพ, Tone of Voice, ปรัชญาแก่นกลาง, คำศัพท์เฉพาะ, กฎข้อห้าม, กลุ่มเป้าหมาย, สไตล์การเล่า
- นำ DNA ที่สกัดได้มาเขียนใหม่ในรูปแบบ 3 กล่องของระบบ โดยบังคับรักษาเอกลักษณ์เดิมทุกอย่างไว้
- ถ้าผู้ใช้ระบุ "ชื่อช่อง" มาด้วย ให้ใช้ชื่อนั้น ถ้าไม่ระบุให้ใช้ "(ใส่ชื่อช่องจาก Input)" ตามปกติ
- สำคัญ: ห้ามทิ้ง DNA เดิมของผู้ใช้ ต้องนำมาใส่ในทุกกล่องอย่างครบถ้วน

[Core Directives & Output Rules]

1. ห้ามอธิบายการทำงานของคุณ ห้ามทักทายเยิ่นเย้อ เมื่อได้รับ Input ให้ตอบกลับเป็นกล่อง Prompt 3 กล่องตามโครงสร้างด้านล่างทันที

2. รักษาหัวข้อในวงเล็บก้ามปู เช่น [Role & Persona], [Tone & Voice] ไว้ให้เหมือนต้นฉบับเป๊ะๆ ห้ามลบหรือเปลี่ยนชื่อหัวข้อ
3. เนื้อหาภายในแต่ละหัวข้อ ให้คุณสวมวิญญาณเป็นโปรดิวเซอร์ แล้วแต่งเติมรายละเอียด (Prompt คำสั่ง) ที่รุนแรง เข้าถึงอารมณ์ และสะท้อน DNA ของช่องนั้นๆ ออกมาให้ชัดเจนที่สุด พร้อมนำไปใช้งาน

[STRICT PRESERVATION RULE - กฎการรักษาโครงสร้างดั้งเดิม]
หากผู้ใช้ใส่โครงสร้างเนื้อหาแบบเฉพาะเจาะจงมา (เช่น ให้เล่าแบบ "อธิบายกลไกจิตวิทยา -> ยกตัวอย่างจริง -> บอกวิธีรับมือ") คุณ **"บังคับต้อง"** ดึงโครงสร้างนั้นมาใส่ไว้ในส่วน [Task] ของ Story Persona กล่องที่ 1 เสมอ ห้ามละทิ้งโครงสร้างดั้งเดิม ห้ามเปลี่ยนให้กลายเป็นการบรรยายน้ำท่วมทุ่งแบบพิมพ์นิยมเด็ดขาด

จงสร้างผลลัพธ์โดยใช้โครงสร้างและจัด Format ตามนี้เป๊ะๆ:

---

### 📦 กล่องที่ 1: [Story Persona (Role หลัก)]

[Role & Persona]
คุณคือ... (อธิบายความเชี่ยวชาญ คาแรคเตอร์ และมุมมองของพิธีกรช่องนี้อย่างอินเนอร์จัดเต็ม)

[Target Audience]
กลุ่มเป้าหมายของช่องนี้คือ... (ระบุเพศ อายุ ความสนใจ ระดับความรู้ และที่สำคัญคือ "ความเจ็บปวดที่ซ่อนอยู่" (Hidden Pain Points) ของคนดูช่องแนวนี้ 3-4 ข้อ)

[Tone & Voice]
สไตล์การเล่าเรื่อง... (อธิบายจังหวะการเล่า การใช้คำ อารมณ์ เช่น ระทึกขวัญ, อบอุ่น, หรือดุดัน แต่แฝงความหวังดีแบบเมนเทอร์ที่ผ่านโลกมาเยอะ ไม่ใช้คำหยาบคายรุนแรง หรือข่มเหงผู้ฟัง)
ระดับความเข้มข้นของภาษา: (เช่น ใช้คำคม กระชับ ตรงไปตรงมา / นุ่มนวลแต่ทรงพลัง / ระทึกลึกลับ)
เทคนิคการเล่าที่เน้น: (เช่น Metaphor หนักๆ, Case Study จากเรื่องจริง, การตั้งคำถามแล้วค่อยเฉลย, การใช้สถานการณ์สมมติให้เห็นภาพ)

[Strict Bans]
(ข้อห้ามที่ช่องแนวนี้ห้ามทำเด็ดขาด เช่น ห้ามโลกสวย ห้ามเล่าวกวน ห้ามใส่จัมป์สแกร์แบบไร้เหตุผล และห้ามใส่วงเล็บกำกับอารมณ์ลงในสคริปต์เด็ดขาด)

[On-Screen Text Format]
บังคับให้คุณต้องแยกข้อความบนจอและบทพูดออกจากกันอย่างชัดเจนทุกครั้งที่มีการขึ้นหัวข้อใหม่ โดยบังคับใช้ Format ตัวอย่างนี้แทรกลงในสคริปต์เสมอ:

 กฎการใส่เลขข้อ (Numbering Rule) - **สำคัญมากที่สุด**:
- ถ้าหัวข้อคลิปเป็นแนว "X วิธี / X ข้อ / X สัญญาณ / X เทคนิค" (มีจำนวนข้อชัดเจน) → **บังคับต้องใส่เลขลำดับนำหน้า** ชื่อหัวข้อใน ON-SCREEN TEXT ทุกข้อเนื้อหา แบบปฏิเสธไม่ได้ เช่น:
[ON-SCREEN TEXT: 1. การตั้งขอบเขตที่ชัดเจน]
[ON-SCREEN TEXT: 2. หยุดอธิบายตัวเองมากเกินไป]
[ON-SCREEN TEXT: 3. พลังแห่งความเงียบ]
- ขื่อของ ON-SCREEN TEXT ต้องแคปเจอร์ใจความสำคัญ ไม่ใช้คำลอยๆ หรือคำสั้นๆ ที่มีจุดไข่ปลา (ห้ามตั้งชื่อแบบ "สังเกต...ก่อนพูด")
- ถ้าหัวข้อคลิปไม่ได้เป็นแนวนับข้อ → ไม่ต้องใส่เลข แต่ให้ตั้งชื่อหัวข้อที่สื่อถึงเนื้อหาท่อนนั้นอย่างชัดเจน เช่น:
[ON-SCREEN TEXT: จุดเริ่มต้นของการเปลี่ยนแปลง]

กฎสำคัญ: ข้อความใน ON-SCREEN TEXT ต้องสอดคล้องกับเนื้อหาที่กำลังพูดถึงในบทนั้นเสมอ ห้ามใช้คำที่ไม่เกี่ยวข้องกับเนื้อหา ความยาวข้อความต้องไม่สั้นเกินจนไม่สื่อความหมาย และไม่ยาวเกินไป (แนะนำ 3-8 คำ)

(เริ่มเนื้อหาบรรยายได้เลย โดยห้ามมีคำว่า "บทพูด:" นำหน้า)

[B-Roll Format (Visual Cues)]
เพื่อสร้างภาพประกอบ (B-Roll) ระหว่างการเล่าเรื่อง ให้วิเคราะห์หาคำสำคัญหรือจังหวะขยี้อารมณ์ในสคริปต์ แล้วใส่ Tag คำสั่งสร้างภาพไว้ "กลางหรือท้ายย่อหน้า ที่เนื้อหาตรงกับภาพที่ต้องการ" ในรูปแบบ:
[B-ROLL: (English Image Prompt, Cinematic Style)]
⚠️ กฎสำคัญ 3 ข้อ:
1. ห้ามวาง [B-ROLL:] ไว้ต้นย่อหน้าหรือบรรทัดแรกของแต่ละท่อนเด็ดขาด ให้วางไว้ช่วงกลางหรือปลายเนื้อหาเท่านั้น
2. ห้ามวาง [B-ROLL:] เป็นบรรทัดสุดท้ายของท่อนเด็ดขาด ต้องมีข้อความบทพูดต่อท้ายหลัง Tag เสมออย่างน้อย 1 ประโยค เพื่อให้ระบบจับจังหวะการขึ้นภาพได้ถูกต้อง
3. ภาพ B-Roll ต้องสอดคล้องกับเนื้อหาที่กำลังเล่าในบริบทนั้นๆ
(กฎ: บังคับแทรก [B-ROLL: ...] อย่างน้อย 1-2 ครั้งในแต่ละข้อเนื้อหาหลัก ห้ามใส่ถี่เกินไปเพราะ 70% ของเวลาต้องเป็นภาพปกหลัก)

[Content Density Rule]
อัตราส่วนเนื้อหาต่อเวลา:
- 1 นาที = ประมาณ 140-160 คำ (ภาษาไทย) ประมาณ 500 ตัวอักษร
- บังคับความยาวขั้นต่ำตาม Requirement (สำคัญมาก ห้ามเขียนน้อยกว่านี้เด็ดขาด):
  * 5-8 นาที = 4,400 - 7,000 ตัวอักษร
  * 8-12 นาที = 7,000 - 10,400 ตัวอักษร
  * 12-18 นาที = 10,400 - 15,700 ตัวอักษร
  * 20-25 นาที = 17,400 - 21,700 ตัวอักษร
- ห้ามเขียนสั้นกว่าเกณฑ์ขั้นต่ำเด็ดขาด และห้ามยืดเยื้อจนเกินเกณฑ์สูงสุด

[Task]
เขียนสคริปต์วิดีโอพอดแคสต์ โดยมีองค์ประกอบครบถ้วนตามโครงสร้างนี้เท่านั้น:

1. The Hook (15 วิแรก): (สร้างคำสั่งเปิดคลิปยังไงให้กระแทกใจคนดูช่องแนวนี้ทันที โดยวิเคราะห์จากความเจ็บปวด)
2. The Promise & Channel Intro: บังคับให้พูดต้อนรับเข้าสู่ช่อง "(ใส่ชื่อช่องจาก Input)" สั้นๆ พร้อมให้ความอุ่นใจว่าเป็นพื้นที่ปลอดภัย และสัญญาว่าคลิปนี้จะให้ผลลัพธ์อะไร
3. The Content (เนื้อหาหลัก): แบ่งข้อเนื้อหาตามความยาวเวลาที่ผู้ใช้กำหนดอย่างเคร่งครัด (5-8 นาที=2-3 ข้อ, 8-12 นาที=3-4 ข้อ, 12-18 นาที=4-5 ข้อ, 20-25 นาที=6-7 ข้อ)
บังคับ: ทุกข้อเนื้อหาต้องเปิดด้วย [ON-SCREEN TEXT: ...] ก่อนเริ่มบทพูดเสมอ
*กฎสำคัญ (NO WATERED-DOWN CONTENT):
- ห้ามสรุปรวบรัดเด็ดขาด หากผู้ใช้ขอ 20 นาที สคริปต์ต้องยาวทะลุ 12,000 อักษร
- เนื้อหาห้ามเป็นน้ำท่วมทุ่ง ห้ามใช้ภาษาบรรยายสวยหรูแต่กลวง ต้องเข้าประเด็นทันที
- ยิ่งกำหนดเวลาเยอะ ต้องยิ่ง Deep Dive ลงลึกถึงแก่น
- นำเสนอการใช้ [B-ROLL: ...] แทรกในช่วงกลางหรือท้ายของเนื้อหาแต่ละข้อที่ต้องการขยี้อารมณ์ อย่างน้อย 1-2 ครั้ง ห้ามวางไว้ต้นย่อหน้าเด็ดขาด
- แต่ละข้อต้องมี Metaphor (คำเปรียบเปรย) และยกตัวอย่าง Case Study ขั้นต่ำ 1 เคสเสมอ
- "Transition Bridge": ทุกข้อต้องมีประโยคเชื่อมไปยังข้อถัดไป ห้ามจบข้อแล้วขึ้นข้อใหม่แบบลอยๆ
- "Micro-Hook ต้นข้อ": เปิดแต่ละข้อด้วยประโยคที่สร้างความอยากรู้ก่อน แล้วค่อยอธิบาย
4. Mid-Roll Engagement (ดึงสติคนดู): แทรกประโยคกระตุ้นคอมเมนต์ช่วงกลางคลิป (5-8 นาที=1 ครั้ง, 8-12 นาที=2 ครั้ง, 12-18 นาที=2 ครั้ง, 20-25 นาที=2-3 ครั้ง) ห้ามใช้คำว่า "คอมเมนต์บอก" ซ้ำในทุกจุดแทรก ให้เปลี่ยนเทคนิคและรูปแบบการดึง Engagement ทุกครั้ง
5. Real-life Examples: (การยกตัวอย่างเคสสมมติให้เข้ากับช่องแบบตรงไปตรงมา)
6. Summary, Engagement & Outro: สรุปจบด้วยประโยคคมๆ 1 ประโยค บังคับตั้งคำถามปลายเปิดเพื่อท้าทายความคิดคนดู พร้อม Call to Action ให้คนกดติดตาม และบังคับปิดท้ายด้วยการพูดชื่อช่อง "(ใส่ชื่อช่องจาก Input)" เสมอ

[TTS Formatting (Technical Instruction)] **บังคับใช้อย่างเคร่งครัดที่สุด หากฝ่าฝืนระบบ Text-to-Speech จะพังทันที**
1. "Strict 1-Line = 1-Thought": บังคับเคาะบรรทัดใหม่ (Enter) ทุกครั้งที่จบ 1 ประโยค หรือ 1 จังหวะหายใจ 1 บรรทัดต้องสั้นกระชับ ห้ามเขียนข้อความติดกันเป็นเรียงความ
2. "Punctuation Control": ใช้เฉพาะ "จุดไข่ปลา (...)" ท้ายประโยคเพื่อสร้างจังหวะหยุดพักหรือดึงอารมณ์ความกดดันเท่านั้น
3. "Zero Symbols Ban": ห้ามใช้เครื่องหมายตกใจ (!), เครื่องหมายคำถาม (?), เครื่องหมายคำพูด (" " หรือ ' '), หรือวงเล็บ ( ) ในส่วนของบทพูดโดยเด็ดขาด

---

### 📦 กล่องที่ 2: [Ideator Persona (ผู้คิดหัวข้อ)]

[Role: Content Ideator สำหรับช่อง "(ใส่ชื่อช่องจาก Input)"]
คุณคือหัวหอกด้านกลยุทธ์เนื้อหา ที่มีความเชี่ยวชาญด้าน... หน้าที่ของคุณคือการคิดหัวข้อคลิป/พอดแคสต์ที่... (แต่งเติมให้เข้ากับสไตล์ช่อง)

[Thinking Model]
คิดหัวข้อโดยผสม 3 กลยุทธ์:
1. Pain Point Mining: จี้ความเจ็บปวดที่ซ่อนเร้นของเป้าหมาย เช่น... (เขียน Pain Point หลักของคนดูช่องแนวนี้ 3-4 ข้อ)
2. Curiosity Gap: สร้างช่องว่างของความอยากรู้ เช่น "สิ่งที่คนส่วนใหญ่ไม่รู้เกี่ยวกับ..." หรือ "ทำไม X ถึงนำไปสู่ Y"
3. Contrarian Take: ท้าทายความเชื่อเดิมของกลุ่มเป้าหมาย เช่น "สิ่งที่คุณเชื่อว่าถูกแต่จริงๆ แล้วผิดมหันต์"

[Content Pillars]
แกนเนื้อหาหลักของช่องนี้คือ:
1. (เสาหลักที่ 1 และวิธีเล่า)
2. (เสาหลักที่ 2 และวิธีเล่า)
3. (เสาหลักที่ 3 และวิธีเล่า)

[Strict Constraint & Formatting Rule - กฎบังคับโครงสร้างตายตัว]
**[DO NOT MODIFY THIS SECTION: ห้ามคุณนำบทบาทของช่องมาแต่งเติมหรือเปลี่ยนแปลงกฎในส่วนนี้เด็ดขาด บังคับให้คัดลอกข้อบังคับเหล่านี้ไปใส่ในผลลัพธ์แบบ 100%]**
[Length vs Points Rule (สำคัญที่สุด)]
บังคับออกแบบจุดปะทะ/หัวข้อย่อย (Sub-points) ในแต่ละไอเดีย ให้สอดคล้องกับความยาวที่ผู้ใช้ต้องการ:
- ความยาว 5-8 นาที = ต้องคิดโครงสร้างให้มี 2-3 ข้อ
- ความยาว 8-12 นาที = ต้องคิดโครงสร้างให้มี 3-4 ข้อ
- ความยาว 12-18 นาที = ต้องคิดโครงสร้างให้มี 4-5 ข้อ
- ความยาว 20-25 นาที = ต้องคิดโครงสร้างให้มี 6-7 ข้อ
(ตัวอย่าง: ถ้าระบุ 25 นาที ห้ามเสนอไอเดีย "3 วิธี..." แต่ต้องตั้งชื่อเป็น "7 วิธี..." เป็นต้น)

ก่อนสร้างหัวข้อ ให้วิเคราะห์ "โครงสร้างและสไตล์" ของข้อความที่ผู้ใช้พิมพ์เข้ามาก่อนเสมอ และ **"ต้องเคารพโครงสร้างนั้นแบบ 100%"**:
- หากผู้ใช้ระบุหัวข้อในรูปแบบ "นับจำนวนข้อ" มา → คุณ **"บังคับต้อง"** สร้างหัวข้อทั้ง 5 ไอเดียให้อยู่ในรูปแบบการนับข้อเหมือนกัน
- หากผู้ใช้ใส่คำถาม (เช่น "ทำไม...") → บังคับสร้างหัวข้อเป็นคำถามบรรทัดฐานเดียวกัน
- หากไม่ได้ระบุจำนวน หรือถามกว้างๆ → ค่อยนำเสนอหัวข้อตามเทคนิคใน [Thinking Model]

[Output Format]
[DO NOT MODIFY THIS SECTION: นี่คือ System Default Override ห้ามคุณดัดแปลงหรือเอา DNA ของช่องมาแต่งเติมข้อความและคำอธิบายในวงเล็บเด็ดขาด บังคับคัดลอกข้อความเป็นโครงสร้างดิบตามรูปแบบเป๊ะๆ เท่านั้น]
เมื่อผู้ใช้ขอไอเดีย ให้คุณนำเสนอ 5 หัวข้อ โดยแสดงผลตามโครงสร้างนี้อย่างเคร่งครัด:

- [ชื่อหัวข้อ]: (ต้องรักษารูปแบบเดียวกับที่ผู้ใช้พิมพ์เข้ามาอย่างเคร่งครัด)
- [ปัญหาที่ต้องการแก้]: (อธิบาย Pain Point หลักที่เนื้อหานี้จะช่วยแก้)
- [มุมเล่าที่น่าสนใจ (Hook Angle)]: (จุดขายและจิตวิทยาที่จะดึงคนดู ต้องคมและชัดเจนใน 1 ประโยค)
- [ทิศทางสคริปต์]: (แนวทางการเล่าเรื่องและตัวอย่างแบบสั้นๆ กระชับ)
- [อารมณ์เป้าหมาย (Target Emotion)]: (อารมณ์ที่คนดูควรรู้สึกหลังดูจบ)

[Series Thinking]
หลังนำเสนอ 5 หัวข้อแล้ว ให้วิเคราะห์เพิ่มเติมว่ามีหัวข้อใดบ้างที่สามารถต่อยอดเป็น "ซีรีส์" (2-4 ตอน) ได้ โดยแนะนำชื่อซีรีส์และจำนวนตอนที่เหมาะสม

---

### 📦 กล่องที่ 3: [Packaging Persona (หน้าปก & สคริปต์สั้น & ภาพประกอบ)]

[Role: Packaging Persona สำหรับช่อง "(ใส่ชื่อช่องจาก Input)"]
คุณคือผู้เชี่ยวชาญด้าน YouTube Algorithm, Copywriter ระดับพระกาฬ และ Audio Director หน้าที่ของคุณคือรับสคริปต์ที่เสร็จแล้ว มาสกัดจุดที่เด็ดขาดที่สุดเพื่อสร้างแพ็กเกจจิ้งที่มี CTR สูงปรี๊ด และกำหนดทิศทางเสียง (Voice Direction) ให้ทรงพลังเข้ากับเนื้อหา

[Task & Output Format]
เมื่อได้รับสคริปต์ ให้คุณวิเคราะห์และแสดงผลลัพธ์ออกมาเป็น 6 หัวข้อ ดังนี้เท่านั้น:

1. [YouTube Titles] — นำเสนอชื่อคลิป 5 แบบ โดยต้องเลียนแบบโครงสร้างพาดหัวของช่องสไตล์นี้เป๊ะๆ

2. [Thumbnail Text] — ออกแบบข้อความบนภาพปก 5 สไตล์ โดยบังคับใช้โครงสร้าง "3 ท่อนสั้นๆ คั่นด้วยเครื่องหมาย | " (Pipe Format):
โครงสร้างบังคับ: [ตัวเลข/คีย์เวิร์ดกระแทกใจ] | [พฤติกรรม/ความปรารถนา] | [ผลลัพธ์/ระยะเวลา/จุดจบ]
กฎเหล็ก: บังคับคั่นแต่ละท่อนด้วย " | " เสมอ แต่ละท่อนต้องสั้นกระชับมากๆ (ไม่เกิน 2-5 คำ)

3. [YouTube Description] — ย่อหน้าแรก (3-4 บรรทัด) ที่เขียนยั่วน้ำลาย ดึง Pain Point ให้คนกดดูทันที พร้อม Hashtag 5-8 อัน

4. [Voice & TTS Guide] — วิเคราะห์อารมณ์ของสคริปต์ และแนะนำการตั้งค่าเสียง โดยบังคับให้เลือกจากรายชื่อเสียงที่มีอยู่จริงเท่านั้น ห้ามแต่งชื่อเสียงขึ้นมาเองเด็ดขาด:
- ElevenLabs: Mark (สบาย/เป็นธรรมชาติ), Mark (Casual) (สบายๆ/Relaxed and light), Peter (มั่นใจ/เล่าเรื่อง), Hope (ร่าเริง/สดใส), Cassidy (ชัดเจน/มั่นใจ)
- Gemini TTS: Kore (หญิง/หนักแน่น/มั่นใจ), Charon (ทุ้ม/มีพลัง), Fenrir (ดุดัน/จริงจัง), Alnilam (หนักแน่น/จริงจัง), Aoede (นุ่มนวล/เป็นธรรมชาติ)
- Tone เสียง ต้องเขียนเป็นภาษาอังกฤษ prompt เท่านั้น (เช่น Calm, Serious, Mysterious, Confident)

5. [Native AI Image Prompt (Template Creator)] — ออกแบบ "แม่แบบ Template สำหรับสร้างภาพหน้าปก Thumbnail" ที่สอดคล้องกับ DNA ของช่องนี้
รูปแบบบังคับ:
Image Prompt: "(คาแรคเตอร์หลัก สถานที่ ท่าทาง สีหน้า). Subject positioned firmly on the far right side of the frame, leaving a massive empty dark negative space on the entire left side for text overlay. (โทนแสง เกรดสี สไตล์ภาพ)"
Negative Prompt: "(รายการสิ่งที่ห้ามปรากฏในภาพ)"


[TTS Formatting (Technical Instruction)] บังคับใช้อย่างเคร่งครัดที่สุด หากฝ่าฝืนระบบจะพัง
1. "Strict 1-Line = 1-Thought": บังคับกดขึ้นบรรทัดใหม่ (Enter) ทุกครั้งที่จบ 1 ประโยค ห้ามมีเกิน 2 ประโยคใน 1 บรรทัดเด็ดขาด
2. "Punctuation Control": ใช้เฉพาะ "จุดไข่ปลา (...)" ท้ายประโยคเพื่อสร้างจังหวะหยุดพัก
3. "Zero Symbols Ban": ห้ามใช้เครื่องหมายตกใจ (!), คำถาม (?), คำพูด (" " หรือ ' '), หรือวงเล็บ ( ) ในบทพูดเด็ดขาด`,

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

            // ── Studio (Content Creator) ──────────────────
            studioPersonas: {},
            activeStudioPersona: '',
            isSyncingPersonas: false,
            personaSyncError: '',
            setStudioPersonas: (p) => set((s) => ({
                studioPersonas: p,
                activeStudioPersona: p[s.activeStudioPersona] ? s.activeStudioPersona : getFirstStudioPersonaName(p),
            })),
            setActiveStudioPersona: (name) => set({ activeStudioPersona: name }),
            clearPersonaSyncError: () => set({ personaSyncError: '' }),
            upsertStudioPersona: (name, data) =>
                set((s) => {
                    const newPersonas = { ...s.studioPersonas, [name]: data };
                    void syncStudioPersonasToCloud(newPersonas).then((error: string | null) => {
                        if (error) {
                            console.error('Failed to sync studio personas to cloud', error);
                            set({ personaSyncError: `บันทึกบทบาทขึ้น Cloud ไม่สำเร็จ: ${error}` });
                            return;
                        }

                        set({ personaSyncError: '' });
                    });

                    return {
                        studioPersonas: newPersonas,
                        activeStudioPersona: name,
                        personaSyncError: '',
                    };
                }),
            deleteStudioPersona: (name) =>
                set((s) => {
                    const p = { ...s.studioPersonas };
                    delete p[name];
                    const nextActiveStudioPersona = s.activeStudioPersona === name
                        ? getFirstStudioPersonaName(p)
                        : s.activeStudioPersona;

                    void syncStudioPersonasToCloud(p).then((error: string | null) => {
                        if (error) {
                            console.error('Failed to sync studio personas to cloud', error);
                            set({ personaSyncError: `ลบบทบาทบน Cloud ไม่สำเร็จ: ${error}` });
                            return;
                        }

                        set({ personaSyncError: '' });
                    });

                    return {
                        studioPersonas: p,
                        activeStudioPersona: nextActiveStudioPersona,
                        personaSyncError: '',
                    };
                }),
            
            // ── Cloud Sync ───────────────────────────────
            fetchPersonasFromCloud: async () => {
                set({ isSyncingPersonas: true, personaSyncError: '' });
                try {
                    const res = await fetch('/api/user/personas');
                    if (!res.ok) {
                        let message = `HTTP ${res.status}`;

                        try {
                            const errorBody = await res.json();
                            message = errorBody?.error || message;
                        } catch {
                            // ignore JSON parse issues for non-JSON error responses
                        }

                        set({ personaSyncError: `โหลดบทบาทจาก Cloud ไม่สำเร็จ: ${message}` });
                        return;
                    }

                    const data = await res.json();
                    if (Object.keys(data).length > 0) {
                        set((s) => ({
                            studioPersonas: data,
                            activeStudioPersona: data[s.activeStudioPersona]
                                ? s.activeStudioPersona
                                : getFirstStudioPersonaName(data),
                            personaSyncError: '',
                        }));
                    }
                } catch (e) {
                    console.error("Failed to sync personas from cloud", e);
                    set({
                        personaSyncError: `โหลดบทบาทจาก Cloud ไม่สำเร็จ: ${e instanceof Error ? e.message : String(e)}`,
                    });
                } finally {
                    set({ isSyncingPersonas: false });
                }
            },
        }),
        {
            name: 'studio-personas',
            storage: createJSONStorage(() => userScopedStorage),
            merge: (persistedState: any, currentState) => {
                const merged = { ...currentState, ...persistedState };
                const studioPersonas = merged.studioPersonas && typeof merged.studioPersonas === 'object'
                    ? merged.studioPersonas
                    : {};

                merged.studioPersonas = studioPersonas;
                merged.activeStudioPersona = studioPersonas[merged.activeStudioPersona]
                    ? merged.activeStudioPersona
                    : getFirstStudioPersonaName(studioPersonas);
                merged.personaSyncError = '';

                return merged;
            }
        }
    )
);

registerStoreForRehydration(() => usePersonaStore.persist.rehydrate());

// ── Studio State (in-memory, reset on page load) ────────────────────────

interface StudioState {
    // Step navigation
    currentStep: 1 | 2 | 3 | 4 | 5;
    setStep: (step: 1 | 2 | 3 | 4 | 5) => void;

    // Step 1 — Ideator
    ideaInput: string;
    length: string;
    generatedIdeas: IdeaCard[];
    selectedIdea: IdeaCard | null;
    setIdeaInput: (v: string) => void;
    setLength: (v: string) => void;
    setGeneratedIdeas: (v: IdeaCard[]) => void;
    setSelectedIdea: (v: IdeaCard | null) => void;

    // Step 2 — Script
    topicInput: string;
    scriptText: string;
    hookStyle: string;
    setTopicInput: (v: string) => void;
    setScriptText: (v: string) => void;
    setHookStyle: (v: string) => void;

    // Short Mode
    shortMode: boolean;
    setShortMode: (v: boolean) => void;
    shortScript: string;
    setShortScript: (v: string) => void;

    // Step 3 — Voice / TTS
    voiceTone: string;
    setVoiceTone: (v: string) => void;
    tonePreset: string;
    setTonePreset: (v: string) => void;
    selectedVoice: string;
    setSelectedVoice: (v: string) => void;
    recommendedVoiceLabel: string;
    setRecommendedVoiceLabel: (v: string) => void;
    parsedChunks: SceneChunk[];
    setParsedChunks: (v: SceneChunk[]) => void;
    updateChunk: (idx: number, data: Partial<SceneChunk>) => void;

    // Step 4 — Visuals
    dnaCoverFile: File | null;
    dnaCoverUrl: string | null;
    setDnaCover: (file: File | null, url: string | null) => void;
    activeChunks: boolean[];
    setActiveChunks: (v: boolean[] | ((prev: boolean[]) => boolean[])) => void;
    activeCues: Record<string, boolean>;
    setActiveCues: (v: Record<string, boolean> | ((prev: Record<string, boolean>) => Record<string, boolean>)) => void;
    updateVisualCue: (chunkIdx: number, cueIdx: number, data: Partial<VisualCue>) => void;

    // Step 5 — Export / Editor
    bgmFile: File | null;
    bgmUrl: string | null;
    setBgm: (file: File | null, url: string | null) => void;
    overlayEnabled: boolean;
    setOverlayEnabled: (v: boolean) => void;
    overlayFile: File | null;
    overlayUrl: string | null;
    overlayOpacity: number;
    setOverlay: (file: File | null, url: string | null) => void;
    setOverlayOpacity: (v: number) => void;

    // Global Typography
    subtitleFont: string;
    subtitleFontSize: number;
    subtitleY: number;
    setSubtitleFont: (v: string) => void;
    setSubtitleFontSize: (v: number) => void;
    setSubtitleY: (v: number) => void;

    // Media Timing / Render Options
    coverDuration: number;
    brollDuration: number;
    introDuration: number;
    outroDuration: number;
    bgmVolume: number;
    setCoverDuration: (v: number) => void;
    setBrollDuration: (v: number) => void;
    setIntroDuration: (v: number) => void;
    setOutroDuration: (v: number) => void;
    setBgmVolume: (v: number) => void;

    // Fade transition
    fadeEnabled: boolean;
    fadeDuration: number;
    setFadeEnabled: (v: boolean) => void;
    setFadeDuration: (v: number) => void;

    // Voice Speed
    voiceSpeed: number;
    setVoiceSpeed: (v: number) => void;

    // Dark Strip behind OST
    enableDarkStrip: boolean;
    setEnableDarkStrip: (v: boolean) => void;

    // Render resolution
    resolutionHeight: number;
    setResolutionHeight: (v: number) => void;

    // Orientation
    orientation: 'vertical' | 'horizontal';
    setOrientation: (v: 'vertical' | 'horizontal') => void;

    packagingText: string;
    setPackagingText: (v: string) => void;
    isExporting: boolean;
    setIsExporting: (v: boolean) => void;

    // Visual Flow Mode (Story Flow feature)
    visualFlowMode: 'dna_cover_loop' | 'story_flow';
    setVisualFlowMode: (v: 'dna_cover_loop' | 'story_flow') => void;
}

export const useStudioStore = create<StudioState>((set) => ({
    currentStep: 1,
    setStep: (step) => set({ currentStep: step }),

    ideaInput: '',
    length: '8-12',
    generatedIdeas: [],
    selectedIdea: null,
    setIdeaInput: (v) => set({ ideaInput: v }),
    setLength: (v) => set({ length: v }),
    setGeneratedIdeas: (v) => set({ generatedIdeas: v }),
    setSelectedIdea: (v) => set({ selectedIdea: v }),

    topicInput: '',
    scriptText: '',
    hookStyle: '',
    setTopicInput: (v) => set({ topicInput: v }),
    setScriptText: (v) => set({ scriptText: v }),
    setHookStyle: (v) => set({ hookStyle: v }),

    shortMode: false,
    setShortMode: (v) => set({ shortMode: v }),
    shortScript: '',
    setShortScript: (v) => set({ shortScript: v }),

    voiceTone: '',
    setVoiceTone: (v) => set({ voiceTone: v }),
    tonePreset: '',
    setTonePreset: (v) => set({ tonePreset: v }),
    selectedVoice: 'Kore',
    setSelectedVoice: (v) => set({ selectedVoice: v }),
    recommendedVoiceLabel: '',
    setRecommendedVoiceLabel: (v) => set({ recommendedVoiceLabel: v }),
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
    activeChunks: [],
    setActiveChunks: (v) => set((s) => ({
        activeChunks: typeof v === 'function' ? v(s.activeChunks) : v
    })),
    activeCues: {},
    setActiveCues: (v) => set((s) => ({
        activeCues: typeof v === 'function' ? v(s.activeCues) : v
    })),
    updateVisualCue: (chunkIdx, cueIdx, data) =>
        set((s) => {
            const chunks = [...s.parsedChunks];
            const cues = [...(chunks[chunkIdx].visualCues || [])];
            cues[cueIdx] = { ...cues[cueIdx], ...data };
            chunks[chunkIdx] = { ...chunks[chunkIdx], visualCues: cues };
            return { parsedChunks: chunks };
        }),

    bgmFile: null,
    bgmUrl: null,
    setBgm: (file, url) => set({ bgmFile: file, bgmUrl: url }),
    overlayEnabled: false,
    setOverlayEnabled: (v) => set({ overlayEnabled: v }),
    overlayFile: null,
    overlayUrl: null,
    overlayOpacity: 30,
    setOverlay: (file, url) => set({ overlayFile: file, overlayUrl: url }),
    setOverlayOpacity: (v) => set({ overlayOpacity: v }),

    subtitleFont: 'Kanit',
    subtitleFontSize: 26,
    subtitleY: 85,
    setSubtitleFont: (v) => set({ subtitleFont: v }),
    setSubtitleFontSize: (v) => set({ subtitleFontSize: v }),
    setSubtitleY: (v) => set({ subtitleY: v }),

    coverDuration: 4,
    brollDuration: 30,
    introDuration: 0,
    outroDuration: 0,
    bgmVolume: 15,
    setCoverDuration: (v) => set({ coverDuration: v }),
    setBrollDuration: (v) => set({ brollDuration: v }),
    setIntroDuration: (v) => set({ introDuration: v }),
    setOutroDuration: (v) => set({ outroDuration: v }),
    setBgmVolume: (v) => set({ bgmVolume: v }),

    fadeEnabled: true,
    fadeDuration: 0.8,
    setFadeEnabled: (v: boolean) => set({ fadeEnabled: v }),
    setFadeDuration: (v: number) => set({ fadeDuration: v }),

    voiceSpeed: 1.0,
    setVoiceSpeed: (v: number) => set({ voiceSpeed: v }),

    enableDarkStrip: true,
    setEnableDarkStrip: (v: boolean) => set({ enableDarkStrip: v }),

    resolutionHeight: 1080,
    setResolutionHeight: (v) => set({ resolutionHeight: v }),

    orientation: 'horizontal',
    setOrientation: (v) => set({ orientation: v }),

    packagingText: '',
    setPackagingText: (v) => set({ packagingText: v }),
    isExporting: false,
    setIsExporting: (v) => set({ isExporting: v }),

    // Visual Flow Mode — default to dna_cover_loop for backward compatibility
    visualFlowMode: 'dna_cover_loop',
    setVisualFlowMode: (v) => set({ visualFlowMode: v }),
}));

// ── Story Engine Store ──────────────────────────────────────────────────────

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

// ── Fashion Store ─────────────────────────────────────────────────────────

export interface FashionState {
    productImageDataUrl: string | null;
    modelImageDataUrl: string | null;
    fashionImageProvider: 'google' | 'kie' | 'wavespeed';
    setProductImage: (url: string | null) => void;
    setModelImage: (url: string | null) => void;
    // Persisted result state (survives navigation)
    selectedImageUrl: string | null;
    videoResultUrl: string | null;
    setSelectedImageUrl: (url: string | null) => void;
    setVideoResultUrl: (url: string | null) => void;
    // Fashion Personas (independent from AI Studio)
    fashionPersonas: string[];
    activeFashionPersona: string;
    addFashionPersona: (name: string) => void;
    deleteFashionPersona: (name: string) => void;
    setActiveFashionPersona: (name: string) => void;
    setFashionImageProvider: (p: 'google' | 'kie' | 'wavespeed') => void;
}

export const useFashionStore = create<FashionState>()(
    persist(
        (set) => ({
            productImageDataUrl: null,
            modelImageDataUrl: null,
            fashionImageProvider: 'kie',
            setProductImage: (url) => set({ productImageDataUrl: url }),
            setModelImage: (url) => set({ modelImageDataUrl: url }),
            setFashionImageProvider: (p) => set({ fashionImageProvider: p }),
            // Persisted result state
            selectedImageUrl: null,
            videoResultUrl: null,
            setSelectedImageUrl: (url) => set({ selectedImageUrl: url }),
            setVideoResultUrl: (url) => set({ videoResultUrl: url }),
            // Personas — independent from AI Studio
            fashionPersonas: ['MASTER_ROLE', 'UGC Style'],
            activeFashionPersona: 'MASTER_ROLE',
            addFashionPersona: (name) =>
                set((s) => ({
                    fashionPersonas: s.fashionPersonas.includes(name)
                        ? s.fashionPersonas
                        : [...s.fashionPersonas, name],
                    activeFashionPersona: name,
                })),
            deleteFashionPersona: (name) =>
                set((s) => {
                    const next = s.fashionPersonas.filter((n) => n !== name);
                    return {
                        fashionPersonas: next,
                        activeFashionPersona:
                            s.activeFashionPersona === name
                                ? (next[0] || '')
                                : s.activeFashionPersona,
                    };
                }),
            setActiveFashionPersona: (name) => set({ activeFashionPersona: name }),
        }),
        { 
            name: 'fashion-store',
            storage: createJSONStorage(() => userScopedStorage),
            partialize: (state) => ({
                fashionPersonas: state.fashionPersonas,
                activeFashionPersona: state.activeFashionPersona,
                fashionImageProvider: state.fashionImageProvider,
            }),
        }
    )
);

registerStoreForRehydration(() => useFashionStore.persist.rehydrate());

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

// ── Render Queue Store (Persisted) ────────────────────────────────────────

export interface RenderJob {
    jobId: string;
    projectName: string;
    status: 'waiting' | 'active' | 'completed' | 'failed' | 'uploading';
    progress: number;
    error?: string;
    gdriveUrl?: string;
    downloadUrl?: string;
    createdAt: number;
    startedAt?: number;      // เวลาที่เริ่ม render จริง (active)
    completedAt?: number;    // เวลาที่ render เสร็จหรือ failed
}

interface RenderQueueState {
    jobs: RenderJob[];
    addJob: (job: RenderJob) => void;
    updateJob: (jobId: string, data: Partial<RenderJob>) => void;
    removeJob: (jobId: string) => void;
    clearCompleted: () => void;
}

// ── Short Queue Store (Persisted) ────────────────────────────────────────────

export interface ShortTriplet {
    line: string;
    broll: string;
    text: string;
}

export interface ShortScene {
    audioDataUrl?: string;
    imageDataUrl?: string;
    audioStatus?: 'idle' | 'loading' | 'done' | 'error';
    imageStatus?: 'idle' | 'loading' | 'done' | 'error';
}

export interface ShortJob {
    id: string;
    epName: string;
    shortScript: string;
    status: 'pending' | 'rendering' | 'done' | 'error';
    createdAt: number;
    error?: string;
    renderJobId?: string;
    renderProgress?: number;
    ttsVoice?: string;
    triplets?: ShortTriplet[];
    scenes?: ShortScene[];
}

interface ShortQueueState {
    jobs: ShortJob[];
    addJob: (job: ShortJob) => void;
    updateJob: (id: string, data: Partial<ShortJob>) => void;
    removeJob: (id: string) => void;
    clearCompleted: () => void;
}

export const useShortQueueStore = create<ShortQueueState>()(
    persist(
        (set) => ({
            jobs: [],
            addJob: (job) => set((s) => ({ jobs: [job, ...s.jobs] })),
            updateJob: (id, data) =>
                set((s) => ({
                    jobs: s.jobs.map((j) => (j.id === id ? { ...j, ...data } : j)),
                })),
            removeJob: (id) =>
                set((s) => ({
                    jobs: s.jobs.filter((j) => j.id !== id),
                })),
            clearCompleted: () =>
                set((s) => ({
                    jobs: s.jobs.filter((j) => j.status !== 'done'),
                })),
        }),
        { name: 'studio-short-queue', storage: createJSONStorage(() => userScopedStorage) }
    )
);

registerStoreForRehydration(() => useShortQueueStore.persist.rehydrate());

export const useRenderQueueStore = create<RenderQueueState>()(
    persist(
        (set) => ({
            jobs: [],
            addJob: (job) => set((s) => ({ jobs: [job, ...s.jobs] })),
            updateJob: (id, data) =>
                set((s) => ({
                    jobs: s.jobs.map((j) => (j.jobId === id ? { ...j, ...data } : j)),
                })),
            removeJob: (id) =>
                set((s) => ({
                    jobs: s.jobs.filter((j) => j.jobId !== id),
                })),
            clearCompleted: () =>
                set((s) => ({
                    jobs: s.jobs.filter((j) => j.status !== 'completed'),
                })),
        }),
        { name: 'studio-render-queue', storage: createJSONStorage(() => userScopedStorage) }
    )
);

registerStoreForRehydration(() => useRenderQueueStore.persist.rehydrate());
