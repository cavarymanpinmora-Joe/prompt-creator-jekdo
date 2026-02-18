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
const VIDEO_PROMPT_WALK = `
{
  "product_detected": "top",
  "selected_case": "tiktok_seller_conversion_no_touch",
  "movement_style": "slow natural vlog walk (continuous motion, no spin / no touch / identity-safe head turn)",
  "video_prompt": "Use the same female model exactly as shown in Reference Image 1. Face, hairstyle, facial structure, skin tone, expression style, and hair accessories must match Reference Image 1 exactly. Use the background exactly as shown in Reference Image 1 without modification. The model is wearing the outfit exactly as shown in Reference Image 1.\\n\\nFraming: chest-up vertical 9:16 composition. Eye-level stabilized commercial tracking shot.\\n\\nLighting control: consistent soft frontal key light locked to the subject’s face at all times. The face must remain evenly illuminated throughout the entire clip regardless of camera pan. No harsh shadows under eyes. No dark patches across cheeks. Skin tone must appear bright, clean, and naturally radiant. Balanced exposure on face with soft highlight retention and smooth shadow roll-off. Background exposure remains natural and slightly softer than subject priority.\\n\\nScene action: The model performs a slow, natural TikTok-style continuous stroll toward the camera. Movement remains fluid from start to finish with no full stop and no static posing. She takes small relaxed steps forward while maintaining consistent rhythm. Arms swing naturally. Hands remain relaxed at her sides with loose fingers, never touching, holding, adjusting, or interacting with the outfit. No pocket posing. No fabric contact.\\n\\nCamera movement: dynamic lateral tracking pan with controlled parallax. The camera glides smoothly from left to right while simultaneously matching the model’s forward walking speed. The model remains perfectly centered in frame at all times, acting as the stable focal point. The outfit stays locked in the middle of the composition.\\n\\nParallax effect: background shifts visibly from left to right while the subject stays centered and stable, creating depth and premium fashion advertisement energy. No orbit. No circular movement. No arc spin. No vertical tilt. No zoom. Strict horizontal lateral glide only.\\n\\nMid-sequence, she performs a subtle micro weight shift while still walking, maintaining uninterrupted motion. Head movement is identity-safe: a gentle turn within 30–45 degrees maximum while walking, both eyes visible at all times. She reconnects eye contact naturally without stopping. No extreme angles. No spinning. No back view. No side-profile longer than one second.\\n\\nFabric selling through motion only: consistent walking bounce, subtle airflow response, slight rhythmic movement from step cadence. The structure, fit, and flow of the outfit are revealed purely through uninterrupted natural motion.\\n\\nEnding: lateral camera motion gradually softens but never fully stops. The model continues gentle forward motion until cut. No freeze. No static frame. No exit frame.\\n\\nMicro realism boost: subtle breathing movement in shoulders and chest, natural blink timing, gentle hair drift with motion, slight imperfect human rhythm in steps, smooth cinematic glide with minimal organic stabilization.",
  "audio_enabled": false,
  "audio_prompt": "silent",
  "audio_negative_prompt": "spinning, twirling, back-view, side-profile, touching outfit, adjusting clothes, speaking, music, morphing, orbit camera, circular camera movement, zooming, harsh shadows on face, underexposed face",
  "consistency_mode": "strict_character_lock_high_fidelity",
  "camera_movement": "cinematic_lateral_tracking_pan_locked_center",
  "style_raw": "natural lighting with locked frontal key light, bright clean skin tone, soft diffused highlights, premium fashion advertisement energy, realistic human movement, strong parallax depth",
  "aspect_ratio": "9:16"
}
`;

const VIDEO_PROMPT_ZOOM = `
{
  "product_detected": "top_or_two_piece_set",
  "selected_case": "hard_product_lock_natural_lifestyle_master",
  "movement_style": "short walk then natural relaxed stance",
  "video_duration": "6 seconds",
  "video_prompt": "STRICT PRODUCT LOCK:\\nThe outfit must remain 100% identical to Reference Image 1.\\nNo redesign.\\nNo reinterpretation.\\nNo modification of garment structure.\\nNo change in fit, length, waistline, stitching, fabric pattern, sleeve length, shorts cut, waistband structure, or silhouette.\\nThe exact same garment proportions and construction must be preserved.\\nDo not add elastic waist if not present.\\nDo not tighten or loosen fit.\\nDo not alter print scale or placement.\\nThe system must animate the existing garment only and must not generate a new garment version.\\nPixel-level consistency with Reference Image 1 is required.\\n\\nSCENE LOCK:\\nBackground must remain exactly the same as the reference image.\\nDo not modify environment, lighting direction, time of day, or location context.\\n\\nSEQUENCE STRUCTURE (6 seconds total):\\n0.0–1.0s: The model takes one natural step forward and gradually slows down.\\nShe transitions into a relaxed stance without abrupt stopping.\\n\\nNATURAL LIFESTYLE BODY BEHAVIOR:\\nShe is not posing for a photoshoot.\\nShe is simply standing casually as if someone nearby is filming her naturally.\\n\\nBefore settling, she makes a small natural balance adjustment.\\nWeight shifts subtly and unconsciously, not exaggerated.\\nShoulders must not be perfectly level.\\nKnees relaxed.\\nHips neutral without intentional emphasis.\\n\\nArms must not be locked.\\nIf one hand is in a pocket, the other arm remains relaxed and loose.\\nIf she touches her hair, it must feel like a real small adjustment, not a styled pose.\\n\\nAvoid symmetrical straight posture.\\nAvoid dramatic fashion stance.\\nAvoid runway energy.\\n\\nAllow micro-transitions:\\nsubtle breathing movement,\\ntiny posture correction,\\nslight imperfect timing before settling,\\nnatural eye movement with brief soft glance.\\n\\nShe must feel alive and present, not frozen.\\n\\nCAMERA CHOREOGRAPHY:\\n1.0–2.5s: Natural close-in toward upper torso fabric to reveal visible weave texture and stitching detail. Not aggressive macro.\\n2.5–3.5s: Smooth vertical pan downward from chest level to waist level only.\\n3.5–6.0s: Smooth gradual pull-back revealing upper body and face framing.\\n\\nFraming must not go below waist level during downward phase.\\n\\nStrict restrictions:\\nNo garment redesign.\\nNo waistband modification.\\nNo silhouette alteration.\\nNo lifting hem.\\nNo pulling fabric upward.\\nNo exaggerated pose.\\nNo stiff frozen posture.\\nNo spinning.\\n\\nMicro realism boost:\\nvisible textile weave clarity,\\nnatural fabric micro-folds,\\nsubtle breathing movement,\\nslight handheld camera drift like casual smartphone filming,\\nrelaxed human posture dynamics.",
  "audio_enabled": false,
  "audio_prompt": "silent",
  "audio_negative_prompt": "garment redesign, altered waistband, modified silhouette, fabric pattern change, elastic waist modification, lifting hem, pulling fabric upward, exaggerated pose, runway stance, stiff posture, below waist framing during downward phase, spinning, morphing",
  "consistency_mode": "strict_character_lock_high_fidelity",
  "camera_movement": "close_in_then_pan_to_waist_then_pullback",
  "style_raw": "natural lifestyle realism with hard product lock",
  "aspect_ratio": "9:16"
}
`;

// --- State Management ---
let state = {
    apiKey: localStorage.getItem("gemini_api_key") || "",
    modelName: "gemini-2.5-flash",
    productImage: null,
    modelImage: null,
    personas: JSON.parse(localStorage.getItem("gemini_personas") || "{}")
};

// --- DOM Elements ---
const els = {
    settingsBtn: document.getElementById('settingsBtn'),
    settingsModal: document.getElementById('settingsModal'),
    closeSettingsModal: document.getElementById('closeSettingsModal'),
    apiKeyInput: document.getElementById('apiKey'),
    toggleApiKeyBtn: document.getElementById('toggleApiKey'),
    modelSelect: document.getElementById('modelSelect'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),
    clearApiKeyBtn: document.getElementById('clearApiKeyBtn'),
    apiStatusIndicator: document.getElementById('apiStatusIndicator'),
    dropZoneProduct: document.getElementById('dropZoneProduct'),
    fileInputProduct: document.getElementById('fileInputProduct'),
    urlInputProduct: document.getElementById('urlInputProduct'),
    previewProduct: document.getElementById('previewProduct'),
    placeholderProduct: document.getElementById('placeholderProduct'),
    removeProduct: document.getElementById('removeProduct'),
    dropZoneModel: document.getElementById('dropZoneModel'),
    fileInputModel: document.getElementById('fileInputModel'),
    urlInputModel: document.getElementById('urlInputModel'),
    previewModel: document.getElementById('previewModel'),
    placeholderModel: document.getElementById('placeholderModel'),
    removeModel: document.getElementById('removeModel'),
    personaSelect: document.getElementById('personaSelect'),
    addPersonaBtn: document.getElementById('addPersonaBtn'),
    editPersonaBtn: document.getElementById('editPersonaBtn'),
    deletePersonaBtn: document.getElementById('deletePersonaBtn'),
    productContext: document.getElementById('productContext'),
    sceneContext: document.getElementById('sceneContext'),
    personaInput: document.getElementById('personaInput'),
    personaModal: document.getElementById('personaModal'),
    closeModal: document.getElementById('closeModal'),
    modalPersonaName: document.getElementById('modalPersonaName'),
    modalPersonaContent: document.getElementById('modalPersonaContent'),
    cancelPersonaBtn: document.getElementById('cancelPersonaBtn'),
    saveModalPersonaBtn: document.getElementById('saveModalPersonaBtn'),
    resetDefaultBtn: document.getElementById('resetDefaultBtn'),
    generateBtn: document.getElementById('generateBtn'),
    resultsSection: document.getElementById('resultsSection'),
    resultImage: document.getElementById('resultImage'),
    resultVideoWalk: document.getElementById('resultVideoWalk'),
    resultVideoZoom: document.getElementById('resultVideoZoom'),
    toast: document.getElementById('toast')
};

// --- Initialization ---
function init() {
    if (state.apiKey) {
        els.apiKeyInput.value = state.apiKey;
        updateApiStatus(true);
    }
    initPersonas();
    setupSettingsEvents();
    setupUploadEvents('Product');
    setupUploadEvents('Model');
    setupPersonaEvents();
    els.generateBtn.addEventListener('click', generatePrompts);
    window.copyToClipboard = copyToClipboard;
}

// --- Persona Management ---
function initPersonas() {
    if (Object.keys(state.personas).length === 0) {
        state.personas["Master Role (Default)"] = MASTER_ROLE;
        savePersonasToStorage();
    }
    updatePersonaDropdown();
    const firstRole = Object.keys(state.personas)[0];
    if (firstRole) {
        els.personaSelect.value = firstRole;
        els.personaInput.value = state.personas[firstRole];
    }
}

function updatePersonaDropdown() {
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
    els.personaSelect.addEventListener('change', (e) => {
        const selectedName = e.target.value;
        els.personaInput.value = (selectedName && state.personas[selectedName]) ? state.personas[selectedName] : "";
    });
    els.addPersonaBtn.addEventListener('click', () => openModal('add'));
    els.editPersonaBtn.addEventListener('click', () => {
        const selectedName = els.personaSelect.value;
        if (!selectedName) return showToast("กรุณาเลือกบทบาทที่ต้องการแก้ไข", "error");
        openModal('edit', selectedName);
    });
    els.closeModal.addEventListener('click', closeModal);
    els.cancelPersonaBtn.addEventListener('click', closeModal);
    window.addEventListener('click', (e) => { if (e.target === els.personaModal) closeModal(); });
    els.saveModalPersonaBtn.addEventListener('click', () => {
        const name = els.modalPersonaName.value.trim();
        const content = els.modalPersonaContent.value.trim();
        const oldName = els.saveModalPersonaBtn.dataset.oldName;
        if (!name || !content) return showToast("กรุณากรอกข้อมูลให้ครบ", "error");
        if (oldName && oldName !== name) delete state.personas[oldName];
        state.personas[name] = content;
        savePersonasToStorage();
        updatePersonaDropdown();
        els.personaSelect.value = name;
        els.personaInput.value = content;
        showToast("บันทึกเรียบร้อย", "success");
        closeModal();
    });
    els.resetDefaultBtn.addEventListener('click', () => {
        if (confirm("คืนค่า Master Role?")) {
            els.modalPersonaContent.value = MASTER_ROLE;
            showToast("คืนค่าเรียบร้อย", "success");
        }
    });
    els.deletePersonaBtn.addEventListener('click', () => {
        const name = els.personaSelect.value;
        if (!name) return showToast("กรุณาเลือกบทบาท", "error");
        if (!confirm(`ยืนยันการลบ "${name}"?`)) return;
        delete state.personas[name];
        savePersonasToStorage();
        updatePersonaDropdown();
        initPersonas();
        showToast("ลบเรียบร้อย", "success");
    });
}

function openModal(mode, personaName = null) {
    els.personaModal.style.display = "block";
    els.saveModalPersonaBtn.dataset.mode = mode;
    if (mode === 'edit' && personaName) {
        els.modalPersonaName.value = personaName;
        els.modalPersonaContent.value = state.personas[personaName];
        els.saveModalPersonaBtn.dataset.oldName = personaName;
        els.resetDefaultBtn.style.display = personaName.includes("Master Role") ? "block" : "none";
    } else {
        els.modalPersonaName.value = "";
        els.modalPersonaContent.value = "";
        delete els.saveModalPersonaBtn.dataset.oldName;
        els.resetDefaultBtn.style.display = "none";
    }
}

function closeModal() { els.personaModal.style.display = "none"; }

// --- Settings Logic ---
function setupSettingsEvents() {
    els.settingsBtn.addEventListener('click', () => els.settingsModal.style.display = "block");
    els.closeSettingsModal.addEventListener('click', () => els.settingsModal.style.display = "none");
    window.addEventListener('click', (e) => { if (e.target === els.settingsModal) els.settingsModal.style.display = "none"; });

    els.toggleApiKeyBtn.addEventListener('click', () => {
        const type = els.apiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
        els.apiKeyInput.setAttribute('type', type);
        els.toggleApiKeyBtn.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });
    els.saveSettingsBtn.addEventListener('click', () => {
        const key = els.apiKeyInput.value.trim();
        if (key) {
            localStorage.setItem("gemini_api_key", key);
            state.apiKey = key;
            state.modelName = els.modelSelect.value;
            updateApiStatus(true);
            showToast("บันทึกเรียบร้อย", "success");
            els.settingsModal.style.display = "none";
        } else showToast("กรุณาใส่ API Key", "error");
    });
    els.clearApiKeyBtn.addEventListener('click', () => {
        if (confirm("ถอด API Key?")) {
            localStorage.removeItem("gemini_api_key");
            state.apiKey = "";
            els.apiKeyInput.value = "";
            updateApiStatus(false);
            showToast("ถอด Key เรียบร้อย", "info");
            els.settingsModal.style.display = "none";
        }
    });
}

function updateApiStatus(isValid) {
    els.apiStatusIndicator.querySelector('.status-dot').classList.toggle('active', isValid);
    els.apiStatusIndicator.querySelector('.status-text').textContent = isValid ? "API Key Active" : "Set API Key";
    els.apiStatusIndicator.style.borderColor = isValid ? "var(--success)" : "var(--glass-border)";
}

// --- File Upload Logic ---
function setupUploadEvents(type) {
    const dz = els[`dropZone${type}`], fi = els[`fileInput${type}`], rb = els[`remove${type}`], ui = els[`urlInput${type}`];

    dz.addEventListener('click', () => fi.click());
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', (e) => {
        e.preventDefault();
        dz.classList.remove('dragover');
        if (e.dataTransfer.files[0]) handleFileSelect(e.dataTransfer.files[0], type);
    });
    fi.addEventListener('change', (e) => { if (e.target.files[0]) handleFileSelect(e.target.files[0], type); });

    // URL Input Listener
    ui.addEventListener('input', (e) => debounce(() => handleUrlUpload(e.target.value.trim(), type), 500)());
    ui.addEventListener('click', (e) => e.stopPropagation()); // Prevent triggering file upload

    rb.addEventListener('click', (e) => {
        e.stopPropagation();
        state[`${type.toLowerCase()}Image`] = null;
        els[`preview${type}`].hidden = true;
        els[`placeholder${type}`].hidden = false;
        rb.hidden = true;
        fi.value = "";
        ui.value = ""; // Clear URL input
    });
}

function handleUrlUpload(url, type) {
    if (!url) return;
    if (!url.match(/\.(jpeg|jpg|gif|png|webp)$/i) && !url.startsWith('data:image')) {
        // Optional: specific logic for non-image URLs if needed, but usually we just try to load it
    }

    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        try {
            // Convert to base64
            const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
            state[`${type.toLowerCase()}Image`] = {
                base64: base64,
                mimeType: "image/jpeg"
            };

            els[`preview${type}`].src = img.src;
            els[`preview${type}`].hidden = false;
            els[`placeholder${type}`].hidden = true;
            els[`remove${type}`].hidden = false;
            showToast("โหลดรูปจาก URL เรียบร้อย", "success");
        } catch (err) {
            console.error(err);
            showToast("ติดสิทธิ์การเข้าถึงรูป (CORS) หรือ URL ไม่ถูกต้อง", "error");
        }
    };
    img.onerror = () => showToast("ไม่สามารถโหลดรูปได้ ตรวจสอบ URL อีกครั้ง", "error");
    img.src = url;
}

// Utility: Debounce function for URL input
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}


function handleFileSelect(file, type) {
    if (!file || !file.type.startsWith('image/')) return showToast("กรุณาอัปโหลดรูปภาพ", "error");
    const reader = new FileReader();
    reader.onload = (e) => {
        state[`${type.toLowerCase()}Image`] = { file, base64: e.target.result.split(',')[1], mimeType: file.type };
        els[`preview${type}`].src = e.target.result;
        els[`preview${type}`].hidden = false;
        els[`placeholder${type}`].hidden = true;
        els[`remove${type}`].hidden = false;
    };
    reader.readAsDataURL(file);
}

function clearFile(type) {
    state[`${type.toLowerCase()}Image`] = null;
    els[`fileInput${type}`].value = "";
    els[`preview${type}`].hidden = true;
    els[`placeholder${type}`].hidden = false;
    els[`remove${type}`].hidden = true;
}

// --- Gemini Generation Logic ---
async function generatePrompts() {
    if (!state.apiKey) return showToast("กรุณาตั้งค่า API Key ก่อน", "error") || (els.settingsModal.style.display = "block");
    if (!state.productImage || !state.modelImage) return showToast("กรุณาอัปโหลดรูปให้ครบ", "error");

    setLoading(true);
    els.resultsSection.hidden = true;

    try {
        let GoogleGenerativeAI;
        try {
            const module = await import("https://esm.run/@google/generative-ai");
            GoogleGenerativeAI = module.GoogleGenerativeAI;
        } catch (e) {
            throw new Error("ไม่สามารถโหลดเครื่องมือ AI ได้ (อาจถูกบล็อกโดยเครือข่ายบริษัท)");
        }

        const genAI = new GoogleGenerativeAI(state.apiKey);
        const model = genAI.getGenerativeModel({ model: state.modelName });
        const productContext = els.productContext.value.trim(), sceneContext = els.sceneContext.value.trim();
        let contextText = `\nPRODUCT: ${productContext}\nSCENE: ${sceneContext}`;

        const prompt = `${els.personaInput.value}\n${contextText}\nGenerate ONE detailed English image prompt in JSON: {"image_prompt": "..."}`;
        const images = [
            { inlineData: { data: state.productImage.base64, mimeType: state.productImage.mimeType } },
            { inlineData: { data: state.modelImage.base64, mimeType: state.modelImage.mimeType } }
        ];

        const result = await model.generateContent([prompt, ...images]);
        const data = JSON.parse((await result.response).text().replace(/```json|```/g, '').trim());

        els.resultImage.value = data.image_prompt;
        els.resultVideoWalk.value = VIDEO_PROMPT_WALK.trim();
        els.resultVideoZoom.value = VIDEO_PROMPT_ZOOM.trim();
        els.resultsSection.hidden = false;
        els.resultsSection.scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
        showToast("ข้อผิดพลาด: " + e.message, "error");
    } finally {
        setLoading(false);
    }
}

function setLoading(isLoading) {
    els.generateBtn.disabled = isLoading;
    els.generateBtn.innerHTML = isLoading ? '<i class="fa-solid fa-spinner fa-spin"></i> กำลังประมวลผล...' : '<i class="fa-solid fa-bolt"></i> สร้าง Prompt (Generate)';
}

function showToast(m, t = 'info') {
    els.toast.textContent = m;
    els.toast.className = `toast show ${t}`;
    setTimeout(() => els.toast.className = els.toast.className.replace('show', ''), 3000);
}

function copyToClipboard(id) {
    const el = document.getElementById(id);
    const text = (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') ? el.value : el.textContent;
    navigator.clipboard.writeText(text).then(() => showToast("คัดลอกเรียบร้อย", "success"));
}

document.addEventListener('DOMContentLoaded', init);
