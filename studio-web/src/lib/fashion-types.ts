// ── Fashion Mode Types ────────────────────────────────────────────────────

export type FashionImageProvider = 'google' | 'kie' | 'wavespeed';

export interface FashionRefImage {
    base64: string;
    mimeType: string;
}

export interface FashionGenerationInput {
    prompt: string;
    aspect: string;               // '9:16' default
    refImages: FashionRefImage[]; // [ref1: product, ref2: model]
    provider: FashionImageProvider;
    apiKey: string;
    imageSize?: ImageSizePreset;  // resolution preset
}

export interface FashionJobState {
    status: 'idle' | 'building_prompt' | 'generating' | 'done' | 'failed';
    resultUrl: string | null;
    error: string | null;
}

// ── Structured Form Types ────────────────────────────────────────────────

export type ProductCategory =
    | 'เสื้อตัวเดียว'
    | 'ชุดเซ็ตขาสั้น'
    | 'ชุดเซ็ตขายาว'
    | 'กางเกง'
    | 'กระโปรง'
    | 'ชุดเดรส';

export type BottomPairing =
    | 'กางเกงยีนขาว'
    | 'กางเกงขาสั้นสีดำ'
    | 'กระโปรงมินิ'
    | 'กางเกงสีครีม'
    | 'Auto (AI เลือก)';

export type ScenePreset =
    | 'คาเฟ่ balcony'
    | 'ริมทะเล'
    | 'ในบ้านมินิมอล'
    | 'สตูดิโอขาว'
    | 'ตลาดนัดสาย'
    | 'Custom...';

export type Mood =
    | 'สนุก/มีความสุข'
    | 'มั่นใจ'
    | 'สบายๆ ธรรมชาติ'
    | 'Professional'
    | 'Auto';

export type Accessory = 'Minimal Jewelry' | 'Smartwatch' | 'Bag' | 'Auto match';

// ── Image Size Presets ────────────────────────────────────────────────────

export type ImageSizePreset = 'standard' | 'hd' | '1k';

export interface ImageSizeOption {
    id: ImageSizePreset;
    label: string;
    labelTh: string;
    wavespeedSize: string;   // WxH format for WaveSpeed
    kieSize: string;         // WxH format for Kie.ai
}

export const FASHION_IMAGE_SIZES: ImageSizeOption[] = [
    {
        id: 'hd',
        label: '1K',
        labelTh: '1K (720×1280)',
        wavespeedSize: '720*1280',
        kieSize: '1k',
    },
    {
        id: '1k',
        label: '2K',
        labelTh: '2K (1024×1792)',
        wavespeedSize: '1024*1792',
        kieSize: '2k',
    },
];

export interface FashionFormInput {
    productCategory: ProductCategory | '';
    bottomPairing: BottomPairing | '';
    scene: ScenePreset | '';
    customScene: string;
    mood: Mood | '';
    accessories: Accessory[];
    extraDetails: string;
}

// ── Pose System ───────────────────────────────────────────────────────────

export type PoseId = 'random' | 'pose_a' | 'pose_b' | 'pose_c' | 'pose_d' | 'pose_e';

export interface PoseOption {
    id: PoseId;
    label: string;          // Thai display name
    promptEn: string;       // English text injected into image prompt
}

export const FASHION_POSES: PoseOption[] = [
    {
        id: 'random',
        label: '🎲 Random (AI เลือก)',
        promptEn: '',
    },
    {
        id: 'pose_a',
        label: '🧍 POSE A — Icon Stand [ยืนมั่นใจ มือแตะหู]',
        promptEn: 'Standing straight facing camera, weight shifted to one leg, one hand raised touching ear. Confident eye contact with lens. Classic editorial stance.',
    },
    {
        id: 'pose_b',
        label: '✋ POSE B — Modern Touch [มือเท้าสะเอว]',
        promptEn: 'Slightly turned maximum 15 degrees from camera, one hand resting on hip, opposite hand relaxed at side. Showcases outfit silhouette and waist. Effortless confidence.',
    },
    {
        id: 'pose_c',
        label: '🚶 POSE C — Natural Stride [เดินเข้าหากล้อง]',
        promptEn: 'Mid-stride walking naturally toward camera, relaxed arm swing, one foot forward, slight natural body movement. Fabric in motion. Candid commercial energy.',
    },
    {
        id: 'pose_d',
        label: '💪 POSE D — Modern Arch [โค้งตัว มือแตะหลังศีรษะ]',
        promptEn: 'Back slightly arched, one arm raised with hand touching back of head, elbow wide open to the side. Chest forward. Outfit fabric fully visible and open. High-fashion editorial.',
    },
    {
        id: 'pose_e',
        label: '👖 POSE E — Pocket Hook [มือเกี่ยวกระเป๋ากางเกง]',
        promptEn: 'Facing camera directly, one finger hooked over waistband or pocket, slight elbow flare. Relaxed and cool. Draws attention to waistline and outfit detail.',
    },
];

// ── Video Motion Types ────────────────────────────────────────────────────

export type VideoMotionType = 'walk' | 'zoom' | 'ugc_mirror' | 'ugc_zoom';

export type FashionVideoProvider = 'kie' | 'wavespeed';

export interface FashionVideoInput {
    imageUrl: string;           // URL or data URL of the selected image
    videoPrompt: string;        // Full video generation prompt
    provider: FashionVideoProvider;
    apiKey: string;
    duration?: number;          // seconds (default 6)
}

export interface FashionVideoJobState {
    status: 'idle' | 'generating' | 'done' | 'failed';
    resultUrl: string | null;
    error: string | null;
}

// ── Video Prompt Constants ────────────────────────────────────────────────
// Plain-text directive style — concise and efficient for Grok 720p

/**
 * WALK — Lateral tracking shot, model walks toward camera
 */
export const VIDEO_PROMPT_WALK = `Female model from reference image walking slowly toward camera. Face, outfit, and background must be identical to reference image throughout. 9:16 vertical portrait. 6 seconds.
CAMERA: Smooth lateral tracking pan — camera glides left to right at walking pace. Model stays centered. Background shifts in parallax creating depth. No zoom. No orbit. No spin.
ACTION: Natural unhurried walk toward camera. Arms swing relaxed. Hands never touch or adjust outfit. Maintain identical walking cadence and speed from frame 0 to frame 6 — no deceleration, no acceleration, no transition pose. Continuous uninterrupted motion throughout.
EXPRESSION: Model wears a soft natural expression throughout — relaxed lips with a subtle effortless smile, eyes bright and alive, gaze directed slightly past camera lens as if noticing something pleasant. Expression is candid and unposed, like walking between shots. Not a full beam smile. Not stone-faced. Brow relaxed, cheeks softly lifted, jaw unclenched. Expression must remain consistent and warm for all 6 seconds — no neutral resets.
LIGHTING: Soft frontal key light locked to face throughout. Bright even skin tone. No harsh shadows under eyes or cheeks.
FABRIC: Structure and flow revealed through walking bounce and subtle airflow response only.
NEGATIVE: spinning, orbit camera, touching outfit, side-profile over 1s, harsh face shadows, static freeze, weight shift pause, gait stutter, step hesitation, mid-clip pose transition, deceleration near end, blank expression, emotionless face, forced smile, toothy grimace, downcast eyes, frown, tense jaw.`;

/**
 * ZOOM — Product detail reveal with close-in camera choreography
 */
export const VIDEO_PROMPT_ZOOM = `Female model from reference image. Outfit and background locked exactly to reference. 9:16 vertical portrait. 6 seconds.
ACTION: Model transitions from a slow step into a relaxed casual stance — weight naturally distributed, slightly asymmetric posture, subtle breathing. She is unaware of camera, not posing.
CAMERA SEQUENCE:
0–1s: Model slows to natural standing position.
1–2.5s: Camera pushes in smoothly toward upper torso — reveal fabric texture, weave detail, and stitching.
2.5–3.5s: Smooth downward pan from chest to waist level.
3.5–6s: Gradual pull-back revealing full upper body and face framing.
LIGHTING: Consistent soft frontal daylight. Bright face. Even skin tone throughout.
FABRIC: Visible textile weave, natural micro-folds, fit and silhouette preserved exactly.
NEGATIVE: outfit redesign, garment modification, model posing artificially, camera below waist during downward phase, static freeze, harsh shadows.`;

/**
 * UGC MIRROR — Silent handheld mirror selfie, no speech
 */
export const UGC_VIDEO_PROMPT_MIRROR = `Silent handheld mirror selfie video of the woman from reference image. UGC style — raw authentic smartphone footage. 9:16 vertical. 6 seconds.

STRICT: Zero speech. Zero mouth movement. Lips fully stationary throughout. Natural smile or neutral expression only. Model holds phone naturally facing mirror — body does not rotate.

CAMERA SEQUENCE (only movement):
0–2s: Camera slowly pushes in toward mirror reflection, focusing on fabric texture and waistline detail.
2–4s: Smooth natural pan downward from waist to bottom of garment.
4–6s: Gradual pull-back to original full-look framing.

HANDHELD FEEL: Slight organic micro-shakes and natural drift — authentic person filming a quick fit check. Not mechanical. Not tripod.

STYLE: UGC, mirror selfie, natural home environment, authentic raw footage.

NEGATIVE: talking, mouth movement, lip-sync, body rotation, robotic movement, blurred face, static tripod.`;

/**
 * UGC ZOOM — Dynamic mirror selfie with push-in and reveal
 */
export const UGC_VIDEO_PROMPT_ZOOM = `Dynamic handheld mirror selfie video of the woman from reference image. UGC style — raw authentic smartphone footage. 9:16 vertical. 6 seconds.

CAMERA SEQUENCE:
0–3s CLOSE-IN: Start medium shot. Camera physically moves closer toward mirror reflection while tilting downward — from chest/top area, scanning past waistline, ending on pants/shorts area. Feels like a natural fabric inspection.
3–6s PULL-BACK REVEAL: Camera smoothly pulls back without cut, widening to full-body view showing complete outfit naturally after the detail inspection.

HANDHELD FEEL: Push-in, tilt, and pull-back must feel organic — slight natural hand tremors, imperfect framing adjustments. Not mechanical zoom, not robotic slider.

STYLE: UGC, mirror selfie, raw smartphone, natural home environment, dynamic and authentic.

NEGATIVE: static shot, tripod, optical zoom effect, jerky movement, blurry detail, too fast.`;


