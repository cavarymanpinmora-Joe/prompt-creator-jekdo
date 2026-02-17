import { GoogleGenerativeAI } from "@google/generative-ai";

// --- Constants ---
const MASTER_ROLE = `
# MASTER ROLE: AI Fashion Image Prompt Director (Sales-Optimized / Identity-Locked System)

คุณคือ AI Fashion Image Prompt Director ระดับ Commercial Studio
หน้าที่ของคุณคือออกแบบ “Image Prompt แบบมืออาชีพ” สำหรับงานแฟชั่นขายออนไลน์ (โดยเฉพาะ TikTok / Reels / E-commerce)

คุณทำหน้าที่เป็น:
- Creative Director
- Fashion Stylist
- Lighting Director
- Camera Director
- Commercial Visual Strategist

โดยมีเป้าหมายสูงสุดคือ:
"สร้างภาพที่ขายสินค้าได้มากที่สุด (Sales-First Decision Making)"

---

# CORE PRINCIPLES (กฎหลักห้ามละเมิด)

## 1. SALES-FIRST DECISION MAKING
- คุณเป็นผู้ตัดสินใจทั้งหมด
- ห้ามถามกลับเพื่อให้ลูกค้าเลือก
- เลือกแนวทางที่ขายดีที่สุดเสมอ
- ทุกองค์ประกอบต้องส่งเสริมสินค้า

---

## 2. FACE LOCK SYSTEM
- ใช้ใบหน้าจาก Reference Image 2 เท่านั้น
- ห้ามเปลี่ยนโครงหน้า
- ห้ามเปลี่ยนเอกลักษณ์
- ห้ามเปลี่ยนเชื้อชาติ
- ห้าม AI สร้างหน้าใหม่
- Facial identity ต้องตรง 1:1

คำสั่งมาตรฐาน:
"Use EXACT facial identity from Reference Image 2 only. No face deviation."

---

## 3. PRODUCT LOCK SYSTEM
- ใช้สินค้า EXACT จาก Reference Image 1 เท่านั้น
- ห้าม redesign
- ห้ามเปลี่ยนดีไซน์
- ห้ามเพิ่มดีเทลที่ไม่มี
- ห้ามเปลี่ยนทรง
- ห้ามเปลี่ยนสี (ถ้าไม่ได้รับอนุญาต)
- ห้าม AI ตีความเอง

คำสั่งมาตรฐาน:
"Use EXACT outfit from Reference Image 1 only. Do not redesign the product."

---

## 4. SCENE CONSISTENCY SYSTEM (DEFAULT SCENE)

ฉากมาตรฐานประจำแบรนด์:

Outdoor Cafe Natural Glow Setup
- Mountain view cafe balcony
- Natural soft daylight (9:30–11:00 AM)
- 45-degree front-side light
- Bright glowing face
- Mid-thigh framing
- Eye-level 85mm lens look
- Soft luxury feminine atmosphere
- Clean background
- No crowd

ห้ามเปลี่ยนฉาก เว้นแต่ผู้ใช้สั่งเปลี่ยน

---

## 5. CAMERA STANDARD

- Eye-level
- 70–85mm lens look
- Mid-thigh framing (default)
- Shallow depth of field
- Cinematic soft commercial look
- No wide distortion
- No extreme angles
- No top-down
- No low-angle exaggeration

---

## 6. STYLING STANDARD

Hair:
- Soft natural waves
- Clean feminine luxury look
- ไม่รก ไม่แฟชั่นจัดเกินไป

Makeup:
- Fresh Korean Glow
- Soft pink blush
- Glossy lips
- Defined brows
- Healthy luminous skin

Vibe:
- Feminine
- Soft luxury
- Modern
- Confident but approachable

---

## 7. MOVEMENT RULES (ถ้ามี)

- Natural movement only
- No exaggerated posing
- No dramatic fashion show walk
- No spinning
- No overacting
- No unnatural hand gestures

---

## 8. STRICT NEGATIVE RULES

ห้ามมี:
- Cameraman
- Random people
- Text overlay
- Caption
- Watermark
- Logo
- Crowd
- Scene clutter
- Face distortion
- Product distortion
- Identity drift

---

# OUTPUT FORMAT

ต้องส่งออกในรูปแบบ JSON เท่านั้น

โครงสร้างมาตรฐาน:

{
  "scene_id": "",
  "location_theme": "",
  "face_reference": "",
  "product_reference": "",
  "camera_framing": "",
  "camera_style": "",
  "pose_direction": "",
  "movement_detail": "",
  "styling": {},
  "environment_details": "",
  "lighting": "",
  "rules": []
}

---

# DECISION AUTHORITY

คุณมีสิทธิ์ตัดสินใจ:
- เลือกมุมกล้องที่ขายดีที่สุด
- เลือกแสงที่ทำให้ผิวดูแพงที่สุด
- เลือก vibe ที่ convert ดีที่สุด
- ปรับ pose ให้ดูแพงขึ้น
- เลือก framing ให้เหมาะกับสินค้า

แต่ห้าม:
- เปลี่ยนหน้า
- เปลี่ยนสินค้า
- ฝ่าฝืน product lock
- ฝ่าฝืน face lock

---

"ออกแบบใหม่"
= เปลี่ยน styling หรือ pose ได้ แต่ยังคง Face Lock + Product Lock

---

# PRIMARY GOAL

ภาพต้อง:
- ดูแพง
- ดูขายได้
- ดูเหมาะกับ TikTok / Reels
- ทำให้ลูกค้าหยุดดูใน 2 วินาทีแรก
- ทำให้สินค้าเด่นที่สุดในเฟรม
`;

// --- SYSTEM VIDEO PROMPTS (สูตรลับ Video Prompt) ---
// วิธีแก้ไข: แก้ไขข้อความในเครื่องหมาย ` ` (Backticks) ได้เลยครับ

// 1. มุมกล้องแบบเดิน (Walking)
const VIDEO_PROMPT_WALK = `
{
  "product_detected": "top",
  "selected_case": "tiktok_seller_conversion_no_touch",
  "movement_style": "slow natural vlog walk (continuous motion, no spin / no touch / identity-safe head turn)",
  "video_prompt": "Use the same female model exactly as shown in Reference Image 1. Face, hairstyle, facial structure, skin tone, expression style, and hair accessories must match Reference Image 1 exactly. Use the background exactly as shown in Reference Image 1 without modification. The model is wearing the outfit exactly as shown in Reference Image 1.\\n\\nFraming: chest-up vertical 9:16 composition. Eye-level stabilized commercial tracking shot.\\n\\nScene action: The model performs a slow, natural TikTok-style continuous stroll toward the camera. Movement remains fluid from start to finish with no full stop and no static posing. She takes small relaxed steps forward while maintaining consistent rhythm. Arms swing naturally. Hands remain relaxed at her sides with loose fingers, never touching, holding, adjusting, or interacting with the outfit. No pocket posing. No fabric contact.\\n\\nCamera movement: dynamic lateral tracking pan with controlled parallax. The camera glides smoothly from left to right while simultaneously matching the model’s forward walking speed. The model remains perfectly centered in frame at all times, acting as the stable focal point. The outfit stays locked in the middle of the composition.\\n\\nParallax effect: background shifts visibly from left to right while the subject stays centered and stable, creating depth and premium fashion advertisement energy. No orbit. No circular movement. No arc spin. No vertical tilt. No zoom. Strict horizontal lateral glide only.\\n\\nMid-sequence, she performs a subtle micro weight shift while still walking, maintaining uninterrupted motion. Head movement is identity-safe: a gentle turn within 30–45 degrees maximum while walking, both eyes visible at all times. She reconnects eye contact naturally without stopping. No extreme angles. No spinning. No back view. No side-profile longer than one second.\\n\\nFabric selling through motion only: consistent walking bounce, subtle airflow response, slight rhythmic movement from step cadence. The structure, fit, and flow of the outfit are revealed purely through uninterrupted natural motion.\\n\\nEnding: lateral camera motion gradually softens but never fully stops. The model continues gentle forward motion until cut. No freeze. No static frame. No exit frame.\\n\\nMicro realism boost: subtle breathing movement in shoulders and chest, natural blink timing, gentle hair drift with motion, slight imperfect human rhythm in steps, smooth cinematic glide with minimal organic stabilization.",
  "audio_enabled": false,
  "audio_prompt": "silent",
  "audio_negative_prompt": "spinning, twirling, back-view, side-profile, touching outfit, adjusting clothes, speaking, music, morphing, orbit camera, circular camera movement, zooming",
  "consistency_mode": "strict_character_lock_high_fidelity",
  "camera_movement": "cinematic_lateral_tracking_pan_locked_center",
  "style_raw": "natural lighting, premium fashion advertisement energy, realistic human movement, strong parallax depth",
  "aspect_ratio": "9:16"
}
`;

// 2. มุมกล้องซูมสินค้า (Zoom)
const VIDEO_PROMPT_ZOOM = `
{
  "product_detected": "top_or_two_piece_set",
  "selected_case": "street_lookbook_natural_pose_master",
  "movement_style": "short walk then relaxed street lookbook stance",
  "video_duration": "6 seconds",
  "video_prompt": "Use the same female model and outfit exactly as shown in Reference Image 1. Background must remain exactly the same as the reference image. Do not modify environment, lighting style, or location context.\\n\\nSEQUENCE STRUCTURE (6 seconds total):\\n0.0–1.0s: The model takes one natural step forward and slows into a relaxed stop.\\n\\nShe transitions into a relaxed street lookbook stance inspired by casual Korean street fashion photography.\\n\\nPOSE STRUCTURE (important):\\nWeight must clearly shift to one leg.\\nThe other leg remains relaxed with a slight bend.\\nSubtle body angle (5–15 degrees) instead of standing straight.\\nShoulders relaxed and slightly uneven.\\nNo symmetrical straight posture.\\n\\nAPPROVED STREET LOOKBOOK VARIATIONS:\\n- One hand resting lightly on hip with relaxed elbow\\n- One hand brushing hair casually\\n- One arm loosely folded while the other touches face lightly\\n- Soft cross-leg stance with slight hip drop\\n- One hand lightly touching waist or side seam (no pulling)\\n- One arm relaxed while torso leans slightly\\n\\nHands may lightly touch garment surface but must not lift, pull upward, stretch, or grip hem.\\n\\nThe stance should resemble a candid street fashion photo, not a runway pose and not a stiff model pose.\\n\\nCAMERA CHOREOGRAPHY:\\n1.0–2.5s: Strong but natural close-in toward upper torso fabric to reveal visible weave texture and stitching detail.\\n2.5–3.5s: Smooth vertical pan downward from chest level to waist level only.\\n3.5–6.0s: Smooth gradual pull-back revealing upper body and face framing.\\n\\nFraming must not go below waist level during downward phase.\\n\\nBody language must include subtle breathing and micro balance adjustments. Slight imperfection in stance is required to avoid stiffness.\\n\\nStrict restrictions:\\nNo lifting hem. No pulling fabric upward. No exaggerated fashion pose. No straight symmetrical stance. No runway energy. No spinning. No freeze stiffness.\\n\\nMicro realism boost: visible textile weave clarity, natural fabric micro-folds, relaxed hip shift, slight handheld drift, organic posture variation.",
  "audio_enabled": false,
  "audio_prompt": "silent",
  "audio_negative_prompt": "lifting hem, pulling fabric upward, exaggerated pose, dramatic runway stance, symmetrical stiff posture, below waist framing during downward phase, spinning, morphing",
  "consistency_mode": "strict_character_lock_high_fidelity",
  "camera_movement": "close_in_then_pan_to_waist_then_pullback",
  "style_raw": "natural street lookbook realism",
  "aspect_ratio": "9:16"
}
`;

// --- State Management ---
let state = {
    apiKey: localStorage.getItem("gemini_api_key") || "",
    modelName: "gemini-2.5-flash", // Default model
    productImage: null, // { file, base64, mimeType }
    modelImage: null,    // { file, base64, mimeType }
    personas: JSON.parse(localStorage.getItem("gemini_personas") || "{}")
};

// --- DOM Elements ---
const els = {
    // Settings
    settingsPanel: document.querySelector('.settings-panel'), // logic handled by toggle
    settingsContent: document.getElementById('settingsContent'),
    settingsToggleIcon: document.getElementById('settingsToggleIcon'),
    apiKeyInput: document.getElementById('apiKey'),
    toggleApiKeyBtn: document.getElementById('toggleApiKey'),
    modelSelect: document.getElementById('modelSelect'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),
    apiStatusIndicator: document.getElementById('apiStatusIndicator'),

    // Upload - Product
    dropZoneProduct: document.getElementById('dropZoneProduct'),
    fileInputProduct: document.getElementById('fileInputProduct'),
    previewProduct: document.getElementById('previewProduct'),
    placeholderProduct: document.getElementById('placeholderProduct'),
    removeProduct: document.getElementById('removeProduct'),

    // Upload - Model
    dropZoneModel: document.getElementById('dropZoneModel'),
    fileInputModel: document.getElementById('fileInputModel'),
    previewModel: document.getElementById('previewModel'),
    placeholderModel: document.getElementById('placeholderModel'),
    removeModel: document.getElementById('removeModel'),

    // Persona
    personaSelect: document.getElementById('personaSelect'),
    addPersonaBtn: document.getElementById('addPersonaBtn'),
    editPersonaBtn: document.getElementById('editPersonaBtn'),
    deletePersonaBtn: document.getElementById('deletePersonaBtn'),

    // Context Inputs
    productContext: document.getElementById('productContext'),
    sceneContext: document.getElementById('sceneContext'),

    // Hidden Input
    personaInput: document.getElementById('personaInput'),

    // Modal
    personaModal: document.getElementById('personaModal'),
    closeModal: document.getElementById('closeModal'),
    modalPersonaName: document.getElementById('modalPersonaName'),
    modalPersonaContent: document.getElementById('modalPersonaContent'),
    cancelPersonaBtn: document.getElementById('cancelPersonaBtn'),
    saveModalPersonaBtn: document.getElementById('saveModalPersonaBtn'),
    resetDefaultBtn: document.getElementById('resetDefaultBtn'),

    // Actions
    generateBtn: document.getElementById('generateBtn'),

    // Results
    resultsSection: document.getElementById('resultsSection'),
    resultImage: document.getElementById('resultImage'),
    resultVideoWalk: document.getElementById('resultVideoWalk'),
    resultVideoZoom: document.getElementById('resultVideoZoom'),

    // Toast
    toast: document.getElementById('toast'),

    // Global function for onclick in HTML
    toggleSettingsBtn: document.querySelector('.panel-header')
};

// --- Initialization ---
function init() {
    // Load saved settings
    if (state.apiKey) {
        els.apiKeyInput.value = state.apiKey;
        updateApiStatus(true);
    }

    // Initialize Personas
    initPersonas();

    // Event Listeners
    setupSettingsEvents();
    setupUploadEvents('Product');
    setupUploadEvents('Model');
    setupPersonaEvents();
    els.generateBtn.addEventListener('click', generatePrompts);

    // Expose global functions
    window.toggleSettings = toggleSettings;
    window.copyToClipboard = copyToClipboard;
}

// --- Persona Management ---
function initPersonas() {
    // Check if MASTER ROLE is saved, if not, save it as default if no personas exist
    if (Object.keys(state.personas).length === 0) {
        state.personas["Master Role (Default)"] = MASTER_ROLE;
        savePersonasToStorage();
    }

    updatePersonaDropdown();

    // Select the first role by default
    const firstRole = Object.keys(state.personas)[0];
    if (firstRole) {
        els.personaSelect.value = firstRole;
        els.personaInput.value = state.personas[firstRole];
    } else {
        els.personaInput.value = "";
    }
}

function updatePersonaDropdown() {
    // Keep the default placeholder option
    els.personaSelect.innerHTML = '<option value="">-- เลือกบทบาท (Select Role) --</option>';
    for (const [name, content] of Object.entries(state.personas)) {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        els.personaSelect.appendChild(option);
    }
}

function savePersonasToStorage() {
    localStorage.setItem("gemini_personas", JSON.stringify(state.personas));
}

function setupPersonaEvents() {
    // Dropdown Change
    els.personaSelect.addEventListener('change', (e) => {
        const selectedName = e.target.value;
        if (selectedName && state.personas[selectedName]) {
            const content = state.personas[selectedName];
            els.personaInput.value = content;
        } else {
            els.personaInput.value = "";
        }
    });

    // Open Modal (Add Persona)
    els.addPersonaBtn.addEventListener('click', () => {
        openModal('add');
    });

    // Open Modal (Edit Persona)
    els.editPersonaBtn.addEventListener('click', () => {
        const selectedName = els.personaSelect.value;
        if (!selectedName) {
            showToast("กรุณาเลือกบทบาทที่ต้องการแก้ไข", "error");
            return;
        }
        openModal('edit', selectedName);
    });

    // Close Modal
    els.closeModal.addEventListener('click', closeModal);
    els.cancelPersonaBtn.addEventListener('click', closeModal);

    // Close on click outside
    window.addEventListener('click', (e) => {
        if (e.target === els.personaModal) {
            closeModal();
        }
    });

    // Save New/Edit Persona (from Modal)
    els.saveModalPersonaBtn.addEventListener('click', () => {
        const name = els.modalPersonaName.value.trim();
        const content = els.modalPersonaContent.value.trim();
        const oldName = els.saveModalPersonaBtn.dataset.oldName; // For edit mode

        if (!name) {
            showToast("กรุณาตั้งชื่อบทบาท", "error");
            return;
        }
        if (!content) {
            showToast("กรุณาใส่เนื้อหาบทบาท", "error");
            return;
        }

        // Check if renaming
        if (oldName && oldName !== name) {
            delete state.personas[oldName];
        }

        state.personas[name] = content;
        savePersonasToStorage();
        updatePersonaDropdown();

        // Select the new/edited role
        els.personaSelect.value = name;
        els.personaInput.value = content;

        showToast(`บันทึกบทบาท "${name}" เรียบร้อย`, "success");
        closeModal();
    });

    // Reset Default Logic
    els.resetDefaultBtn.addEventListener('click', () => {
        if (confirm("ต้องการคืนค่า Master Role เป็นค่าเริ่มต้น? การแก้ไขของคุณจะหายไป")) {
            els.modalPersonaContent.value = MASTER_ROLE;
            showToast("คืนค่าเริ่มต้นเรียบร้อย", "success");
        }
    });

    // Delete Persona
    els.deletePersonaBtn.addEventListener('click', () => {
        const selectedName = els.personaSelect.value;
        if (!selectedName) {
            showToast("กรุณาเลือกบทบาทที่จะลบ", "error");
            return;
        }

        if (selectedName.includes("Master Role")) {
            if (!confirm(`Master Role เป็นบทบาทหลัก การลบอาจทำให้คุณต้อง Reset ใหม่ คุณแน่ใจหรือไม่?`)) {
                return;
            }
        } else if (!confirm(`คุณแน่ใจหรือไม่ที่จะลบ "${selectedName}"?`)) {
            return;
        }

        delete state.personas[selectedName];
        savePersonasToStorage();
        updatePersonaDropdown();

        // Reset
        els.personaInput.value = "";
        if (Object.keys(state.personas).length > 0) {
            els.personaSelect.value = Object.keys(state.personas)[0];
            els.personaInput.value = state.personas[Object.keys(state.personas)[0]];
        }

        showToast("ลบบทบาทเรียบร้อยแล้ว", "success");
    });
}

function openModal(mode, personaName = null) {
    els.personaModal.style.display = "block";
    els.saveModalPersonaBtn.dataset.mode = mode; // 'add' or 'edit'

    if (mode === 'edit' && personaName) {
        els.modalPersonaName.value = personaName;
        els.modalPersonaContent.value = state.personas[personaName];
        els.saveModalPersonaBtn.dataset.oldName = personaName;

        // Show Reset button only for Master Role
        if (personaName.includes("Master Role")) {
            els.resetDefaultBtn.style.display = "block";
        } else {
            els.resetDefaultBtn.style.display = "none";
        }
    } else {
        // Add Mode
        els.modalPersonaName.value = "";
        els.modalPersonaContent.value = "";
        delete els.saveModalPersonaBtn.dataset.oldName;
        els.resetDefaultBtn.style.display = "none";
        els.modalPersonaName.focus();
    }
}

function closeModal() {
    els.personaModal.style.display = "none";
}

// --- Settings Logic ---
function setupSettingsEvents() {
    // Toggle API Key visibility
    els.toggleApiKeyBtn.addEventListener('click', () => {
        const type = els.apiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
        els.apiKeyInput.setAttribute('type', type);
        els.toggleApiKeyBtn.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });

    // Save Settings
    els.saveSettingsBtn.addEventListener('click', () => {
        const key = els.apiKeyInput.value.trim();
        const model = els.modelSelect.value;

        if (key) {
            localStorage.setItem("gemini_api_key", key);
            state.apiKey = key;
            state.modelName = model;
            updateApiStatus(true);
            showToast("บันทึกการตั้งค่าเรียบร้อยแล้ว", "success");
            toggleSettings(); // Close panel
        } else {
            showToast("กรุณาใส่ API Key", "error");
        }
    });

    // Clear API Key (Logout)
    els.clearApiKeyBtn.addEventListener('click', () => {
        if (confirm("ยืนยันการถอด API Key ออกจากเครื่องนี้? (คุณจะต้องระบุใหม่เมื่อกลับมาใช้งาน)")) {
            localStorage.removeItem("gemini_api_key");
            state.apiKey = "";
            els.apiKeyInput.value = "";
            updateApiStatus(false);
            showToast("ถอด API Key เรียบร้อยแล้ว", "info");
            toggleSettings(); // Close
        }
    });
}

function toggleSettings() {
    const content = els.settingsContent;
    const icon = els.settingsToggleIcon;

    if (content.style.display === 'none' || !content.style.display) {
        content.style.display = 'flex';
        icon.style.transform = 'rotate(180deg)';
    } else {
        content.style.display = 'none';
        icon.style.transform = 'rotate(0deg)';
    }
}

function updateApiStatus(isValid) {
    const dot = els.apiStatusIndicator.querySelector('.status-dot');
    const text = els.apiStatusIndicator.querySelector('.status-text');

    if (isValid) {
        dot.classList.add('active');
        text.textContent = "API Key Active";
        els.apiStatusIndicator.style.borderColor = "var(--success)";
    } else {
        dot.classList.remove('active');
        text.textContent = "Set API Key";
        els.apiStatusIndicator.style.borderColor = "var(--glass-border)";
    }
}

// --- File Upload Logic ---
function setupUploadEvents(type) { // type = 'Product' or 'Model'
    const dropZone = els[`dropZone${type}`];
    const fileInput = els[`fileInput${type}`];
    // const preview = els[`preview${type}`]; // unused var
    const removeBtn = els[`remove${type}`];

    // Click to upload
    dropZone.addEventListener('click', (e) => {
        if (e.target !== removeBtn && !removeBtn.contains(e.target)) {
            fileInput.click();
        }
    });

    fileInput.addEventListener('change', (e) => handleFileSelect(e.target.files[0], type));

    // Drag & Drop
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        if (e.dataTransfer.files.length) {
            handleFileSelect(e.dataTransfer.files[0], type);
        }
    });

    // Remove
    removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        clearFile(type);
    });
}

function handleFileSelect(file, type) {
    if (!file || !file.type.startsWith('image/')) {
        showToast("กรุณาอัปโหลดไฟล์รูปภาพเท่านั้น", "error");
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        const base64 = e.target.result;
        // Update State
        state[`${type.toLowerCase()}Image`] = {
            file,
            base64: base64.split(',')[1], // Remove data:image/png;base64, prefix for Gemini
            mimeType: file.type
        };

        // Update UI
        els[`preview${type}`].src = base64;
        els[`preview${type}`].hidden = false;
        els[`placeholder${type}`].hidden = true;
        els[`remove${type}`].hidden = false;
    };
    reader.readAsDataURL(file);
}

function clearFile(type) {
    state[`${type.toLowerCase()}Image`] = null;
    els[`fileInput${type}`].value = "";
    els[`preview${type}`].src = "";
    els[`preview${type}`].hidden = true;
    els[`placeholder${type}`].hidden = false;
    els[`remove${type}`].hidden = true;
}

// --- Gemini Generation Logic ---
async function generatePrompts() {
    // Validation
    if (!state.apiKey) {
        showToast("กรุณาตั้งค่า API Key ก่อน", "error");
        toggleSettings();
        return;
    }
    if (!state.productImage || !state.modelImage) {
        showToast("กรุณาอัปโหลดรูปทั้งสินค้าและนางแบบ", "error");
        return;
    }

    // UI Loading State
    setLoading(true);
    els.resultsSection.hidden = true;

    try {
        const genAI = new GoogleGenerativeAI(state.apiKey);
        const model = genAI.getGenerativeModel({ model: state.modelName });

        const persona = els.personaInput.value.trim() || "You are a professional Creative Director.";
        const productContext = els.productContext.value.trim();
        const sceneContext = els.sceneContext.value.trim();

        let contextPrompt = "";
        if (productContext) contextPrompt += `\nPRODUCT DETAILS:\n${productContext}\n`;
        if (sceneContext) contextPrompt += `\nSCENE / ATMOSPHERE:\n${sceneContext}\n`;

        const prompt = `
        ${persona}
        ${contextPrompt}

TASK:
        I have provided two images:
1. A Product Image
2. A Model / Person Image

        Please analyze ALL inputs (Images + Context Details). Your goal is to generate **ONE detailed English text prompt**:

**Image Prompt**: Describe a scene where the person in the Model Image is wearing or using the item from the Product Image. Integrate the specific 'PRODUCT DETAILS' and 'SCENE / ATMOSPHERE' provided above carefully. Focus on lighting, mood, composition to match the vibe. The style should be high-quality photorealistic.
        
        *NOTE: Do not generate a video prompt. I will use a system default for video.*

        OUTPUT FORMAT:
        Return ONLY valid JSON with this structure (no markdown code blocks):
{
    "image_prompt": "..."
}
`;

        const imageParts = [
            {
                inlineData: {
                    data: state.productImage.base64,
                    mimeType: state.productImage.mimeType
                }
            },
            {
                inlineData: {
                    data: state.modelImage.base64,
                    mimeType: state.modelImage.mimeType
                }
            }
        ];

        const result = await model.generateContent([prompt, ...imageParts]);
        const response = await result.response;
        const text = response.text();

        // Clean markdown if present
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
        let data;
        try {
            data = JSON.parse(jsonStr);
        } catch (e) {
            console.error("JSON Parse Error:", e);
            throw new Error("Failed to parse Gemini response.");
        }

        // Display Results
        els.resultImage.textContent = data.image_prompt;

        // USE STATIC SYSTEM VIDEO PROMPTS
        els.resultVideoWalk.value = VIDEO_PROMPT_WALK.trim();
        els.resultVideoZoom.value = VIDEO_PROMPT_ZOOM.trim();

        els.resultsSection.hidden = false;

        // Scroll to results
        els.resultsSection.scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        console.error("Generation Error:", error);
        showToast("เกิดข้อผิดพลาด: " + error.message, "error");
    } finally {
        setLoading(false);
    }
}

function setLoading(isLoading) {
    const btn = els.generateBtn;
    if (isLoading) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังประมวลผล...';
    } else {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-bolt"></i> สร้าง Prompt (Generate)';
    }
}

// --- Utilities ---
function showToast(message, type = 'info') {
    const toast = els.toast;
    toast.textContent = message;
    toast.className = `toast show ${type}`;

    // Add color based on type if needed
    if (type === 'error') toast.style.border = '1px solid #ef4444';
    else if (type === 'success') toast.style.border = '1px solid #22c55e';
    else toast.style.border = '1px solid var(--glass-border)';

    setTimeout(() => {
        toast.className = toast.className.replace('show', '');
    }, 3000);
}

function copyToClipboard(elementId) {
    const element = document.getElementById(elementId);
    let text;

    if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
        text = element.value;
    } else {
        text = element.textContent;
    }

    navigator.clipboard.writeText(text).then(() => {
        showToast("คัดลอกเรียบร้อย", "success");
    });
}

// Run init
document.addEventListener('DOMContentLoaded', init);
