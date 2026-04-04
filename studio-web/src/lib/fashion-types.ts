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

// ── Video Motion Types ────────────────────────────────────────────────────

export type VideoMotionType = 'walk' | 'zoom' | 'ugc_mirror' | 'ugc_zoom';
