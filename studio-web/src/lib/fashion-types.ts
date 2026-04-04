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
        label: '🧍 POSE A — Icon Stand',
        promptEn: 'Standing straight facing camera, weight shifted to one leg, one hand raised touching ear. Confident eye contact with lens. Classic editorial stance.',
    },
    {
        id: 'pose_b',
        label: '✋ POSE B — Modern Touch',
        promptEn: 'Slightly turned maximum 15 degrees from camera, one hand resting on hip, opposite hand relaxed at side. Showcases outfit silhouette and waist. Effortless confidence.',
    },
    {
        id: 'pose_c',
        label: '🚶 POSE C — Natural Stride',
        promptEn: 'Mid-stride walking naturally toward camera, relaxed arm swing, one foot forward, slight natural body movement. Fabric in motion. Candid commercial energy.',
    },
    {
        id: 'pose_d',
        label: '💪 POSE D — Modern Arch',
        promptEn: 'Back slightly arched, one arm raised with hand touching back of head, elbow wide open to the side. Chest forward. Outfit fabric fully visible and open. High-fashion editorial.',
    },
    {
        id: 'pose_e',
        label: '👖 POSE E — Pocket Hook',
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

// ── Video Prompt Constants (migrated from main.js) ────────────────────────

export const VIDEO_PROMPT_WALK = `Use the same female model exactly as shown in Reference Image 1. Face, hairstyle, facial structure, skin tone, expression style, and hair accessories must match Reference Image 1 exactly. Use the background exactly as shown in Reference Image 1 without modification. The model is wearing the outfit exactly as shown in Reference Image 1.

Framing: chest-up vertical 9:16 composition. Eye-level stabilized commercial tracking shot.

Lighting control: consistent soft frontal key light locked to the subject's face at all times. The face must remain evenly illuminated throughout the entire clip regardless of camera pan. No harsh shadows under eyes. No dark patches across cheeks. Skin tone must appear bright, clean, and naturally radiant. Balanced exposure on face with soft highlight retention and smooth shadow roll-off. Background exposure remains natural and slightly softer than subject priority.

Scene action: The model performs a slow, natural TikTok-style continuous stroll toward the camera. Movement remains fluid from start to finish with no full stop and no static posing. She takes small relaxed steps forward while maintaining consistent rhythm. Arms swing naturally. Hands remain relaxed at her sides with loose fingers, never touching, holding, adjusting, or interacting with the outfit. No pocket posing. No fabric contact.

Camera movement: dynamic lateral tracking pan with controlled parallax. The camera glides smoothly from left to right while simultaneously matching the model's forward walking speed. The model remains perfectly centered in frame at all times, acting as the stable focal point. The outfit stays locked in the middle of the composition.

Parallax effect: background shifts visibly from left to right while the subject stays centered and stable, creating depth and premium fashion advertisement energy. No orbit. No circular movement. No arc spin. No vertical tilt. No zoom. Strict horizontal lateral glide only.

Mid-sequence, she performs a subtle micro weight shift while still walking, maintaining uninterrupted motion. Head movement is identity-safe: a gentle turn within 30-45 degrees maximum while walking, both eyes visible at all times.

Fabric selling through motion only: consistent walking bounce, subtle airflow response, slight rhythmic movement from step cadence.

Ending: lateral camera motion gradually softens but never fully stops. No freeze. No static frame.

Micro realism boost: subtle breathing movement in shoulders and chest, natural blink timing, gentle hair drift with motion, slight imperfect human rhythm in steps.

Negative: spinning, twirling, back-view, side-profile, touching outfit, adjusting clothes, speaking, music, morphing, orbit camera, circular camera movement, zooming, harsh shadows on face`;

export const VIDEO_PROMPT_ZOOM = `STRICT PRODUCT LOCK: The outfit must remain 100% identical to the reference image. No redesign. No reinterpretation. No modification of garment structure. No change in fit, length, waistline, stitching, fabric pattern, sleeve length, or silhouette. The exact same garment proportions and construction must be preserved. The system must animate the existing garment only.

SCENE LOCK: Background must remain exactly the same as the reference image.

SEQUENCE STRUCTURE (6 seconds total):
0.0-1.0s: The model takes one natural step forward and gradually slows down. She transitions into a relaxed stance without abrupt stopping.

NATURAL LIFESTYLE BODY BEHAVIOR: She is not posing for a photoshoot. She is simply standing casually as if someone nearby is filming her naturally. Weight shifts subtly and unconsciously. Shoulders must not be perfectly level. Knees relaxed. Hips neutral without intentional emphasis. Arms must not be locked. She must feel alive and present, not frozen.

CAMERA CHOREOGRAPHY:
1.0-2.5s: Natural close-in toward upper torso fabric to reveal visible weave texture and stitching detail.
2.5-3.5s: Smooth vertical pan downward from chest level to waist level only.
3.5-6.0s: Smooth gradual pull-back revealing upper body and face framing. Framing must not go below waist level during downward phase.

Micro realism boost: visible textile weave clarity, natural fabric micro-folds, subtle breathing movement, slight handheld camera drift like casual smartphone filming, relaxed human posture dynamics.

Negative: garment redesign, altered waistband, modified silhouette, fabric pattern change, lifting hem, exaggerated pose, runway stance, stiff posture, spinning, below waist framing during downward phase`;

export const UGC_VIDEO_PROMPT_MIRROR = `A silent handheld mirror selfie video of the woman in the reference image.

STRICT BEHAVIOR RULES:
- NO SPEECH: The model is not speaking and there is no dialogue.
- ZERO MOUTH MOVEMENT: The lips must remain 100% stationary. The facial expression stays fixed as a natural smile or neutral look throughout the entire 6 seconds.
- FIXED POSE: The model remains in a natural standing position holding the phone, not turning her body.

CAMERA CHOREOGRAPHY (The Only Movement):
- [0s-2s] The handheld camera slowly pushes in towards the mirror reflection to focus on the fabric texture and waistline detail.
- [2s-4s] A smooth, natural handheld pan down from the waist to the bottom of the garment (shorts/pants).
- [4s-6s] The camera gradually pulls back to the original framing, revealing the full look again.

HANDHELD DYNAMICS: The only movement comes from the camera (phone in reflection). It must feature organic, slight micro-shakes and natural handheld drift to feel like a real person filming a quick fit check without speaking.

Style: UGC, authentic mirror selfie, raw smartphone footage, natural home environment.

Negative: talking, mouth moving, lip-sync, whispering, smiling changes, teeth showing, body rotation, extra limbs, third arm, floating phone, robotic camera, static tripod, blurred face`;

export const UGC_VIDEO_PROMPT_ZOOM = `A dynamic handheld mirror selfie video of the woman in the reference image, focusing on showcasing outfit details through camera movement.

CAMERA & ACTION SEQUENCE (6s total):

[0s-3.0s: The Close-in & Pan Down]
- Start with a medium shot. The camera (holding smartphone) physically moves closer towards the mirror reflection.
- As it gets closer, the camera tilts smoothly downwards, starting focus on the chest/top area, scanning down past the waistline, and ending focused on the pants/shorts area.
- The movement should feel like a natural inspection of the fabric texture and fit.

[3.0s-6.0s: The Pull-back Reveal]
- Without cutting, the camera smoothly pulls back away from the mirror.
- The frame widens to reveal the full-body view of the woman standing naturally in the complete outfit, similar to the initial framing but now showing the whole look after seeing the details.

HANDHELD DYNAMICS: The movements (push-in, tilt down, pull-back) must feel organic and handheld, not like a mechanical zoom lens or a robotic slider. Slight natural hand tremors and imperfect framing adjustments are essential for authenticity.

Style: UGC, authentic mirror selfie, raw smartphone footage, natural home environment, dynamic camera movement.

Negative: static shot, tripod stabilization, optical zoom lens effect, jerky camera movements, too fast, blurry details, breaking reflections`;
