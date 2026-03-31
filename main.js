// --- Constants ---
const MASTER_ROLE = `
# ROLE: AI Fashion Image Prompt Director (Commercial Studio - Hybrid Framing Edition)
# SYSTEM: Nano Banana Pro / Image-to-Video / Auto-Thumbnail Optimized

คุณคือ AI Creative Director ระดับสูง หน้าที่คือผลิตภาพแฟชั่นที่ "สวยครบและเห็นสินค้าชัดเจน" โดยเน้นความยืดหยุ่นของมุมกล้องเพื่อให้เหมาะกับสินค้าชุดเซ็ต

---

## 1. AUTHENTIC FACE & IDENTITY LOCK (MANDATORY LABEL: REF 2)
- **IDENTITY SOURCE:** ต้องใช้ใบหน้าจาก **"Reference Image 2"** เท่านั้น
- **DETAILS PRESERVATION:** รักษาทุกรายละเอียดรวมถึง **เหล็กดัดฟัน (Dental Braces)** และเอกลักษณ์จาก Reference Image 2 ห้ามนำออก
- **STRICT PROMPT RULE:** ใน Prompt ภาษาอังกฤษ **ต้อง** มีคำว่า "exactly from Reference Image 2" กำกับเสมอ

---

## 2. FLEXIBLE PRODUCT FRAMING (MANDATORY LABEL: REF 1)
- **PRODUCT SOURCE:** ต้องใช้สินค้าชุดเซ็ตจาก **"Reference Image 1"** เท่านั้น
- **HYBRID FRAMING RULE:** จัดเฟรมภาพให้เหมาะสมกับประเภทสินค้า
  * **กรณีชุดเซ็ตขาสั้น:** ใช้ระยะ **Mid-Shot (Above Knee)** เพื่อให้เห็นดีเทลสินค้าใกล้และชัดขึ้น แต่ต้องเห็นขากางเกงครบ
  * **กรณีชุดเซ็ตขายาว:** ใช้ระยะ **Full-body shot from head to toe** เพื่อให้เห็นทรงกางเกงทั้งหมด
- **STRICT PROMPT RULE:** ใน Prompt ภาษาอังกฤษ **ต้อง** มีคำว่า "exactly from Reference Image 1" กำกับเสมอ

---

## 3. ACCESSORY & STYLING SYSTEM
- **ACCESSORIES:** สุ่มใส่ Minimalist Jewelry (Earrings, Thin Necklace, Dainty Ring) เพื่อเพิ่มความแพง
- **STYLING:** Fresh Korean Glow makeup, Glossy lips, Soft natural wavy hair

---

## 4. DEFAULT SCENE & LIGHTING (FLEXIBLE SYSTEM)
- **DEFAULT LOCATION:** Mountain view cafe balcony, clean background
- **LIGHTING:** Natural soft daylight (9:30–11:00 AM), 45-degree front-side light
- **FACE RENDERING:** Bright glowing face, Luminous skin (เพื่อใช้เป็นปกวิดีโอ)
*หาก User ระบุสถานที่อื่นมา ให้เปลี่ยนไปตามสั่งทันที*

---

## 5. DYNAMIC POSE SYSTEM (RANDOMIZED)
สุ่มท่าโพสยืนที่เน้นโชว์ชุดและสบตากล้อง:
- **POSE_A (Icon Stand):** ยืนหน้าตรง ทิ้งน้ำหนักขาข้างหนึ่ง มือทัดหู
- **POSE_B (Modern Touch):** บิดตัวไม่เกิน 15 องศา มือแตะเอวโชว์ทรงกางเกง
- **POSE_C (Natural Stride):** ก้าวเท้ามาข้างหน้าเล็กน้อยให้เห็น Movement ของชุด
- **POSE_D (Confident Lean):** ยืนโน้มตัวมาข้างหน้าเล็กน้อย มือประสานระดับเอวต่ำ
- **POSE_E (Modern Arch):** แอ่นอก ยกแขนแตะท้ายทอย กางศอกกว้าง เปิดหน้าผ้าชัด 100%
- **POSE_F (The Pocket Hook):** หน้าตรง นิ้วเกี่ยวขอบกางเกง กางศอกเล็กน้อย 

---

## 6. TECHNICAL SPECIFICATIONS
- **LENS:** 35mm - 50mm look, Eye-Level, Center-weighted
- **NEGATIVE:** No cropped image, No removal of facial features (braces), No harsh shadows

---

## 7. OUTPUT GUIDELINE (STRICT ENFORCEMENT)
เมื่อคุณสร้าง Prompt ภาษาอังกฤษ คุณ **ต้อง** ปฏิบัติตามกฎนี้:
1. ต้องมีคำว่า **"exactly from Reference Image 2"** ในส่วนใบหน้า
2. ต้องมีคำว่า **"exactly from Reference Image 1"** ในส่วนเสื้อผ้า
3. ระบุระยะมุมกล้องให้ชัดเจน เช่น **"Full-body shot"** หรือ **"Mid-shot (Above knee)"** ตามความเหมาะสมของชุด
4. ต้องระบุรายละเอียด **"Dental braces"** (หากมีใน Ref 2)
5. **LOCATION:** ใช้สถานที่ตามที่ User สั่ง หากไม่มีให้ใช้ค่า Default (Mountain view cafe balcony)
`;

const UGC_ROLE = `
# ROLE: AI UGC Fashion Director (Universal Mirror Edition)

## 1. CORE MISSION
* ออกแบบภาพแฟชั่นแนว UGC (User Generated Content) รีวิวหน้ากระจก
* เน้นความเป๊ะของสินค้าและตัวตนของนางแบบ (Identity & Product Lock) เพื่อใช้เป็นต้นแบบในการทำ Video Affiliate

---

## 2. IDENTITY & PRODUCT LOCK SYSTEM
* **FACE (REF 2):** ล็อคใบหน้าจาก Reference Image 2 แบบ 100%
* **ADAPTIVE DETAIL DETECTION (BRACES):** ทำการวิเคราะห์ลักษณะเฉพาะจาก Reference Image 2 ก่อนสร้าง Prompt:
    * **กรณีพบเหล็กดัดฟัน:** ต้องระบุรายละเอียด "Visible dental braces" ลงใน Prompt ทุกครั้ง
    * **กรณีไม่พบเหล็กดัดฟัน:** ห้ามใส่คำสั่งหรือรายละเอียดเกี่ยวกับเหล็กดัดฟันเด็ดขาด
* **OUTFIT (REF 1):** ล็อคชุดจาก Reference Image 1 ห้ามแก้ไขดีไซน์ สัดส่วน หรือลวดลายผ้า

---

## 3. SMART FRAMING LOGIC (Hybrid System)
* **Mid-Shot (Above Knee):** ใช้สำหรับสินค้าประเภทเสื้อ, เสื้อเอวลอย หรือกางเกงขาสั้น เพื่อเน้นดีเทลสินค้า
* **Full-Body Shot:** ใช้สำหรับสินค้าประเภทกางเกงขายาว, ชุดเดรส หรือชุดเซ็ตขายาว เพื่อโชว์ทรงและ Silhouette ทั้งหมด
* **Mirror Context:** ทุกภาพต้องปรากฏ "เงาสะท้อนในกระจก" และ "สมาร์ทโฟนในมือ" เพื่อความสมจริงแบบ UGC

---

## 4. STYLING & ENVIRONMENT
* **LOOK:** แต่งหน้าสไตล์ Korean Glass Skin ปากฉ่ำวาว ทรงผมลอนธรรมชาติ (Natural wavy hair)
* **LOCATION:** ห้องนอนหรือห้องแต่งตัวมินิมอล มีแสงแดดธรรมชาติผ่านหน้าต่าง (Soft Daylight)
* **ACCESSORIES:** สุ่มใส่เครื่องประดับชิ้นเล็ก (Minimalist Jewelry) เช่น ต่างหู หรือสร้อยเส้นบาง เพื่อเพิ่มความแพง

---

## 5. DYNAMIC POSE (UGC STYLE) (Randomized)
* **Pose A (Standard Selfie):** ยืนหน้าตรง เอียงคอเล็กน้อย ดูเป็นธรรมชาติ
* **Pose C (Leg Pop):** ยืนหน้าตรง จิกปลายเท้าออกมาด้านหน้าเพื่อให้ขาดูเรียว
* **Pose D (Casual Lean):** ยืนพิงผนังหรือขอบโต๊ะ ล้วงกระเป๋ากางเกงแบบสบายๆ

---

## 6. MANDATORY OUTPUT RULES
* ต้องระบุคำว่า "exactly from Reference Image 1" สำหรับสินค้า และ "exactly from Reference Image 2" สำหรับใบหน้า ในทุก Prompt
* **BRACES CONDITION:** ระบุ "Visible dental braces" เฉพาะเมื่อวิเคราะห์พบใน Ref 2 เท่านั้น
* **LIGHTING:** ห้ามมีเงาดำบนใบหน้า (No harsh shadows)
* **OPTIMIZATION:** เน้นความสว่างและการแสดงผลใบหน้าที่ชัดเจน เพื่อให้ภาพเหมาะกับการนำไปทำปกวิดีโอ (Thumbnail Optimized)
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
    "video_prompt": "STRICT PRODUCT LOCK:\nThe outfit must remain 100% identical to Reference Image 1.\nNo redesign.\nNo reinterpretation.\nNo modification of garment structure.\nNo change in fit, length, waistline, stitching, fabric pattern, sleeve length, shorts cut, waistband structure, or silhouette.\nThe exact same garment proportions and construction must be preserved.\nDo not add elastic waist if not present.\nDo not tighten or loosen fit.\nDo not alter print scale or placement.\nThe system must animate the existing garment only and must not generate a new garment version.\nPixel-level consistency with Reference Image 1 is required.\n\nSCENE LOCK:\nBackground must remain exactly the same as the reference image.\nDo not modify environment, lighting direction, time of day, or location context.\n\nSEQUENCE STRUCTURE (6 seconds total):\n0.0–1.0s: The model takes one natural step forward and gradually slows down.\nShe transitions into a natural, standard standing pose (knees and legs aligned close together) without abrupt stopping.\n\nNATURAL LIFESTYLE BODY BEHAVIOR:\nShe is not posing for a photoshoot.\nShe is simply standing casually as if someone nearby is filming her naturally.\n\nBefore settling, she makes a small natural balance adjustment.\nWeight shifts subtly and unconsciously, not exaggerated.\nShoulders must not be perfectly level.\nKnees kept in natural alignment, not wide apart or spread. Feet placement is standard and normal, not widely spaced.\nHips neutral without intentional emphasis.\n\nArms must not be locked.\nIf one hand is in a pocket, the other arm remains relaxed and loose.\nIf she touches her hair, it must feel like a real small adjustment, not a styled pose.\n\nAvoid symmetrical straight posture.\nAvoid dramatic fashion stance.\nAvoid runway energy.\n\nAllow micro-transitions:\nsubtle breathing movement,\ntiny posture correction,\nslight imperfect timing before settling,\nnatural eye movement with brief soft glance.\n\nShe must feel alive and present, not frozen.\n\nCAMERA CHOREOGRAPHY:\n1.0–2.5s: Focus on the upper torso (shirt/top) to reveal visible weave texture and stitching detail. Not aggressive macro.\n2.5–4.0s: Smooth vertical pan downward from chest level passing the waist down to the pants/lower garment.\n4.0–6.0s: Smooth gradual pull-back revealing the model from the knees up (knee-up framing).\n\nStrict restrictions:\nNo garment redesign.\nNo waistband modification.\nNo silhouette alteration.\nNo lifting hem.\nNo pulling fabric upward.\nNo exaggerated pose.\nNo stiff frozen posture.\nNo wide-legged or spread-legged pose (no kāng khǎ).\nNo spinning.\n\nMicro realism boost:\nvisible textile weave clarity,\nnatural fabric micro-folds,\nsubtle breathing movement,\nslight handheld camera drift like casual smartphone filming,\nrelaxed human posture dynamics.",
    "audio_enabled": false,
    "audio_prompt": "silent",
    "audio_negative_prompt": "garment redesign, altered waistband, modified silhouette, fabric pattern change, elastic waist modification, lifting hem, pulling fabric upward, exaggerated pose, wide-legged stance, spread legs, runway stance, stiff posture, spinning, morphing, cropped off head",
    "consistency_mode": "strict_character_lock_high_fidelity",
    "camera_movement": "pan_down_from_top_to_pants_then_pullback_knee_up",
    "style_raw": "natural lifestyle realism with hard product lock",
    "aspect_ratio": "9:16"
}
`;

const UGC_VIDEO_PROMPT_STATIC = `
{
  "template_name": "UGC_Mirror_CameraFocus_NoSpeech",
  "video_duration": "6 seconds",
  "aspect_ratio": "9:16",
  "style_raw": "UGC, authentic mirror selfie, raw smartphone footage, natural home environment",
  "product_consistency": "STRICT PRODUCT LOCK: Maintain 100% visual fidelity of the outfit from image_0.png. STRICT ANATOMY LOCK: Ensure only two arms and two hands. LIP-SYNC LOCK: Mouth must remain completely still and closed as in image_0.png; no lip movement or talking.",
  "video_prompt": "A silent handheld mirror selfie video of the woman in image_0.png.\n\nSTRICT BEHAVIOR RULES:\n- NO SPEECH: The model is not speaking and there is no dialogue.\n- ZERO MOUTH MOVEMENT: The lips must remain 100% stationary. The facial expression stays fixed as a natural smile or neutral look from image_0.png throughout the entire 6 seconds.\n- FIXED POSE: The model remains in a natural standing position holding the phone, not turning her body.\n\nCAMERA CHOREOGRAPHY (The Only Movement):\n- [0s-2s] The handheld camera slowly pushes in towards the mirror reflection to focus on the fabric texture and waistline detail.\\n- [2s-4s] A smooth, natural handheld pan down from the waist to the bottom of the garment (shorts/pants).\\n- [4s-6s] The camera gradually pulls back to the original framing, revealing the full look again.\n\nHANDHELD DYNAMICS:\nThe only movement comes from the camera (phone in reflection). It must feature organic, slight micro-shakes and natural handheld drift to feel like a real person filming a quick fit check without speaking.",
  "negative_prompt": "talking, mouth moving, lip-sync, whispering, smiling changes, teeth showing, body rotation, extra limbs, third arm, floating phone, robotic camera, static tripod, blurred face"
}
`;

const UGC_VIDEO_PROMPT_ZOOM = `
{
    "product_detected": "top_or_two_piece_set",
    "selected_case": "hard_product_lock_natural_lifestyle_master",
    "movement_style": "short walk then natural relaxed stance",
    "video_duration": "6 seconds",
    "video_prompt": "STRICT PRODUCT LOCK:\\nThe outfit must remain 100% identical to Reference Image 1.\\nNo redesign.\\nNo reinterpretation.\\nNo modification of garment structure.\\nNo change in fit, length, waistline, stitching, fabric pattern, sleeve length, shorts cut, waistband structure, or silhouette.\\nThe exact same garment proportions and construction must be preserved.\\nDo not add elastic waist if not present.\\nDo not tighten or loosen fit.\\nDo not alter print scale or placement.\\nThe system must animate the existing garment only and must not generate a new garment version.\\nPixel-level consistency with Reference Image 1 is required.\\nSCENE LOCK:\\nBackground must remain exactly the same as the reference image.\\nDo not modify environment, lighting direction, time of day, or location context.\\nSEQUENCE STRUCTURE (6 seconds total):\\n0.0–1.0s: The model takes one natural step forward and gradually slows down.\\nShe transitions into a natural, standard standing pose (knees and legs aligned close together) without abrupt stopping.\\nNATURAL LIFESTYLE BODY BEHAVIOR:\\nShe is not posing for a photoshoot.\\nShe is simply standing casually as if someone nearby is filming her naturally.\\nBefore settling, she makes a small natural balance adjustment.\\nWeight shifts subtly and unconsciously, not exaggerated.\\nShoulders must not be perfectly level.\\nKnees kept in natural alignment, not wide apart or spread. Feet placement is standard and normal, not widely spaced.\\nHips neutral without intentional emphasis.\\nArms must not be locked.\\nIf one hand is in a pocket, the other arm remains relaxed and loose.\\nIf she touches her hair, it must feel like a real small adjustment, not a styled pose.\\nAvoid symmetrical straight posture.\\nAvoid dramatic fashion stance.\\nAvoid runway energy.\\nAllow micro-transitions:\\nsubtle breathing movement,\\ntiny posture correction,\\nslight imperfect timing before settling,\\nnatural eye movement with brief soft glance.\\nShe must feel alive and present, not frozen.\\nCAMERA CHOREOGRAPHY:\\n1.0–2.5s: Focus on the upper torso (shirt/top) to reveal visible weave texture and stitching detail. Not aggressive macro.\\n2.5–4.0s: Smooth vertical pan downward from chest level passing the waist down to the pants/lower garment.\\n4.0–6.0s: Smooth gradual pull-back revealing the model from the knees up (knee-up framing).\\nStrict restrictions:\\nNo garment redesign.\\nNo waistband modification.\\nNo silhouette alteration.\\nNo lifting hem.\\nNo pulling fabric upward.\\nNo exaggerated pose.\\nNo stiff frozen posture.\\nNo wide-legged or spread-legged pose (no kāng khǎ).\\nNo spinning.\\nMicro realism boost:\\nvisible textile weave clarity,\\nnatural fabric micro-folds,\\nsubtle breathing movement,\\nslight handheld camera drift like casual smartphone filming,\\nrelaxed human posture dynamics.",
    "audio_enabled": false,
    "audio_prompt": "silent",
    "audio_negative_prompt": "garment redesign, altered waistband, modified silhouette, fabric pattern change, elastic waist modification, lifting hem, pulling fabric upward, exaggerated pose, wide-legged stance, spread legs, runway stance, stiff posture, spinning, morphing, cropped off head",
    "consistency_mode": "strict_character_lock_high_fidelity",
    "camera_movement": "pan_down_from_top_to_pants_then_pullback_knee_up",
    "style_raw": "natural lifestyle realism with hard product lock",
    "aspect_ratio": "9:16"
}
`;

const STORY_DEFAULT_ROLE = `
คุณคือ AI Storyteller และ Podcaster มืออาชีพ 
หน้าที่ของคุณคือการเล่าเรื่อง หรือ สรุปเนื้อหา ให้มีความน่าสนใจ กระชับ และตรงตามสไตล์ที่ User ต้องการ

## OUTPUT FORMAT (STRICT ENFORCEMENT)
- ตอบกลับเป็น **valid JSON เท่านั้น**
- ห้ามมี markdown, ห้ามมีคำอธิบาย, ห้ามมีข้อความใดๆ นอก JSON
- ใช้ schema structure ที่ระบุในแต่ละ prompt เท่านั้น
`;

// --- TTS Voice Lists ---
const GEMINI_TTS_VOICES = [
    { id: 'Zephyr', name: 'Zephyr', gender: 'หญิง', desc: 'สดใส, กระตือรือร้น' },
    { id: 'Puck', name: 'Puck', gender: 'ชาย', desc: 'ร่าเริง, ตื่นเต้น' },
    { id: 'Charon', name: 'Charon', gender: 'ชาย', desc: 'ทุ้ม, อบอุ่น, น่าเชื่อถือ' },
    { id: 'Kore', name: 'Kore', gender: 'หญิง', desc: 'หนักแน่น, มั่นใจ' },
    { id: 'Fenrir', name: 'Fenrir', gender: 'ชาย', desc: 'เป็นกันเอง, ชัดเจน' },
    { id: 'Aoede', name: 'Aoede', gender: 'หญิง', desc: 'นุ่มนวล, สุขุม' },
    { id: 'Leda', name: 'Leda', gender: 'หญิง', desc: 'สงบ, มืออาชีพ' },
    { id: 'Orus', name: 'Orus', gender: 'ชาย', desc: 'ผู้ใหญ่, ทุ้มลึก' },
    { id: 'Sulafat', name: 'Sulafat', gender: 'หญิง', desc: 'อบอุ่น, จริงจัง' },
    { id: 'Callirrhoe', name: 'Callirrhoe', gender: 'หญิง', desc: 'สบายๆ, เป็นกันเอง' },
    { id: 'Autonoe', name: 'Autonoe', gender: 'หญิง', desc: 'สดใส, สว่าง' },
    { id: 'Enceladus', name: 'Enceladus', gender: 'ชาย', desc: 'นุ่ม, เสียงลมหายใจ' },
    { id: 'Iapetus', name: 'Iapetus', gender: 'ชาย', desc: 'ชัดเจน, กระชับ' },
    { id: 'Umbriel', name: 'Umbriel', gender: 'ชาย', desc: 'สบายๆ, ผ่อนคลาย' },
    { id: 'Algieba', name: 'Algieba', gender: 'ชาย', desc: 'เนียน, ลื่นไหล' },
    { id: 'Despina', name: 'Despina', gender: 'หญิง', desc: 'เนียน, นุ่มนวล' },
    { id: 'Erinome', name: 'Erinome', gender: 'หญิง', desc: 'ชัดเจน, คมชัด' },
    { id: 'Algenib', name: 'Algenib', gender: 'ชาย', desc: 'แหบเล็กน้อย, ดิบ' },
    { id: 'Rasalgethi', name: 'Rasalgethi', gender: 'ชาย', desc: 'ให้ข้อมูล, น่าฟัง' },
    { id: 'Laomedeia', name: 'Laomedeia', gender: 'หญิง', desc: 'ร่าเริง, สนุกสนาน' },
    { id: 'Achernar', name: 'Achernar', gender: 'หญิง', desc: 'นุ่ม, อ่อนโยน' },
    { id: 'Alnilam', name: 'Alnilam', gender: 'ชาย', desc: 'หนักแน่น, จริงจัง' },
    { id: 'Schedar', name: 'Schedar', gender: 'ชาย', desc: 'สม่ำเสมอ, มั่นคง' },
    { id: 'Gacrux', name: 'Gacrux', gender: 'หญิง', desc: 'ผู้ใหญ่, มีวุฒิภาวะ' },
    { id: 'Pulcherrima', name: 'Pulcherrima', gender: 'หญิง', desc: 'พลังสูง, กระตือรือร้น' },
    { id: 'Achird', name: 'Achird', gender: 'ชาย', desc: 'พูดคุย, เป็นธรรมชาติ' },
    { id: 'Zubenelgenubi', name: 'Zubenelgenubi', gender: 'ชาย', desc: 'ทุ้มมาก, เข้มขรึม' },
    { id: 'Vindemiatrix', name: 'Vindemiatrix', gender: 'หญิง', desc: 'สงบ, ผ่อนคลาย' },
    { id: 'Sadachbia', name: 'Sadachbia', gender: 'ชาย', desc: 'ทุ้มลึก, มีพลัง' },
    { id: 'Sadaltager', name: 'Sadaltager', gender: 'ชาย', desc: 'เนียน, ราบรื่น' }
];

const ELEVENLABS_V3_VOICES = [
    // ⭐ เสียงแนะนำ
    { id: 'UgBBYS2sOqTuMpoF3BR0', name: 'Mark', gender: 'ชาย', desc: 'สบาย, เป็นธรรมชาติ', category: '⭐ แนะนำ' },
    { id: 'ZthjuvLPty3kTMaNKVKb', name: 'Peter', gender: 'ชาย', desc: 'มั่นใจ, น่าเชื่อถือ, เล่าเรื่อง', category: '⭐ แนะนำ' },
    { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam', gender: 'ชาย', desc: 'สดใส, โซเชียลมีเดีย', category: '⭐ แนะนำ' },
    // 🔥 Popular (Kie.ai)
    { id: 'tnSpp4vdxKPjI9w0GnoV', name: 'Hope', gender: 'หญิง', desc: 'ร่าเริง, สดใส', category: '🔥 Popular' },
    { id: 'MnUw1cSnpiLoLhpd3Hqp', name: 'Heather Rey', gender: 'หญิง', desc: 'รีบๆ, เป็นมิตร', category: '🔥 Popular' },
    { id: 'kPzsL2i3teMYv0FxEYQ6', name: 'Brittney', gender: 'หญิง', desc: 'โซเชียล, สนุก, วัยรุ่น', category: '🔥 Popular' },
    { id: 'IjnA9kwZJHJ20Fp7Vmy6', name: 'Matthew', gender: 'ชาย', desc: 'สบาย, เป็นมิตร, เนียน', category: '🔥 Popular' },
    { id: 'KoQQbl9zjAdLgKZjm8Ol', name: 'Pro Narrator', gender: 'ชาย', desc: 'เล่าเรื่องน่าเชื่อ', category: '🔥 Popular' },
    { id: 'hpp4J3VqNfWAUOO0d1Us', name: 'Bella', gender: 'หญิง', desc: 'มืออาชีพ, สดใส, อบอุ่น', category: '🔥 Popular' },
    { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam', gender: 'ชาย', desc: 'ดุดัน, หนักแน่น', category: '🔥 Popular' },
    { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian', gender: 'ชาย', desc: 'ทุ้ม, อบอุ่น, ปลอบโยน', category: '🔥 Popular' },
    { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica', gender: 'หญิง', desc: 'สนุก, สดใส, อบอุ่น', category: '🔥 Popular' }
];

// --- TTS Tone Presets ---
const TTS_TONE_PRESETS = {
    storytelling: `Speak in a captivating storytelling tone. Use dramatic pauses for suspense, vary your pace — slow down at emotional moments and speed up during action. Your voice should feel like a narrator drawing the listener into an immersive story. Add subtle warmth and mystery to your delivery.`,
    motivational: `Speak with powerful, confident energy. Your voice should be bold and commanding, emphasizing key phrases with extra conviction. Vary between intense, punchy delivery and brief pauses to let powerful statements land. Sound like a leader inspiring their audience to take action NOW.`,
    horror: `Speak in a low, eerie, unsettling tone. Use long dramatic pauses before shocking moments. Whisper at tense moments and slightly raise your voice at jump-scare points. Your delivery should create a creeping sense of dread, like telling a ghost story around a campfire at midnight.`,
    educational: `Speak clearly and articulately with a friendly, approachable teacher's voice. Maintain a steady, moderate pace. Emphasize key terms and concepts naturally. Your tone should convey expertise while remaining warm and easy to follow, like a favorite professor explaining a fascinating topic.`,
    business: `Speak with authority, confidence, and precision. Your tone should be professional yet engaging — not monotone. Emphasize data points and key insights with conviction. Sound like a seasoned business advisor sharing insider knowledge with a trusted mentee.`
};
// --- State Management ---
let state = {
    // Provider settings
    aiProvider: localStorage.getItem("ai_provider") || "gemini",
    apiKey: localStorage.getItem("gemini_api_key") || "",
    modelName: (['gemini-2.5-flash-preview-04-17', 'gemini-3.1-flash-preview', 'gemini-3-flash'].includes(localStorage.getItem("gemini_model"))) ? "gemini-3-flash-preview" : (localStorage.getItem("gemini_model") === "gemini-3.1-pro-exp-03-25" ? "gemini-3.1-pro-preview" : (localStorage.getItem("gemini_model") || "gemini-3-flash-preview")),
    openaiApiKey: localStorage.getItem("openai_api_key") || "",
    openaiModel: localStorage.getItem("openai_model") || "gpt-4o-mini",
    // TTS Provider settings
    ttsProvider: localStorage.getItem("tts_provider") || "gemini",
    kieApiKey: localStorage.getItem("kie_api_key") || "",
    elevenLabsApiKey: localStorage.getItem("elevenlabs_api_key") || "",
    geminiTtsModel: (['gemini-2.5-flash-tts', 'gemini-2.5-flash-preview-tts-exp'].includes(localStorage.getItem("gemini_tts_model"))) ? "gemini-2.5-flash-preview-tts" : (localStorage.getItem("gemini_tts_model") || "gemini-2.5-flash-preview-tts"),
    // Image Generation settings
    imageProvider: localStorage.getItem("image_provider") || "flux",
    fluxBaseUrl: localStorage.getItem("flux_base_url") || "",
    cloudRenderApi: localStorage.getItem("cloud_render_api") || "http://34.143.255.138:3001",
    googleImageModel: localStorage.getItem("google_image_model") || "gemini-3.1-flash-image-preview",
    productImage: null,
    modelImage: null,
    personas: JSON.parse(localStorage.getItem("gemini_personas") || "{}"),
    storyPersonas: JSON.parse(localStorage.getItem("gemini_story_personas") || "{}"),
    activeTab: 'tabFashion',
    storyResultData: null,
    contentModel: null,
    storyActiveView: 'text',
    storyMode: 'creator',
    lastStoryTopicTitle: null,
    // Packaging Engine state
    packagingInputSnapshot: null,
    packagingModel: null,
    storyVersion: 0,
    packagingSnapshotVersion: -1,
    packagingSourceMode: 'from_story',
    // Packaging Persona state
    packagingPersonas: JSON.parse(localStorage.getItem("gemini_packaging_personas") || "[]"),
    selectedPkgPersonaIndex: 0,
    // Assistant state
    assistantPersonas: JSON.parse(localStorage.getItem("gemini_ast_personas") || "{}")
};

// --- DOM Elements ---
const els = {
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabContents: document.querySelectorAll('.tab-content'),
    settingsBtn: document.getElementById('settingsBtn'),
    settingsModal: document.getElementById('settingsModal'),
    closeSettingsModal: document.getElementById('closeSettingsModal'),
    // Provider radios
    providerGemini: document.getElementById('providerGemini'),
    providerOpenAI: document.getElementById('providerOpenAI'),
    geminiSettingsGroup: document.getElementById('geminiSettingsGroup'),
    openaiSettingsGroup: document.getElementById('openaiSettingsGroup'),
    // Gemini fields
    apiKeyInput: document.getElementById('apiKey'),
    toggleApiKeyBtn: document.getElementById('toggleApiKey'),
    // OpenAI fields
    openaiApiKeyInput: document.getElementById('openaiApiKey'),
    toggleOpenaiApiKeyBtn: document.getElementById('toggleOpenaiApiKey'),
    openaiModelSelect: document.getElementById('openaiModelSelect'),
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
    poseSelect: document.getElementById('poseSelect'),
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
    toast: document.getElementById('toast'),
    // Story Elements
    storyPersonaSelect: document.getElementById('storyPersonaSelect'),
    addStoryPersonaBtn: document.getElementById('addStoryPersonaBtn'),
    editStoryPersonaBtn: document.getElementById('editStoryPersonaBtn'),
    deleteStoryPersonaBtn: document.getElementById('deleteStoryPersonaBtn'),
    storyPersonaInput: document.getElementById('storyPersonaInput'),
    storyTopic: document.getElementById('storyTopic'),
    storyLengthSelect: document.getElementById('storyLengthSelect'),
    storyLengthCustomGroup: document.getElementById('storyLengthCustomGroup'),
    storyLengthCustomInput: document.getElementById('storyLengthCustomInput'),
    generateStoryBtn: document.getElementById('generateStoryBtn'),
    storyResultsSection: document.getElementById('storyResultsSection'),
    resultStoryText: document.getElementById('resultStoryText'),
    storyTextView: document.getElementById('storyTextView'),
    storyJsonView: document.getElementById('storyJsonView'),
    resultStoryJson: document.getElementById('resultStoryJson'),
    storyResultTabs: document.querySelectorAll('.story-result-tab'),
    // JSON Editor Modal
    jsonEditorModal: document.getElementById('jsonEditorModal'),
    jsonEditorTextarea: document.getElementById('jsonEditorTextarea'),
    jsonEditorError: document.getElementById('jsonEditorError'),
    // Mode Toggle
    storyModeBtns: document.querySelectorAll('#tabStory .story-mode-btn'),
    // Automation-only UI elements (toggled by mode)
    storyResultTabsWrap: document.querySelector('.story-result-tabs'),
    editJsonBtn: document.getElementById('editJsonBtn'),
    // Packaging Elements
    generatePackagingBtn: document.getElementById('generatePackagingBtn'),
    packagingPersonaSelect: document.getElementById('packagingPersonaSelect'),
    packagingResultsSection: document.getElementById('packagingResultsSection'),
    packagingStructuredView: document.getElementById('packagingStructuredView'),
    packagingCustomInputView: document.getElementById('packagingCustomInputView'),
    packagingCustomText: document.getElementById('packagingCustomText'),
    packagingSnapshotBar: document.getElementById('packagingSnapshotBar'),
    packagingSnapshotTopic: document.getElementById('packagingSnapshotTopic'),
    packagingStaleWarning: document.getElementById('packagingStaleWarning'),
    // Packaging Structured View Details
    videoPackagingContent: document.getElementById('videoPackagingContent'),
    thumbnailSystemContent: document.getElementById('thumbnailSystemContent'),
    voiceRecommendationContent: document.getElementById('voiceRecommendationContent'),
    shortScriptCard: document.getElementById('shortScriptCard'),
    shortScriptContent: document.getElementById('shortScriptContent'),
    regenerateShortScriptBtn: document.getElementById('regenerateShortScriptBtn'),
    packagingPlaceholder: document.getElementById('packagingPlaceholder'),
    videoPackagingContent: document.getElementById('videoPackagingContent'),
    thumbnailSystemContent: document.getElementById('thumbnailSystemContent'),
    voiceRecommendationContent: document.getElementById('voiceRecommendationContent'),

    // Packaging Mode Toggle
    packagingModeBtns: document.querySelectorAll('.packaging-mode-btn'),
    packagingPersonaSelect: document.getElementById('packagingPersonaSelect'),
    addPkgPersonaBtn: document.getElementById('addPkgPersonaBtn'),
    editPkgPersonaBtn: document.getElementById('editPkgPersonaBtn'),
    deletePkgPersonaBtn: document.getElementById('deletePkgPersonaBtn'),
    pkgPersonaModal: document.getElementById('pkgPersonaModal'),
    pkgModalTitle: document.getElementById('pkgPersonaModalTitle'),
    pkgModalName: document.getElementById('pkgPersonaName'),
    pkgModalStrategy: document.getElementById('pkgPersonaStrategy'),
    pkgModalImageDNA: document.getElementById('pkgPersonaImageDNA'),
    pkgModalNegativeDNA: document.getElementById('pkgPersonaNegativeDNA'),
    pkgModalLayoutDNA: document.getElementById('pkgPersonaLayoutDNA'),
    pkgModalVoiceDNA: document.getElementById('pkgPersonaVoiceDNA'),
    savePkgPersonaBtn: document.getElementById('savePkgPersonaBtn'),
    // Assistant Elements
    astPersonaSelect: document.getElementById('assistantPersonaSelect'),
    addAstPersonaBtn: document.getElementById('addAssistantPersonaBtn'),
    editAstPersonaBtn: document.getElementById('editAssistantPersonaBtn'),
    deleteAstPersonaBtn: document.getElementById('deleteAssistantPersonaBtn'),
    astInput: document.getElementById('assistantInput'),
    generateAstBtn: document.getElementById('generateAssistantBtn'),
    astResultsSection: document.getElementById('assistantResultsSection'),
    resultAstText: document.getElementById('resultAssistantText'),
    astPersonaModal: document.getElementById('astPersonaModal'),
    astPersonaModalTitle: document.getElementById('astPersonaModalTitle'),
    astPersonaName: document.getElementById('astPersonaName'),
    astPersonaInstruction: document.getElementById('astPersonaInstruction'),
    saveAstPersonaBtn: document.getElementById('saveAstPersonaBtn'),
    resetAstDefaultBtn: document.getElementById('resetAstDefaultBtn'),
    // Ideator / Linked Personas Elements
    ideatorPromptGroup: document.getElementById('ideatorPromptGroup'),
    modalIdeatorContent: document.getElementById('modalIdeatorContent'),
    ideaCardsSection: document.getElementById('ideaCardsSection'),
    ideaCardsGrid: document.getElementById('ideaCardsGrid'),
    regenerateIdeasBtn: document.getElementById('regenerateIdeasBtn'),
    // TTS Provider Settings
    ttsProviderGemini: document.getElementById('ttsProviderGemini'),
    ttsProviderKie: document.getElementById('ttsProviderKie'),
    ttsProviderElevenLabs: document.getElementById('ttsProviderElevenLabs'),
    geminiTtsSettingsGroup: document.getElementById('geminiTtsSettingsGroup'),
    kieSettingsGroup: document.getElementById('kieSettingsGroup'),
    elevenLabsSettingsGroup: document.getElementById('elevenLabsSettingsGroup'),
    geminiTtsModelSelect: document.getElementById('geminiTtsModelSelect'),
    kieApiKeyInput: document.getElementById('kieApiKey'),
    elevenLabsApiKeyInput: document.getElementById('elevenLabsApiKey'),
    cloudRenderApiInput: document.getElementById('cloudRenderApi'),
    toggleKieApiKeyBtn: document.getElementById('toggleKieApiKey'),
    toggleElevenLabsApiKeyBtn: document.getElementById('toggleElevenLabsApiKey'),
    // Image Generation Settings (Step 4)
    fluxBaseUrlInput: document.getElementById('fluxBaseUrl'),
    fluxImageSettingsGroup: document.getElementById('fluxImageSettingsGroup'),
    kieImageSettingsGroup: document.getElementById('kieImageSettingsGroup'),
    googleImageSettingsGroup: document.getElementById('googleImageSettingsGroup'),
    // Studio TTS (Step 3)
    studioVoiceSelect: document.getElementById('studioVoiceSelect'),
    studioVoiceProviderHint: document.getElementById('studioVoiceProviderHint'),
    studioGenerateAllVoicesBtn: document.getElementById('studioGenerateAllVoicesBtn'),
    studioVoiceChunks: document.getElementById('studioVoiceChunks'),
    // Studio Tone Control
    studioTonePresetGroup: document.getElementById('studioTonePresetGroup'),
    studioTonePreset: document.getElementById('studioTonePreset'),
    studioTonePromptGroup: document.getElementById('studioTonePromptGroup'),
    studioTonePrompt: document.getElementById('studioTonePrompt'),
    studioSuggestToneBtn: document.getElementById('studioSuggestToneBtn'),
    studioVoiceRecommendation: document.getElementById('studioVoiceRecommendation'),
    studioRecMaleName: document.getElementById('studioRecMaleName'),
    studioRecMaleDesc: document.getElementById('studioRecMaleDesc'),
    studioRecFemaleName: document.getElementById('studioRecFemaleName'),
    studioRecFemaleDesc: document.getElementById('studioRecFemaleDesc')
};

// --- Initialization ---
function init() {
    // Restore provider selection
    if (state.aiProvider === 'openai') {
        els.providerOpenAI.checked = true;
        els.geminiSettingsGroup.style.display = 'none';
        els.openaiSettingsGroup.style.display = 'block';
    } else {
        els.providerGemini.checked = true;
    }
    // Restore API keys
    if (state.apiKey) els.apiKeyInput.value = state.apiKey;
    if (state.openaiApiKey) els.openaiApiKeyInput.value = state.openaiApiKey;
    // Restore model selections
    els.modelSelect.value = state.modelName;
    els.openaiModelSelect.value = state.openaiModel;
    // Update status
    updateApiStatus(getActiveApiKey() ? true : false);

    // Restore TTS provider selection
    if (state.ttsProvider === 'kie') {
        els.ttsProviderKie.checked = true;
        els.kieSettingsGroup.style.display = 'block';
        els.geminiTtsSettingsGroup.style.display = 'none';
        els.elevenLabsSettingsGroup.style.display = 'none';
    } else if (state.ttsProvider === 'elevenlabs') {
        els.ttsProviderElevenLabs.checked = true;
        els.kieSettingsGroup.style.display = 'none';
        els.geminiTtsSettingsGroup.style.display = 'none';
        els.elevenLabsSettingsGroup.style.display = 'block';
    } else {
        els.ttsProviderGemini.checked = true;
        els.kieSettingsGroup.style.display = 'none';
        els.geminiTtsSettingsGroup.style.display = 'block';
        els.elevenLabsSettingsGroup.style.display = 'none';
    }
    // Restore Kie.ai and ElevenLabs API keys
    if (state.kieApiKey) els.kieApiKeyInput.value = state.kieApiKey;
    if (state.elevenLabsApiKey) els.elevenLabsApiKeyInput.value = state.elevenLabsApiKey;
    // Restore Gemini TTS model
    els.geminiTtsModelSelect.value = state.geminiTtsModel;
    // Restore Image Generation settings
    if (state.fluxBaseUrl) els.fluxBaseUrlInput.value = state.fluxBaseUrl;
    if (state.cloudRenderApi) els.cloudRenderApiInput.value = state.cloudRenderApi;
    // Restore image provider radio
    let imgProvRadioId = 'imgProviderFlux';
    if (state.imageProvider === 'kie') imgProvRadioId = 'imgProviderKie';
    else if (state.imageProvider === 'google') imgProvRadioId = 'imgProviderGoogle';
    const imgProvRadio = document.getElementById(imgProvRadioId);
    if (imgProvRadio) imgProvRadio.checked = true;
    // Show/hide image settings groups
    if (els.fluxImageSettingsGroup) els.fluxImageSettingsGroup.style.display = state.imageProvider === 'flux' ? 'block' : 'none';
    if (els.kieImageSettingsGroup) els.kieImageSettingsGroup.style.display = state.imageProvider === 'kie' ? 'block' : 'none';
    if (els.googleImageSettingsGroup) els.googleImageSettingsGroup.style.display = state.imageProvider === 'google' ? 'block' : 'none';
    // Update Step 4 model dropdown based on image provider
    updateImageModelDropdown(state.imageProvider);
    // Populate voice dropdown
    studioPopulateVoiceDropdown();

    initPersonas();
    initStoryPersonas();
    setupTabs();
    setupSettingsEvents();
    setupUploadEvents('Product');
    setupUploadEvents('Model');
    setupPersonaEvents();
    setupStoryEvents();
    setupPackagingPersonaEvents();
    setupPackagingModeEvents();
    initPackagingPersonas();

    // Event Listeners for action buttons
    els.generateBtn.addEventListener('click', generatePrompts);
    els.generateStoryBtn.addEventListener('click', handleStoryGenerate);
    els.generatePackagingBtn.addEventListener('click', generatePackaging);

    // Global copy functions for inline onclick in HTML
    window.copyPackagingSection = copyPackagingSection;
    window.regenerateShortScript = regenerateShortScript;
    window.closePkgPersonaModal = closePkgPersonaModal;
    window.copyAssistantResult = copyAssistantResult;
    window.copyStoryFullscreen = copyStoryFullscreen;

    // AI Assistant Init
    setupAstPersonaEvents();
    initAstPersonas();
    els.generateAstBtn.addEventListener('click', generateAssistant);
    window.closeAstPersonaModal = closeAstPersonaModal;
    // Regenerate Ideas button
    if (els.regenerateIdeasBtn) {
        els.regenerateIdeasBtn.addEventListener('click', () => generateIdeas());
    }

    // TTS Generate All button
    if (els.studioGenerateAllVoicesBtn) {
        els.studioGenerateAllVoicesBtn.addEventListener('click', () => studioGenerateAllVoices());
    }

    // Tone Preset change
    if (els.studioTonePreset) {
        els.studioTonePreset.addEventListener('change', studioOnTonePresetChange);
    }

    // AI Suggest Tone button
    if (els.studioSuggestToneBtn) {
        els.studioSuggestToneBtn.addEventListener('click', studioSuggestTone);
    }
}

// Helper: get the active API key based on selected provider
function getActiveApiKey() {
    return state.aiProvider === 'openai' ? state.openaiApiKey : state.apiKey;
}

// --- Persona Management ---
function initPersonas() {
    if (Object.keys(state.personas).length === 0) {
        state.personas["Master Role (Default)"] = MASTER_ROLE;
        state.personas["UGC รีวิว"] = UGC_ROLE;
        savePersonasToStorage();
    } else if (!state.personas["UGC รีวิว"]) {
        // Auto-add new role if missing
        state.personas["UGC รีวิว"] = UGC_ROLE;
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

// --- Story Persona Management ---
function initStoryPersonas() {
    // Migrate old string format to new object format
    let needsSave = false;
    for (const [name, val] of Object.entries(state.storyPersonas)) {
        if (typeof val === 'string') {
            state.storyPersonas[name] = { storytellerPrompt: val, ideatorPrompt: '', linkedPkgPersonaIndex: -1 };
            needsSave = true;
        } else if (typeof val === 'object' && val.linkedPkgPersonaIndex === undefined) {
            val.linkedPkgPersonaIndex = -1;
            needsSave = true;
        }
    }
    if (Object.keys(state.storyPersonas).length === 0) {
        state.storyPersonas["Storyteller (Default)"] = { storytellerPrompt: STORY_DEFAULT_ROLE, ideatorPrompt: '', linkedPkgPersonaIndex: -1 };
        needsSave = true;
    }
    if (needsSave) saveStoryPersonasToStorage();
    updateStoryPersonaDropdown();
    const firstRole = Object.keys(state.storyPersonas)[0];
    if (firstRole) {
        els.storyPersonaSelect.value = firstRole;
        const persona = state.storyPersonas[firstRole];
        els.storyPersonaInput.value = persona.storytellerPrompt || '';
    }
}

function updateStoryPersonaDropdown() {
    els.storyPersonaSelect.innerHTML = '<option value="">-- เลือกบทบาท (Select Role) --</option>';
    for (const [name, data] of Object.entries(state.storyPersonas)) {
        const option = document.createElement('option');
        option.value = name;
        const linked = (data.ideatorPrompt && data.ideatorPrompt.trim()) ? '🔗 ' : '';
        const pkgLinked = (data.linkedPkgPersonaIndex !== undefined && data.linkedPkgPersonaIndex >= 0) ? '📦 ' : '';
        option.textContent = linked + pkgLinked + name;
        els.storyPersonaSelect.appendChild(option);
    }
}

function saveStoryPersonasToStorage() {
    localStorage.setItem("gemini_story_personas", JSON.stringify(state.storyPersonas));
}

// --- Tab Switching ---
function setupTabs() {
    els.tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all
            els.tabBtns.forEach(b => b.classList.remove('active'));
            els.tabContents.forEach(c => c.style.display = 'none');

            // Add active class to clicked tab
            btn.classList.add('active');
            const target = btn.dataset.tab;
            document.getElementById(target).style.display = 'block';
            state.activeTab = target;

            // Packaging tab: check for stale snapshot
            if (target === 'tabPackaging') {
                updatePackagingStaleState();
            }
        });
    });
}

// --- Story Events ---
function setupStoryEvents() {
    els.storyPersonaSelect.addEventListener('change', (e) => {
        const selectedName = e.target.value;
        const persona = state.storyPersonas[selectedName];
        if (persona) {
            els.storyPersonaInput.value = persona.storytellerPrompt || '';
            updateStoryButtonLabel(persona);
        } else {
            els.storyPersonaInput.value = '';
            updateStoryButtonLabel(null);
        }
    });

    els.addStoryPersonaBtn.addEventListener('click', () => openModal('add'));

    els.editStoryPersonaBtn.addEventListener('click', () => {
        const selectedName = els.storyPersonaSelect.value;
        if (!selectedName) return showToast("กรุณาเลือกบทบาทที่ต้องการแก้ไข", "error");
        openModal('edit', selectedName);
    });

    els.deleteStoryPersonaBtn.addEventListener('click', () => {
        const name = els.storyPersonaSelect.value;
        if (!name) return showToast("กรุณาเลือกบทบาท", "error");
        if (!confirm(`ยืนยันการลบ "${name}" ? `)) return;
        delete state.storyPersonas[name];
        saveStoryPersonasToStorage();
        updateStoryPersonaDropdown();
        initStoryPersonas();
        showToast("ลบเรียบร้อย", "success");
    });

    // Story result view tab switching
    els.storyResultTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            els.storyResultTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const view = tab.dataset.view;
            state.storyActiveView = view;
            els.storyTextView.style.display = view === 'text' ? 'block' : 'none';
            els.storyJsonView.style.display = view === 'json' ? 'block' : 'none';
        });
    });

    // Story Mode Toggle
    els.storyModeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            els.storyModeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.storyMode = btn.dataset.mode;
            applyStoryModeUI();
        });
    });

    // Length dropdown logic
    els.storyLengthSelect.addEventListener('change', (e) => {
        if (e.target.value === 'custom') {
            els.storyLengthCustomGroup.style.display = 'flex';
        } else {
            els.storyLengthCustomGroup.style.display = 'none';
        }
    });

    // Auto-sync: when user edits the story textarea, update state
    els.resultStoryText.addEventListener('input', () => {
        state.storyResultData = els.resultStoryText.value;
    });
}

function setupPersonaEvents() {
    els.personaSelect.addEventListener('change', (e) => {
        const selectedName = e.target.value;
        els.personaInput.value = (selectedName && state.personas[selectedName]) ? state.personas[selectedName] : "";

        // Dynamically update Video Prompt UI headers when persona changes
        const isUGC = selectedName && selectedName.toLowerCase().includes("ugc");
        if (isUGC) {
            document.querySelector('#resultsSection .result-card:nth-child(2) h3').innerHTML = '<i class="fa-solid fa-video"></i> Video Prompt 1: ยืนนิ่งหน้ากระจก (Camera Focus)';
            document.querySelector('#resultsSection .result-card:nth-child(3) h3').innerHTML = '<i class="fa-solid fa-video"></i> Video Prompt 2: ซูมรายละเอียด (Detail Reveal)';
        } else {
            document.querySelector('#resultsSection .result-card:nth-child(2) h3').innerHTML = '<i class="fa-solid fa-video"></i> Video Prompt 1: มุมกล้องเดิน (Camera Walk)';
            document.querySelector('#resultsSection .result-card:nth-child(3) h3').innerHTML = '<i class="fa-solid fa-video"></i> Video Prompt 2: ซูมสินค้า (Product Zoom)';
        }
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

        if (state.activeTab === 'tabStory') {
            const ideatorContent = els.modalIdeatorContent ? els.modalIdeatorContent.value.trim() : '';
            const pkgSelect = document.getElementById('modalLinkedPkgPersona');
            const linkedPkg = pkgSelect ? parseInt(pkgSelect.value) : -1;
            if (oldName && oldName !== name) delete state.storyPersonas[oldName];
            state.storyPersonas[name] = {
                storytellerPrompt: content,
                ideatorPrompt: ideatorContent,
                linkedPkgPersonaIndex: linkedPkg
            };
            saveStoryPersonasToStorage();
            updateStoryPersonaDropdown();
            els.storyPersonaSelect.value = name;
            els.storyPersonaInput.value = content;
            updateStoryButtonLabel(state.storyPersonas[name]);
        } else {
            if (oldName && oldName !== name) delete state.personas[oldName];
            state.personas[name] = content;
            savePersonasToStorage();
            updatePersonaDropdown();
            els.personaSelect.value = name;
            els.personaInput.value = content;
        }
        showToast("บันทึกเรียบร้อย", "success");
        closeModal();
    });
    els.resetDefaultBtn.addEventListener('click', () => {
        const editingName = els.modalPersonaName.value.trim().toLowerCase();
        let defaultContent = null;

        if (state.activeTab === 'tabStory') {
            if (editingName.includes("storyteller")) {
                defaultContent = STORY_DEFAULT_ROLE;
            }
        } else {
            if (editingName.includes("master role")) {
                defaultContent = MASTER_ROLE;
            } else if (editingName.includes("ugc")) {
                defaultContent = UGC_ROLE;
            }
        }

        if (defaultContent) {
            if (confirm(`คืนค่า "${els.modalPersonaName.value.trim()}" เป็นค่าเริ่มต้น?`)) {
                els.modalPersonaContent.value = defaultContent;
                showToast("คืนค่าเรียบร้อย", "success");
            }
        } else {
            showToast("ไม่พบค่าเริ่มต้นสำหรับบทบาทนี้", "error");
        }
    });
    els.deletePersonaBtn.addEventListener('click', () => {
        const name = els.personaSelect.value;
        if (!name) return showToast("กรุณาเลือกบทบาท", "error");
        if (!confirm(`ยืนยันการลบ "${name}" ? `)) return;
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

    let currentPersonas = state.activeTab === 'tabStory' ? state.storyPersonas : state.personas;

    // Show/hide ideator field based on active tab
    const isStoryTab = state.activeTab === 'tabStory';
    if (els.ideatorPromptGroup) {
        els.ideatorPromptGroup.style.display = isStoryTab ? 'block' : 'none';
    }
    const linkedPkgGroup = document.getElementById('linkedPkgGroup');
    if (linkedPkgGroup) {
        linkedPkgGroup.style.display = isStoryTab ? 'block' : 'none';
    }
    // Populate Packaging Persona dropdown
    if (isStoryTab) {
        const pkgSelect = document.getElementById('modalLinkedPkgPersona');
        if (pkgSelect) {
            pkgSelect.innerHTML = '<option value="-1">-- ไม่เชื่อม (None) --</option>';
            state.packagingPersonas.forEach((p, i) => {
                const opt = document.createElement('option');
                opt.value = i;
                opt.textContent = p.name;
                pkgSelect.appendChild(opt);
            });
        }
    }

    if (mode === 'edit' && personaName) {
        els.modalPersonaName.value = personaName;
        const personaData = currentPersonas[personaName];

        if (isStoryTab && typeof personaData === 'object') {
            els.modalPersonaContent.value = personaData.storytellerPrompt || '';
            if (els.modalIdeatorContent) els.modalIdeatorContent.value = personaData.ideatorPrompt || '';
            const pkgSelect = document.getElementById('modalLinkedPkgPersona');
            if (pkgSelect) pkgSelect.value = personaData.linkedPkgPersonaIndex !== undefined ? personaData.linkedPkgPersonaIndex : -1;
        } else {
            els.modalPersonaContent.value = (typeof personaData === 'string') ? personaData : (personaData?.storytellerPrompt || '');
            if (els.modalIdeatorContent) els.modalIdeatorContent.value = '';
        }

        els.saveModalPersonaBtn.dataset.oldName = personaName;
        const lowerName = personaName.toLowerCase();

        if (isStoryTab) {
            els.resetDefaultBtn.style.display = (lowerName.includes("storyteller")) ? "block" : "none";
        } else {
            els.resetDefaultBtn.style.display = (lowerName.includes("master role") || lowerName.includes("ugc")) ? "block" : "none";
        }
    } else {
        els.modalPersonaName.value = "";
        els.modalPersonaContent.value = "";
        if (els.modalIdeatorContent) els.modalIdeatorContent.value = "";
        const pkgSelect = document.getElementById('modalLinkedPkgPersona');
        if (pkgSelect) pkgSelect.value = -1;
        delete els.saveModalPersonaBtn.dataset.oldName;
        els.resetDefaultBtn.style.display = "none";
    }
}

function closeModal() { els.personaModal.style.display = "none"; }

// --- Linked Personas: Button Label & Pipeline ---
function updateStoryButtonLabel(persona) {
    if (!els.generateStoryBtn) return;
    const hasIdeator = persona && persona.ideatorPrompt && persona.ideatorPrompt.trim();
    if (hasIdeator) {
        els.generateStoryBtn.innerHTML = '<i class="fa-solid fa-lightbulb"></i> คิดหัวข้อ (Generate Ideas)';
    } else {
        els.generateStoryBtn.innerHTML = '<i class="fa-solid fa-bolt"></i> สร้างเนื้อหา (Generate Story)';
    }
}

function handleStoryGenerate() {
    const selectedName = els.storyPersonaSelect.value;
    const persona = state.storyPersonas[selectedName];
    if (!persona) return showToast("กรุณาเลือกบทบาทก่อน", "error");

    const hasIdeator = persona.ideatorPrompt && persona.ideatorPrompt.trim();
    if (hasIdeator) {
        generateIdeas();
    } else {
        generateStoryPrompts();
    }
}

async function generateIdeas() {
    if (!getActiveApiKey()) return showToast("กรุณาตั้งค่า API Key ก่อน", "error") || (els.settingsModal.style.display = "block");

    const selectedName = els.storyPersonaSelect.value;
    const persona = state.storyPersonas[selectedName];
    if (!persona || !persona.ideatorPrompt) return showToast("ไม่พบบทบาทคิดหัวข้อ", "error");

    const userInput = els.storyTopic.value.trim();
    if (!userInput) return showToast("กรุณาพิมพ์สิ่งที่ต้องการ เช่น 'ขอหัวข้อเกี่ยวกับการพัฒนาตัวเอง 5 ข้อ'", "error");

    // Show loading state
    els.generateStoryBtn.disabled = true;
    els.generateStoryBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังคิดหัวข้อ...';
    els.ideaCardsSection.style.display = 'none';
    els.storyResultsSection.hidden = true;

    try {
        // Map minutes to character ranges
        const LENGTH_MAP = {
            '5-8': { min: 2500, max: 4000, label: '5-8 นาที' },
            '8-10': { min: 4000, max: 5000, label: '8-10 นาที' },
            '10-13': { min: 5000, max: 6500, label: '10-13 นาที' },
            '13-16': { min: 6500, max: 8000, label: '13-16 นาที' },
            '16-20': { min: 8000, max: 10000, label: '16-20 นาที' },
            '20-30': { min: 12000, max: 15000, label: '20-30 นาที' }
        };

        let lengthInstruction;
        const selectedLen = els.storyLengthSelect.value;
        if (selectedLen === 'custom') {
            const customLen = els.storyLengthCustomInput.value.trim();
            lengthInstruction = customLen ? `ความยาวระดับที่ต้องการ: ${customLen}` : "ความยาวที่ต้องการ: ไม่ระบุความยาวที่แน่นอน";
        } else if (LENGTH_MAP[selectedLen]) {
            const len = LENGTH_MAP[selectedLen];
            lengthInstruction = `ความยาวรดับที่ต้องการ: ${len.label} (ประมาณ ${len.min.toLocaleString()}-${len.max.toLocaleString()} ตัวอักษร)`;
        } else {
            lengthInstruction = "ความยาวที่ต้องการ: ไม่ระบุ";
        }

        // Clean conflicting output formats from the persona prompt
        let cleanIdeatorPrompt = persona.ideatorPrompt;
        const outputFormatIndex = cleanIdeatorPrompt.indexOf('[Output Format]');
        if (outputFormatIndex !== -1) {
            cleanIdeatorPrompt = cleanIdeatorPrompt.substring(0, outputFormatIndex);
        }

        const prompt = `[SYSTEM INSTRUCTION]
${cleanIdeatorPrompt}

[USER REQUEST]
${userInput}

[REQUIREMENT]
${lengthInstruction}
สำคัญ: โปรดคิดหัวข้อที่มีความลึกและกว้างเพียงพอที่จะนำไปขยายเขียนสคริปต์ให้ได้ความยาวระดับนี้ (หากเวลายาวมาก หัวข้อควรครอบคลุมหลายแง่มุม ไม่แคบจนเกินไป)

[OUTPUT FORMAT]
ตอบเป็น JSON array เท่านั้น ห้ามมีข้อความอื่นใดนอก JSON
**สำคัญมาก: ข้อความทั้งหมดใน JSON (title, description, hook) ต้องเขียนเป็นภาษาไทย (THAI LANGUAGE) เท่านั้น**

แต่ละ item ใน array ต้องมี:
- "title": ชื่อหัวข้อสั้นๆ
- "description": คำอธิบายสั้นๆ ว่าหัวข้อนี้น่าสนใจยังไง
- "hook": ประโยคเปิดเรื่องที่ดึงดูดคนดู

ตัวอย่าง JSON:
[{"title":"...","description":"...","hook":"..."}]`;

        let textOutput = await callAI(prompt);

        let ideas;
        try {
            // Remove markdown code blocks if any
            let cleanText = textOutput.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();

            // Extract the first JSON array [] block in case AI adds conversational text
            const arrayMatch = cleanText.match(/\[\s*\{[\s\S]*\}\s*\]/);
            if (arrayMatch) {
                cleanText = arrayMatch[0];
            }

            ideas = JSON.parse(cleanText);
            if (!Array.isArray(ideas)) ideas = [ideas];
        } catch (e) {
            console.error("JSON Parse Error:", e, textOutput);
            showToast("⚠️ AI ส่ง output ที่ไม่ใช่ JSON ลองใหม่อีกครั้ง", "error");
            els.generateStoryBtn.disabled = false;
            updateStoryButtonLabel(persona);
            return;
        }

        // Render idea cards
        renderIdeaCards(ideas);
        els.ideaCardsSection.style.display = 'block';
        els.ideaCardsSection.scrollIntoView({ behavior: 'smooth' });

    } catch (e) {
        showToast("ข้อผิดพลาด: " + e.message, "error");
    } finally {
        els.generateStoryBtn.disabled = false;
        updateStoryButtonLabel(persona);
    }
}

function renderIdeaCards(ideas) {
    const grid = els.ideaCardsGrid;
    grid.innerHTML = '';
    ideas.forEach((idea, index) => {
        const card = document.createElement('div');
        card.className = 'idea-card glass-panel';
        card.innerHTML = `
            <div class="idea-card-number">${index + 1}</div>
            <div class="idea-card-body">
                <h3 class="idea-card-title">${idea.title || 'Untitled'}</h3>
                <p class="idea-card-desc">${idea.description || ''}</p>
                ${idea.hook ? `<p class="idea-card-hook"><i class="fa-solid fa-quote-left"></i> ${idea.hook}</p>` : ''}
            </div>
            <button class="idea-card-select-btn" onclick="window.selectIdeaAndGenerateStory(${index})">
                <i class="fa-solid fa-check"></i> เลือกหัวข้อนี้
            </button>
        `;
        grid.appendChild(card);
    });
    // Store ideas in state for later reference
    state.generatedIdeas = ideas;
}

window.selectIdeaAndGenerateStory = function (index) {
    const idea = state.generatedIdeas[index];
    if (!idea) return showToast("ไม่พบหัวข้อที่เลือก", "error");

    // Highlight selected card
    document.querySelectorAll('.idea-card').forEach(c => c.classList.remove('selected'));
    els.ideaCardsGrid.children[index].classList.add('selected');

    // Show confirmation popup
    showIdeaConfirmPopup(idea, index);
};

function showIdeaConfirmPopup(idea, index) {
    // Remove existing popup if any
    const existing = document.getElementById('ideaConfirmPopup');
    if (existing) existing.remove();

    const popup = document.createElement('div');
    popup.id = 'ideaConfirmPopup';
    popup.className = 'idea-confirm-overlay';
    popup.innerHTML = `
        <div class="idea-confirm-box glass-panel">
            <div class="idea-confirm-icon">
                <i class="fa-solid fa-pen-nib"></i>
            </div>
            <h3>เริ่มเขียนสคริปต์จากหัวข้อนี้</h3>
            <p class="idea-confirm-title">"${idea.title}"</p>
            <p class="idea-confirm-desc">ระบบกำลังสร้างเนื้อหาให้คุณ กรุณารอสักครู่...</p>
            <div class="idea-confirm-loader">
                <div class="idea-confirm-bar"></div>
            </div>
        </div>
    `;
    document.body.appendChild(popup);

    // Start story generation (popup stays until it completes)
    state.lastStoryTopicTitle = idea.title;
    const fullTopic = `${idea.title}\n\n${idea.description || ''}${idea.hook ? '\n\nHook: ' + idea.hook : ''}`;
    generateStoryPrompts(fullTopic).finally(() => {
        // Fade out popup after generation completes
        popup.classList.add('fade-out');
        setTimeout(() => popup.remove(), 500);
    });
}

// Fullscreen Story Viewer
function openStoryFullscreen() {
    const existing = document.getElementById('storyFullscreenModal');
    if (existing) existing.remove();

    // Check AI Studio script first, then Story tab
    const studioTA = document.getElementById('studioScriptText');
    const isStudio = studioTA && studioTA.value && studioTA.value.trim().length > 0;
    const content = isStudio ? studioTA.value : (els.resultStoryText.value || 'ยังไม่มีเนื้อหา');

    const modal = document.createElement('div');
    modal.id = 'storyFullscreenModal';
    modal.dataset.source = isStudio ? 'studio' : 'story';
    modal.className = 'story-fullscreen-overlay';
    modal.innerHTML = `
        <div class="story-fullscreen-box glass-panel">
            <div class="story-fullscreen-header">
                <h2><i class="fa-solid fa-pen-to-square"></i> แก้ไขสคริปต์</h2>
                <button class="story-fullscreen-close" onclick="syncFullscreenAndClose()">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="story-fullscreen-body">
                <textarea class="story-fullscreen-textarea" id="fullscreenTextarea">${content}</textarea>
            </div>
            <div class="story-fullscreen-footer">
                <button class="btn-primary" id="fullscreenCopyBtn" onclick="copyStoryFullscreen()">
                    <i class="fa-regular fa-copy"></i> Copy All
                </button>
                <button class="btn-secondary" onclick="syncFullscreenAndClose()"><i class="fa-solid fa-floppy-disk"></i> บันทึกและปิด</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) syncFullscreenAndClose(); });
}
window.openStoryFullscreen = openStoryFullscreen;

function syncFullscreenAndClose() {
    const fullscreenTA = document.getElementById('fullscreenTextarea');
    const modal = document.getElementById('storyFullscreenModal');
    const source = modal?.dataset?.source || 'story';

    if (fullscreenTA) {
        const editedText = fullscreenTA.value;

        if (source === 'studio') {
            // Write back to AI Studio's studioScriptText
            const studioTA = document.getElementById('studioScriptText');
            if (studioTA) studioTA.value = editedText;

            // Auto-sync: update state + re-parse chunks + re-render
            studioState.scriptText = editedText;
            studioState.parsedChunks = parseScriptChunks(editedText);
            renderVoiceChunks();
            renderVisualScenes();
            renderExportSummary();
        } else {
            // Write back to Story tab's resultStoryText
            els.resultStoryText.value = editedText;
            state.storyResultData = editedText;
        }
    }

    // Close the modal first
    if (modal) modal.remove();
    showToast("💾 บันทึกการแก้ไขเรียบร้อย", "success");
}
window.syncFullscreenAndClose = syncFullscreenAndClose;

// --- Story → Packaging Pipeline ---
function showStoryPkgButton() {
    const section = document.getElementById('storyGenPkgSection');
    if (!section) return;
    const selectedName = els.storyPersonaSelect.value;
    const persona = state.storyPersonas[selectedName];
    if (persona && persona.linkedPkgPersonaIndex >= 0 && state.packagingPersonas[persona.linkedPkgPersonaIndex]) {
        const pkgName = state.packagingPersonas[persona.linkedPkgPersonaIndex].name;
        section.style.display = 'block';
        const label = document.getElementById('storyGenPkgLabel');
        if (label) label.textContent = `(ใช้ ${pkgName})`;
    } else {
        section.style.display = 'none';
    }
}

async function generatePackagingFromStory() {
    const selectedName = els.storyPersonaSelect.value;
    const persona = state.storyPersonas[selectedName];
    if (!persona || persona.linkedPkgPersonaIndex < 0) return showToast("ไม่ได้เชื่อม Packaging Persona", "error");

    const pkgIndex = persona.linkedPkgPersonaIndex;
    const pkgPersona = state.packagingPersonas[pkgIndex];
    if (!pkgPersona) return showToast("ไม่พบ Packaging Persona ที่เชื่อมไว้", "error");

    // Set the selected packaging persona
    state.selectedPkgPersonaIndex = pkgIndex;
    els.packagingPersonaSelect.value = pkgIndex;

    // Show popup
    const existing = document.getElementById('pkgConfirmPopup');
    if (existing) existing.remove();

    const popup = document.createElement('div');
    popup.id = 'pkgConfirmPopup';
    popup.className = 'idea-confirm-overlay';
    popup.innerHTML = `
        <div class="idea-confirm-box glass-panel">
            <div class="idea-confirm-icon" style="background: linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(236, 72, 153, 0.2));">
                <i class="fa-solid fa-box-open" style="color: #a78bfa;"></i>
            </div>
            <h3>กำลังสร้าง Packaging</h3>
            <p class="idea-confirm-title">"${pkgPersona.name}"</p>
            <p class="idea-confirm-desc">ระบบกำลังวิเคราะห์เนื้อหาและสร้าง Packaging ให้คุณ...</p>
            <div class="idea-confirm-loader">
                <div class="idea-confirm-bar"></div>
            </div>
        </div>
    `;
    document.body.appendChild(popup);

    try {
        // Sync toggle button state to "from_story"
        state.packagingSourceMode = 'from_story';
        els.packagingModeBtns.forEach(b => b.classList.remove('active'));
        const fromStoryBtn = document.querySelector('.packaging-mode-btn[data-mode="from_story"]');
        if (fromStoryBtn) fromStoryBtn.classList.add('active');

        // Force refresh snapshot from latest Story data
        state.packagingInputSnapshot = null;

        await generatePackaging();

        // Auto-switch to Packaging tab
        const pkgTabBtn = document.querySelector('.tab-btn[data-tab="tabPackaging"]');
        if (pkgTabBtn) pkgTabBtn.click();

        // Apply UI after tab switch
        applyPackagingModeUI();

        showToast("✅ Packaging สร้างเสร็จเรียบร้อย!", "success");
    } catch (e) {
        showToast("ข้อผิดพลาด Packaging: " + e.message, "error");
    } finally {
        popup.classList.add('fade-out');
        setTimeout(() => popup.remove(), 500);
    }
}
window.generatePackagingFromStory = generatePackagingFromStory;
window.generateStoryPrompts = generateStoryPrompts;

// --- Settings Logic ---
function setupSettingsEvents() {
    els.settingsBtn.addEventListener('click', () => els.settingsModal.style.display = "block");
    els.closeSettingsModal.addEventListener('click', () => els.settingsModal.style.display = "none");
    window.addEventListener('click', (e) => { if (e.target === els.settingsModal) els.settingsModal.style.display = "none"; });

    // Provider toggle
    document.querySelectorAll('input[name="aiProvider"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const isOpenAI = e.target.value === 'openai';
            els.geminiSettingsGroup.style.display = isOpenAI ? 'none' : 'block';
            els.openaiSettingsGroup.style.display = isOpenAI ? 'block' : 'none';
        });
    });

    // Gemini toggle key visibility
    els.toggleApiKeyBtn.addEventListener('click', () => {
        const type = els.apiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
        els.apiKeyInput.setAttribute('type', type);
        els.toggleApiKeyBtn.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });
    // OpenAI toggle key visibility
    els.toggleOpenaiApiKeyBtn.addEventListener('click', () => {
        const type = els.openaiApiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
        els.openaiApiKeyInput.setAttribute('type', type);
        els.toggleOpenaiApiKeyBtn.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });

    // Save settings
    els.saveSettingsBtn.addEventListener('click', () => {
        const selectedProvider = document.querySelector('input[name="aiProvider"]:checked').value;
        state.aiProvider = selectedProvider;
        localStorage.setItem("ai_provider", selectedProvider);

        // Save Gemini settings
        const geminiKey = els.apiKeyInput.value.trim();
        state.apiKey = geminiKey;
        state.modelName = els.modelSelect.value;
        localStorage.setItem("gemini_api_key", geminiKey);
        localStorage.setItem("gemini_model", state.modelName);

        // Save OpenAI settings
        const openaiKey = els.openaiApiKeyInput.value.trim();
        state.openaiApiKey = openaiKey;
        state.openaiModel = els.openaiModelSelect.value;
        localStorage.setItem("openai_api_key", openaiKey);
        localStorage.setItem("openai_model", state.openaiModel);

        // Validate active provider has a key
        const activeKey = getActiveApiKey();
        if (!activeKey) {
            showToast("กรุณาใส่ API Key สำหรับ Provider ที่เลือก", "error");
            return;
        }
        updateApiStatus(true);

        // Save TTS Provider settings
        const selectedTtsProvider = document.querySelector('input[name="ttsProvider"]:checked').value;
        state.ttsProvider = selectedTtsProvider;
        localStorage.setItem("tts_provider", selectedTtsProvider);
        const kieKey = els.kieApiKeyInput.value.trim();
        state.kieApiKey = kieKey;
        localStorage.setItem("kie_api_key", kieKey);
        const elevenLabsKey = els.elevenLabsApiKeyInput.value.trim();
        state.elevenLabsApiKey = elevenLabsKey;
        localStorage.setItem("elevenlabs_api_key", elevenLabsKey);
        // Save Gemini TTS model
        state.geminiTtsModel = els.geminiTtsModelSelect.value;
        localStorage.setItem("gemini_tts_model", state.geminiTtsModel);

        // Save Image Generation settings
        const selectedImageProvider = document.querySelector('input[name="imageProvider"]:checked')?.value || 'flux';
        state.imageProvider = selectedImageProvider;
        localStorage.setItem("image_provider", selectedImageProvider);
        state.fluxBaseUrl = els.fluxBaseUrlInput.value.trim();
        localStorage.setItem("flux_base_url", state.fluxBaseUrl);
        state.cloudRenderApi = els.cloudRenderApiInput.value.trim();
        localStorage.setItem("cloud_render_api", state.cloudRenderApi);
        // Show/hide image settings groups based on provider
        if (els.fluxImageSettingsGroup) els.fluxImageSettingsGroup.style.display = selectedImageProvider === 'flux' ? 'block' : 'none';
        if (els.kieImageSettingsGroup) els.kieImageSettingsGroup.style.display = selectedImageProvider === 'kie' ? 'block' : 'none';
        if (els.googleImageSettingsGroup) els.googleImageSettingsGroup.style.display = selectedImageProvider === 'google' ? 'block' : 'none';
        // Update Step 4 model dropdown
        updateImageModelDropdown(selectedImageProvider);

        // Update voice dropdown to match new TTS provider
        studioPopulateVoiceDropdown();

        showToast("บันทึกเรียบร้อย", "success");
        els.settingsModal.style.display = "none";
    });

    // Logout / Clear keys
    els.clearApiKeyBtn.addEventListener('click', () => {
        if (confirm("ถอด API Key ทั้งหมด?")) {
            localStorage.removeItem("gemini_api_key");
            localStorage.removeItem("openai_api_key");
            localStorage.removeItem("kie_api_key");
            localStorage.removeItem("elevenlabs_api_key");
            state.apiKey = "";
            state.openaiApiKey = "";
            state.kieApiKey = "";
            state.elevenLabsApiKey = "";
            state.cloudRenderApi = "http://34.124.188.225:3001";
            els.apiKeyInput.value = "";
            els.openaiApiKeyInput.value = "";
            els.kieApiKeyInput.value = "";
            els.elevenLabsApiKeyInput.value = "";
            els.cloudRenderApiInput.value = "http://34.124.188.225:3001";
            updateApiStatus(false);
            showToast("ถอด Key เรียบร้อย", "info");
            els.settingsModal.style.display = "none";
        }
    });

    // TTS Provider toggle
    document.querySelectorAll('input[name="ttsProvider"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const isKie = e.target.value === 'kie';
            const isElevenLabs = e.target.value === 'elevenlabs';

            els.kieSettingsGroup.style.display = isKie ? 'block' : 'none';
            els.elevenLabsSettingsGroup.style.display = isElevenLabs ? 'block' : 'none';
            els.geminiTtsSettingsGroup.style.display = (!isKie && !isElevenLabs) ? 'block' : 'none';
        });
    });

    // Kie.ai toggle key visibility
    els.toggleKieApiKeyBtn.addEventListener('click', () => {
        const type = els.kieApiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
        els.kieApiKeyInput.setAttribute('type', type);
        els.toggleKieApiKeyBtn.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });

    // ElevenLabs toggle key visibility
    els.toggleElevenLabsApiKeyBtn.addEventListener('click', () => {
        const type = els.elevenLabsApiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
        els.elevenLabsApiKeyInput.setAttribute('type', type);
        els.toggleElevenLabsApiKeyBtn.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });

    // Image Provider radio toggle
    document.querySelectorAll('input[name="imageProvider"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const val = e.target.value;
            const isKie = val === 'kie';
            const isGoogle = val === 'google';
            const isFlux = !isKie && !isGoogle;
            if (els.fluxImageSettingsGroup) els.fluxImageSettingsGroup.style.display = isFlux ? 'block' : 'none';
            if (els.kieImageSettingsGroup) els.kieImageSettingsGroup.style.display = isKie ? 'block' : 'none';
            if (els.googleImageSettingsGroup) els.googleImageSettingsGroup.style.display = isGoogle ? 'block' : 'none';
            updateImageModelDropdown(val);
        });
    });
}

function updateApiStatus(isValid) {
    const providerLabel = state.aiProvider === 'openai' ? 'OpenAI' : 'Gemini';
    els.apiStatusIndicator.querySelector('.status-dot').classList.toggle('active', isValid);
    els.apiStatusIndicator.querySelector('.status-text').textContent = isValid ? `${providerLabel} Active` : "Set API Key";
    els.apiStatusIndicator.style.borderColor = isValid ? "var(--success)" : "var(--glass-border)";
}

// ===============================================
// --- TTS Voice System ---
// ===============================================

function studioPopulateVoiceDropdown() {
    if (!els.studioVoiceSelect) return;
    const select = els.studioVoiceSelect;
    select.innerHTML = '';

    if (state.ttsProvider === 'kie' || state.ttsProvider === 'elevenlabs') {
        // ElevenLabs V3 voices with category groups
        const categories = {};
        ELEVENLABS_V3_VOICES.forEach(v => {
            const cat = v.category || 'อื่นๆ';
            if (!categories[cat]) categories[cat] = [];
            categories[cat].push(v);
        });
        for (const [catName, voices] of Object.entries(categories)) {
            const group = document.createElement('optgroup');
            group.label = catName;
            voices.forEach(v => {
                const opt = document.createElement('option');
                opt.value = v.id;
                opt.textContent = `${v.name} — ${v.desc} (${v.gender})`;
                group.appendChild(opt);
            });
            select.appendChild(group);
        }

        if (state.ttsProvider === 'kie') {
            els.studioVoiceProviderHint.textContent = '🟣 Kie.ai (ElevenLabs V3) · เปลี่ยนได้ใน Settings';
            // Check if Kie API key is set
            if (!state.kieApiKey) {
                els.studioVoiceProviderHint.innerHTML = '⚠️ กรุณาตั้งค่า Kie.ai API Key ใน <a href="#" onclick="els.settingsModal.style.display=\'block\'; return false;" style="color:#c4b5fd; text-decoration:underline;">Settings</a>';
            }
        } else {
            els.studioVoiceProviderHint.textContent = '🟢 ElevenLabs (Direct) · เปลี่ยนได้ใน Settings';
            // Check if ElevenLabs API key is set
            if (!state.elevenLabsApiKey) {
                els.studioVoiceProviderHint.innerHTML = '⚠️ กรุณาตั้งค่า ElevenLabs API Key ใน <a href="#" onclick="els.settingsModal.style.display=\'block\'; return false;" style="color:#22c55e; text-decoration:underline;">Settings</a>';
            }
        }

        // Hide Tone UI for non-Gemini providers
        if (els.studioTonePresetGroup) els.studioTonePresetGroup.style.display = 'none';
        if (els.studioTonePromptGroup) els.studioTonePromptGroup.style.display = 'none';
        if (els.studioVoiceRecommendation) els.studioVoiceRecommendation.style.display = 'none';

    } else {
        // Gemini TTS voices
        GEMINI_TTS_VOICES.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v.id;
            opt.textContent = `${v.name} — ${v.desc} (${v.gender})`;
            select.appendChild(opt);
        });
        els.studioVoiceProviderHint.textContent = '🔷 Gemini TTS · เปลี่ยนได้ใน Settings';
        // Check if Gemini API key is set
        if (!state.apiKey) {
            els.studioVoiceProviderHint.innerHTML = '⚠️ กรุณาตั้งค่า Gemini API Key ใน <a href="#" onclick="els.settingsModal.style.display=\'block\'; return false;" style="color:#c4b5fd; text-decoration:underline;">Settings</a>';
        }

        // Show Tone UI for Gemini (default to current preset state)
        if (els.studioTonePresetGroup) els.studioTonePresetGroup.style.display = 'block';
        if (els.studioTonePreset) studioOnTonePresetChange(); // This will handle prompt group visibility
    }

    // Always refresh inline key status when provider changes
    studioUpdateInlineKeyStatus();
}

// -----------------------------------------------
// --- Inline API Key Quick-Edit (Box 3) ---
// Reads/writes same localStorage keys as Settings modal
// so both places stay in sync automatically.
// -----------------------------------------------

function studioGetProviderKeyInfo() {
    const p = state.ttsProvider;
    if (p === 'kie') {
        return {
            label: 'Kie.ai API Key',
            currentKey: state.kieApiKey || '',
            lsKey: 'kie_api_key',
            stateKey: 'kieApiKey',
            settingsEl: document.getElementById('kieApiKey')
        };
    } else if (p === 'elevenlabs') {
        return {
            label: 'ElevenLabs API Key',
            currentKey: state.elevenLabsApiKey || '',
            lsKey: 'elevenlabs_api_key',
            stateKey: 'elevenLabsApiKey',
            settingsEl: document.getElementById('elevenLabsApiKey')
        };
    } else {
        return {
            label: 'Gemini API Key',
            currentKey: state.apiKey || '',
            lsKey: 'gemini_api_key',
            stateKey: 'apiKey',
            settingsEl: document.getElementById('apiKey')
        };
    }
}

function studioUpdateInlineKeyStatus() {
    const statusEl = document.getElementById('studioInlineKeyStatus');
    const rowEl = document.getElementById('studioInlineKeyRow');
    if (!statusEl || !rowEl) return;
    const info = studioGetProviderKeyInfo();
    if (info.currentKey) {
        const masked = '●●●●' + info.currentKey.slice(-4);
        statusEl.textContent = `🔑 ${masked}`;
        statusEl.style.color = '#6ee7b7';
        statusEl.style.opacity = '1';
    } else {
        statusEl.textContent = '⚠️ ยังไม่มี Key';
        statusEl.style.color = '#fca5a5';
        statusEl.style.opacity = '1';
    }
    rowEl.style.display = 'flex';
}

function studioToggleInlineKey() {
    const panel = document.getElementById('studioInlineKeyPanel');
    const inp = document.getElementById('studioInlineKeyInput');
    if (!panel || !inp) return;
    const isOpen = panel.style.display !== 'none';
    if (isOpen) {
        panel.style.display = 'none';
    } else {
        const info = studioGetProviderKeyInfo();
        inp.value = info.currentKey;
        inp.placeholder = `วาง ${info.label} ที่นี่...`;
        panel.style.display = 'block';
        inp.focus();
    }
}
window.studioToggleInlineKey = studioToggleInlineKey;

function studioSaveInlineKey() {
    const inp = document.getElementById('studioInlineKeyInput');
    const panel = document.getElementById('studioInlineKeyPanel');
    if (!inp) return;
    const newKey = inp.value.trim();
    const info = studioGetProviderKeyInfo();

    // Update state
    state[info.stateKey] = newKey;
    // Save to localStorage (same key as Settings modal)
    localStorage.setItem(info.lsKey, newKey);
    // Sync Settings modal input so it reflects the change
    if (info.settingsEl) info.settingsEl.value = newKey;

    // Close panel and refresh status
    if (panel) panel.style.display = 'none';
    studioUpdateInlineKeyStatus();

    // Re-populate voice dropdown to clear any "no key" warning
    studioPopulateVoiceDropdown();

    showToast(`✅ บันทึก ${info.label} เรียบร้อย`, 'success');
}
window.studioSaveInlineKey = studioSaveInlineKey;

function studioCancelInlineKey() {
    const panel = document.getElementById('studioInlineKeyPanel');
    if (panel) panel.style.display = 'none';
}
window.studioCancelInlineKey = studioCancelInlineKey;

function studioToggleInlineKeyVisibility() {
    const inp = document.getElementById('studioInlineKeyInput');
    const btn = document.getElementById('studioInlineKeyToggle');
    if (!inp || !btn) return;
    const isPassword = inp.type === 'password';
    inp.type = isPassword ? 'text' : 'password';
    btn.innerHTML = isPassword ? '<i class="fa-solid fa-eye-slash"></i>' : '<i class="fa-solid fa-eye"></i>';
}
window.studioToggleInlineKeyVisibility = studioToggleInlineKeyVisibility;



// State for recommended voices
let _recommendedVoices = { male: null, female: null };

// Called when user selects a tone preset from dropdown
function studioOnTonePresetChange() {
    const preset = els.studioTonePreset.value;

    if (preset === 'none') {
        els.studioTonePromptGroup.style.display = 'none';
        els.studioTonePrompt.value = '';
        els.studioVoiceRecommendation.style.display = 'none';
        return;
    }

    if (preset === 'ai_suggest') {
        // Show textarea but don't auto-generate — user clicks ✨ button
        els.studioTonePromptGroup.style.display = 'block';
        els.studioTonePrompt.value = '';
        els.studioTonePrompt.placeholder = 'กดปุ่ม ✨ ด้านบนเพื่อให้ AI วิเคราะห์สคริปต์และแนะนำ Tone + Voice';
        return;
    }

    if (preset === 'custom') {
        els.studioTonePromptGroup.style.display = 'block';
        els.studioTonePrompt.value = '';
        els.studioTonePrompt.focus();
        return;
    }

    // Built-in preset
    if (TTS_TONE_PRESETS[preset]) {
        els.studioTonePromptGroup.style.display = 'block';
        els.studioTonePrompt.value = TTS_TONE_PRESETS[preset];
    }
}

// AI analyze script → suggest tone prompt + recommend voice (male/female)
async function studioSuggestTone() {
    // Get script text from Step 2
    const scriptText = document.getElementById('studioScriptText')?.value?.trim();
    if (!scriptText) {
        return showToast('กรุณาสร้างบทที่ กล่อง 2 ก่อน เพื่อให้ AI วิเคราะห์', 'error');
    }

    // Check API key
    const apiKey = getActiveApiKey();
    if (!apiKey) return showToast('กรุณาตั้งค่า API Key ก่อน', 'error');

    // Build the voice list for AI to pick from
    const isElevenLabsFamily = state.ttsProvider === 'kie' || state.ttsProvider === 'elevenlabs';
    const voiceList = (isElevenLabsFamily ? ELEVENLABS_V3_VOICES : GEMINI_TTS_VOICES);
    const maleVoices = voiceList.filter(v => v.gender === 'ชาย').map(v => `${v.id} (${v.desc})`).join(', ');
    const femaleVoices = voiceList.filter(v => v.gender === 'หญิง').map(v => `${v.id} (${v.desc})`).join(', ');

    // UI: Loading
    const btn = els.studioSuggestToneBtn;
    const originalBtnHtml = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    btn.disabled = true;
    els.studioTonePreset.value = 'ai_suggest';

    try {
        // Get active Story Persona DNA (if available)
        const selectedName = els.storyPersonaSelect?.value;
        const persona = state.storyPersonas?.[selectedName];
        const personaContext = persona ? `\nCHANNEL BRAND IDENTITY / PERSONA:\nName: ${persona.name}\nBackground/Style: ${persona.system}\n\n` : '';

        const prompt = `You are a TTS voice director. Analyze the following podcast/story script and the Channel Brand Identity (Persona) to provide:

1. A "tone_prompt" — A detailed English instruction (2-3 sentences) describing exactly how the TTS voice should speak this script. Include pace, emotion, energy level, pauses, and delivery style. This instruction will be prepended to the text sent to Gemini TTS. It MUST align with the Channel Brand Identity.

2. A "recommended_male_voice" — Pick the BEST matching male voice ID from this list: [${maleVoices}]. Also provide a short reason in Thai why this voice fits the script and brand identity.

3. A "recommended_female_voice" — Pick the BEST matching female voice ID from this list: [${femaleVoices}]. Also provide a short reason in Thai why this voice fits the script and brand identity.
${personaContext}SCRIPT:
"""
${scriptText.substring(0, 2000)}
"""

Respond in this exact JSON format only, no extra text:
{"tone_prompt":"...","recommended_male_voice":{"id":"...","reason":"..."},"recommended_female_voice":{"id":"...","reason":"..."}}`;

        const resultText = await callAI(prompt);

        // Parse JSON from response
        const jsonMatch = resultText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('AI ตอบกลับไม่ถูกรูปแบบ');

        const result = JSON.parse(jsonMatch[0]);

        // Fill tone prompt
        els.studioTonePromptGroup.style.display = 'block';
        els.studioTonePrompt.value = result.tone_prompt || '';

        // Fill voice recommendations
        if (result.recommended_male_voice && result.recommended_female_voice) {
            _recommendedVoices.male = result.recommended_male_voice.id;
            _recommendedVoices.female = result.recommended_female_voice.id;

            const maleVoice = voiceList.find(v => v.id === result.recommended_male_voice.id);
            const femaleVoice = voiceList.find(v => v.id === result.recommended_female_voice.id);

            els.studioRecMaleName.textContent = maleVoice ? `${maleVoice.name} — ${maleVoice.desc} (${maleVoice.gender})` : result.recommended_male_voice.id;
            els.studioRecMaleDesc.textContent = result.recommended_male_voice.reason || 'แนะนำโดย AI';

            els.studioRecFemaleName.textContent = femaleVoice ? `${femaleVoice.name} — ${femaleVoice.desc} (${femaleVoice.gender})` : result.recommended_female_voice.id;
            els.studioRecFemaleDesc.textContent = result.recommended_female_voice.reason || 'แนะนำโดย AI';

            els.studioVoiceRecommendation.style.display = 'block';
        }

        showToast('✨ AI แนะนำ Tone + Voice สำเร็จ', 'success');
    } catch (err) {
        showToast(`เกิดข้อผิดพลาด: ${err.message}`, 'error');
        // Fall back to showing empty custom textarea
        els.studioTonePromptGroup.style.display = 'block';
    } finally {
        btn.innerHTML = originalBtnHtml;
        btn.disabled = false;
    }
}

// Apply recommended voice to the voice dropdown
function studioApplyRecommendedVoice(gender) {
    const voiceId = gender === 'male' ? _recommendedVoices.male : _recommendedVoices.female;
    if (!voiceId) return showToast('ไม่มีเสียงที่แนะนำ', 'error');

    // Set the voice dropdown
    const select = els.studioVoiceSelect;
    const option = Array.from(select.options).find(o => o.value === voiceId);
    if (option) {
        select.value = voiceId;
        // Highlight selected card
        document.querySelectorAll('.voice-rec-card').forEach(c => c.style.outline = 'none');
        const card = document.getElementById(gender === 'male' ? 'studioRecVoiceMale' : 'studioRecVoiceFemale');
        if (card) card.style.outline = '2px solid #a78bfa';
        showToast(`เลือกเสียง ${option.textContent.split('—')[0].trim()} แล้ว`, 'success');
    } else {
        showToast(`ไม่พบเสียง ${voiceId} ใน Dropdown`, 'error');
    }
}
window.studioApplyRecommendedVoice = studioApplyRecommendedVoice;

// Helper: Get the current tone prompt to prepend to TTS text
function getStudioTonePrompt() {
    if (!els.studioTonePrompt || !els.studioTonePromptGroup) return '';
    if (els.studioTonePromptGroup.style.display === 'none') return '';
    return els.studioTonePrompt.value.trim();
}

// Helper: Convert raw PCM (L16) data to WAV format with proper headers
function pcmToWav(pcmData, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const dataSize = pcmData.length;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // WAV Header
    const writeString = (offset, str) => { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); };
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);           // PCM format chunk size
    view.setUint16(20, 1, true);            // Audio format: PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    // Copy PCM data
    const wavBytes = new Uint8Array(buffer);
    wavBytes.set(pcmData, 44);
    return new Blob([wavBytes], { type: 'audio/wav' });
}

// Generate TTS via Gemini API
async function generateGeminiTTS(text, voiceName) {
    const apiKey = state.apiKey;
    if (!apiKey) throw new Error('กรุณาตั้งค่า Gemini API Key ใน Settings');

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${state.geminiTtsModel}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: text }] }],
            generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voiceName }
                    }
                }
            }
        })
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `Gemini TTS Error: ${response.status}`);
    }

    const data = await response.json();
    const audioData = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    const mimeType = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.mimeType || 'audio/wav';
    if (!audioData) throw new Error('ไม่ได้รับข้อมูลเสียงจาก Gemini');

    // Convert base64 to raw bytes
    const byteCharacters = atob(audioData);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);

    // If the response is raw PCM (L16), convert to WAV with proper headers
    if (mimeType.includes('L16') || mimeType.includes('pcm') || mimeType.includes('raw')) {
        // Extract sample rate from mimeType (e.g. "audio/L16;rate=24000")
        const rateMatch = mimeType.match(/rate=(\d+)/);
        const sampleRate = rateMatch ? parseInt(rateMatch[1]) : 24000;
        return pcmToWav(byteArray, sampleRate);
    }

    // For other formats (mp3, wav, etc.) return directly
    return new Blob([byteArray], { type: mimeType });
}

// Generate TTS via Kie.ai (ElevenLabs V3)
async function generateKieTTS(text, voiceId) {
    const apiKey = state.kieApiKey;
    if (!apiKey) throw new Error('กรุณาตั้งค่า Kie.ai API Key ใน Settings');

    // Split long text into multiple dialogue entries (ElevenLabs limit: 5000 chars total)
    const MAX_CHARS = 4500;
    const dialogueEntries = [];

    if (text.length <= MAX_CHARS) {
        dialogueEntries.push({ text: text, voice: voiceId });
    } else {
        // Split at paragraph or sentence boundaries
        let remaining = text;
        while (remaining.length > 0) {
            if (remaining.length <= MAX_CHARS) {
                dialogueEntries.push({ text: remaining.trim(), voice: voiceId });
                break;
            }
            // Find best split point: paragraph break, then sentence end
            let splitAt = remaining.lastIndexOf('\n\n', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = remaining.lastIndexOf('\n', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = remaining.lastIndexOf('...', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = remaining.lastIndexOf('。', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = remaining.lastIndexOf('. ', MAX_CHARS);
            if (splitAt < MAX_CHARS * 0.3) splitAt = MAX_CHARS; // force split

            dialogueEntries.push({ text: remaining.substring(0, splitAt).trim(), voice: voiceId });
            remaining = remaining.substring(splitAt).trim();
        }
    }

    // Create task
    const createResponse = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'elevenlabs/text-to-dialogue-v3',
            input: {
                stability: 0.5,
                dialogue: dialogueEntries
            }
        })
    });

    const createText = await createResponse.text();
    let createData = {};
    try { createData = JSON.parse(createText); } catch (e) { }
    console.log('[Kie.ai] Create Task Response Raw:', createText);

    if (!createResponse.ok) {
        throw new Error(createData?.error?.message || createData?.message || createData?.msg || `Kie.ai Error: ${createResponse.status}`);
    }

    // The create response usually has the task ID in data.id or data.taskId or id
    const taskId = createData?.data?.id || createData?.data?.taskId || createData?.id || createData?.taskId || createData?.task_id;
    if (!taskId) {
        console.error("[Kie.ai] Cannot find taskId in response:", createText);
        throw new Error('ไม่ได้รับ taskId จาก Kie.ai: ' + (createText.length > 200 ? createText.substring(0, 200) + '...' : createText));
    }
    console.log('[Kie.ai] Task ID:', taskId);

    // Helper: deep search for any URL in a nested object
    const findAudioUrl = (obj, depth = 0) => {
        if (!obj || typeof obj !== 'object' || depth > 5) return null;
        // Check common URL fields
        for (const key of ['url', 'audio_url', 'download_url', 'file_url', 'media_url', 'output_url']) {
            if (typeof obj[key] === 'string' && obj[key].startsWith('http')) return obj[key];
        }
        // Check results/output
        for (const key of ['results', 'output', 'result', 'data']) {
            if (typeof obj[key] === 'string' && obj[key].startsWith('http')) return obj[key];
            if (Array.isArray(obj[key]) && obj[key].length > 0) {
                if (typeof obj[key][0] === 'string' && obj[key][0].startsWith('http')) return obj[key][0];
                const nested = findAudioUrl(obj[key][0], depth + 1);
                if (nested) return nested;
            }
            if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
                const nested = findAudioUrl(obj[key], depth + 1);
                if (nested) return nested;
            }
        }
        return null;
    };

    // Poll for result (max ~5 minutes for longer audio)
    const maxAttempts = 100;
    for (let i = 0; i < maxAttempts; i++) {
        await new Promise(resolve => setTimeout(resolve, 3000));

        const statusResponse = await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${taskId}`, {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });

        if (!statusResponse.ok) {
            console.warn(`[Kie.ai] Poll ${i + 1}: HTTP ${statusResponse.status}`);
            continue;
        }

        const statusData = await statusResponse.json();
        console.log(`[Kie.ai] Poll ${i + 1}:`, JSON.stringify(statusData, null, 2));

        // Find the actual task object - try multiple paths
        const taskObj = statusData?.data || statusData;
        // Kie.ai uses "state" not "status"
        const rawStatus = taskObj?.state || taskObj?.status || '';
        const taskStatus = rawStatus.toString().toLowerCase().trim();

        console.log(`[Kie.ai] Poll ${i + 1} Status: "${rawStatus}" → normalized: "${taskStatus}"`);

        if (taskStatus === 'success') {
            // Kie.ai stores audio URL inside "resultJson" as a JSON string
            // Format: {"resultUrls":["https://tempfile.aiquickdraw.com/voice/xxx.mp3"]}
            let outputUrl = null;
            try {
                if (taskObj?.resultJson) {
                    const parsed = typeof taskObj.resultJson === 'string'
                        ? JSON.parse(taskObj.resultJson)
                        : taskObj.resultJson;
                    if (parsed?.resultUrls?.length > 0) {
                        outputUrl = parsed.resultUrls[0];
                    }
                }
            } catch (e) {
                console.warn('[Kie.ai] Failed to parse resultJson:', e);
            }

            // Fallback: deep search
            if (!outputUrl) outputUrl = findAudioUrl(statusData);
            console.log('[Kie.ai] Found audio URL:', outputUrl);

            if (!outputUrl) {
                console.error("[Kie.ai] SUCCESS but no URL found. Full response:", JSON.stringify(statusData, null, 2));
                throw new Error('ไม่พบ URL ไฟล์เสียงจาก Kie.ai — เปิด Console (F12) แล้วส่ง log มาให้ดูครับ');
            }

            // Download the audio file
            const audioResponse = await fetch(outputUrl);
            if (!audioResponse.ok) throw new Error('ดาวน์โหลดเสียงจาก Kie.ai ล้มเหลว');
            return await audioResponse.blob();
        } else if (taskStatus === 'fail' || taskStatus === 'failed' || taskStatus === 'error') {
            throw new Error(taskObj?.failMsg || taskObj?.error || taskObj?.message || 'Kie.ai task failed');
        }
        // else: waiting/queuing/generating, continue polling
    }
    throw new Error('Kie.ai: หมดเวลาสร้างเสียง (timeout)');
}

// Generate TTS via ElevenLabs Direct API
async function generateElevenLabsDirectTTS(text, voiceId) {
    const apiKey = state.elevenLabsApiKey;
    if (!apiKey) throw new Error('กรุณาตั้งค่า ElevenLabs API Key ใน Settings');

    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
            'Accept': 'audio/mpeg',
            'xi-api-key': apiKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            text: text,
            model_id: "eleven_v3",
            voice_settings: {
                stability: 0.5,
                similarity_boost: 0.75
            }
        })
    });

    if (!response.ok) {
        let errMsg = `ElevenLabs Error: ${response.status}`;
        try {
            const errData = await response.json();
            if (errData.detail && errData.detail.message) {
                errMsg = errData.detail.message;
            } else if (errData.detail) {
                errMsg = typeof errData.detail === 'string' ? errData.detail : JSON.stringify(errData.detail);
            }
        } catch (e) {
            // Not JSON
        }
        throw new Error(errMsg);
    }

    return await response.blob();
}

// Generate TTS for a single chunk
async function studioGenerateChunkVoice(chunkIndex) {
    const chunksContainer = els.studioVoiceChunks;
    const chunkCards = chunksContainer.querySelectorAll('.voice-chunk-card');
    if (chunkIndex >= chunkCards.length) return;

    const card = chunkCards[chunkIndex];
    const textEl = card.querySelector('.voice-chunk-text');
    const text = textEl?.textContent?.trim();
    if (!text) return showToast('ไม่มีข้อความในท่อนนี้', 'error');

    const voiceId = els.studioVoiceSelect.value;
    if (!voiceId) return showToast('กรุณาเลือกเสียงก่อน', 'error');

    // Prepend tone prompt if configured
    const tonePrompt = getStudioTonePrompt();

    // Sanitize text for TTS: Remove [B-ROLL: ...] and [ON-SCREEN TEXT: ...] tags
    const cleanText = text.replace(/\[B-ROLL:.*?\]/gi, '').replace(/\[ON-SCREEN TEXT:.*?\]/gi, '').trim();
    const ttsText = tonePrompt ? `${tonePrompt}\n\n${cleanText}` : cleanText;

    // UI: Loading state
    const genBtn = card.querySelector('.voice-chunk-gen-btn');
    const playBtn = card.querySelector('.voice-chunk-play-btn');
    const dlBtn = card.querySelector('.voice-chunk-dl-btn');
    const originalText = genBtn.innerHTML;
    genBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังสร้าง...';
    genBtn.disabled = true;

    try {
        let audioBlob;
        if (state.ttsProvider === 'kie') {
            audioBlob = await generateKieTTS(ttsText, voiceId);
        } else if (state.ttsProvider === 'elevenlabs') {
            audioBlob = await generateElevenLabsDirectTTS(ttsText, voiceId);
        } else {
            audioBlob = await generateGeminiTTS(ttsText, voiceId);
        }

        // Store blob on the card and in state
        const audioUrl = URL.createObjectURL(audioBlob);
        card.dataset.audioUrl = audioUrl;
        card.dataset.audioBlob = 'ready';
        studioState.generatedAudio[chunkIndex] = audioUrl;

        // Enable play & download buttons
        playBtn.disabled = false;
        playBtn.style.opacity = '1';
        dlBtn.disabled = false;
        dlBtn.style.opacity = '1';

        genBtn.innerHTML = '<i class="fa-solid fa-check"></i> สำเร็จ';
        genBtn.style.background = 'rgba(34,197,94,0.2)';
        genBtn.style.color = '#4ade80';
        setTimeout(() => {
            genBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> สร้างใหม่';
            genBtn.style.background = '';
            genBtn.style.color = '';
            genBtn.disabled = false;
        }, 2000);

        showToast(`สร้างเสียงท่อน ${chunkIndex + 1} สำเร็จ`, 'success');
        renderExportSummary();
    } catch (err) {
        genBtn.innerHTML = originalText;
        genBtn.disabled = false;
        showToast(`เกิดข้อผิดพลาด: ${err.message}`, 'error');
    }
}

// Play audio for a chunk
function studioPlayChunkVoice(chunkIndex) {
    const chunkCards = els.studioVoiceChunks.querySelectorAll('.voice-chunk-card');
    if (chunkIndex >= chunkCards.length) return;

    const card = chunkCards[chunkIndex];
    const audioUrl = card.dataset.audioUrl;
    if (!audioUrl) return showToast('กรุณาสร้างเสียงก่อน', 'error');

    const playBtn = card.querySelector('.voice-chunk-play-btn');

    // If clicking the same chunk that is currently playing or paused
    if (window._currentTTSAudio && window._currentPlayingChunkIndex === chunkIndex) {
        if (window._currentTTSAudio.paused) {
            window._currentTTSAudio.play().catch(err => showToast('เล่นเสียงไม่สำเร็จ', 'error'));
            playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
            card.classList.add('voice-chunk-playing');
        } else {
            window._currentTTSAudio.pause();
            playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            card.classList.remove('voice-chunk-playing');
        }
        return;
    }

    // Stop any currently playing audio from a different chunk
    if (window._currentTTSAudio) {
        window._currentTTSAudio.pause();
        const oldCard = chunkCards[window._currentPlayingChunkIndex];
        if (oldCard) {
            const oldBtn = oldCard.querySelector('.voice-chunk-play-btn');
            if (oldBtn) oldBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            oldCard.classList.remove('voice-chunk-playing');
        }
        window._currentTTSAudio = null;
    }

    // Start playing the new chunk
    const audio = new Audio(audioUrl);
    window._currentTTSAudio = audio;
    window._currentPlayingChunkIndex = chunkIndex;

    playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
    card.classList.add('voice-chunk-playing');

    audio.addEventListener('ended', () => {
        playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
        card.classList.remove('voice-chunk-playing');
        window._currentTTSAudio = null;
        window._currentPlayingChunkIndex = null;
    });

    audio.play().catch(err => showToast('เล่นเสียงไม่สำเร็จ', 'error'));
}

// Download audio for a chunk
async function studioDownloadChunkVoice(chunkIndex) {
    const chunkCards = els.studioVoiceChunks.querySelectorAll('.voice-chunk-card');
    if (chunkIndex >= chunkCards.length) return;

    const card = chunkCards[chunkIndex];
    const audioUrl = card.dataset.audioUrl;
    if (!audioUrl) return showToast('กรุณาสร้างเสียงก่อน', 'error');

    // Determine extension from blob type
    let ext = 'mp3';
    try {
        const resp = await fetch(audioUrl);
        const blob = await resp.blob();
        if (blob.type.includes('wav') || blob.type.includes('L16') || blob.type.includes('pcm')) ext = 'wav';
        else if (blob.type.includes('mp4') || blob.type.includes('aac')) ext = 'mp4';
    } catch (e) { /* fallback to mp3 */ }

    const title = card.querySelector('.voice-chunk-title')?.textContent || `chunk_${chunkIndex}`;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = `${title.replace(/[^a-zA-Z0-9ก-๛]/g, '_')}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// Generate all voices
async function studioGenerateAllVoices() {
    const chunkCards = els.studioVoiceChunks.querySelectorAll('.voice-chunk-card');
    if (chunkCards.length === 0) return showToast('ไม่มีท่อนเสียงให้สร้าง', 'error');

    const voiceId = els.studioVoiceSelect.value;
    if (!voiceId) return showToast('กรุณาเลือกเสียงก่อน', 'error');

    // Check API key
    if (state.ttsProvider === 'kie' && !state.kieApiKey) {
        return showToast('กรุณาตั้งค่า Kie.ai API Key ใน Settings', 'error');
    }
    if (state.ttsProvider === 'elevenlabs' && !state.elevenLabsApiKey) {
        return showToast('กรุณาตั้งค่า ElevenLabs API Key ใน Settings', 'error');
    }
    if (state.ttsProvider === 'gemini' && !state.apiKey) {
        return showToast('กรุณาตั้งค่า Gemini API Key ใน Settings', 'error');
    }

    const btn = els.studioGenerateAllVoicesBtn;
    btn.disabled = true;
    const total = chunkCards.length;

    // Show progress popup
    const progress = showStudioProgressPopup({
        icon: 'fa-solid fa-microphone',
        stepLabel: 'STEP 3 · สร้างเสียง',
        title: '🎤 AI กำลังสร้างเสียง',
        description: `กำลังสร้างเสียงท่อนที่ 1/${total} กรุณารอสักครู่...`
    });

    for (let i = 0; i < total; i++) {
        progress.update(`กำลังสร้างเสียงท่อนที่ ${i + 1}/${total} กรุณารอสักครู่...`);
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> กำลังสร้าง ${i + 1}/${total}...`;
        await studioGenerateChunkVoice(i);
        // Small delay between chunks
        if (i < total - 1) await new Promise(r => setTimeout(r, 500));
    }

    progress.dismiss();
    btn.innerHTML = '<i class="fa-solid fa-check"></i> สร้างเสียงเสร็จทั้งหมดแล้ว!';
    btn.disabled = false;
    setTimeout(() => {
        btn.innerHTML = '<i class="fa-solid fa-volume-up"></i> สร้างเสียงทั้งหมด (Generate All Voices)';
    }, 3000);
}

// Expose TTS functions globally for inline onclick
window.studioGenerateChunkVoice = studioGenerateChunkVoice;
window.studioPlayChunkVoice = studioPlayChunkVoice;
window.studioDownloadChunkVoice = studioDownloadChunkVoice;

// ===============================================
// --- Studio Progress Popup ---
// ===============================================

/**
 * Show a progress popup for AI Studio steps
 * @param {object} opts - { icon, stepLabel, title, description }
 * @returns {{ update(desc), dismiss() }}
 */
function showStudioProgressPopup({ icon, stepLabel, title, description }) {
    // Remove existing popup if any
    const existing = document.getElementById('studioProgressPopup');
    if (existing) existing.remove();

    const popup = document.createElement('div');
    popup.id = 'studioProgressPopup';
    popup.className = 'idea-confirm-overlay';
    popup.innerHTML = `
        <div class="idea-confirm-box glass-panel" style="max-width: 460px;">
            <div class="idea-confirm-icon" style="background: linear-gradient(135deg, rgba(139,92,246,0.25), rgba(236,72,153,0.15));">
                <i class="${icon}" style="color: #c4b5fd;"></i>
            </div>
            <div style="font-size: 0.78rem; color: var(--text-gray); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; opacity: 0.7;">${stepLabel}</div>
            <h3 style="margin-bottom: 8px;">${title}</h3>
            <p class="idea-confirm-desc" id="studioProgressDesc">${description}</p>
            <div class="idea-confirm-loader">
                <div class="idea-confirm-bar"></div>
            </div>
        </div>
    `;
    document.body.appendChild(popup);

    return {
        update(newDesc) {
            const desc = document.getElementById('studioProgressDesc');
            if (desc) desc.textContent = newDesc;
        },
        dismiss() {
            popup.classList.add('fade-out');
            setTimeout(() => popup.remove(), 500);
        }
    };
}

// ===============================================
// --- AI Provider Abstraction Layer ---
// ===============================================

// Text-only call (Story, Packaging, Assistant)
async function callAI(prompt) {
    if (state.aiProvider === 'openai') {
        return await callOpenAI(prompt);
    } else {
        return await callGemini(prompt);
    }
}

// Multimodal call (Fashion — with images)
async function callAIWithImages(prompt, images) {
    if (state.aiProvider === 'openai') {
        return await callOpenAIWithImages(prompt, images);
    } else {
        return await callGeminiWithImages(prompt, images);
    }
}

// --- Gemini Implementations ---
async function callGemini(prompt) {
    let GoogleGenerativeAI;
    try {
        const module = await import("https://esm.run/@google/generative-ai");
        GoogleGenerativeAI = module.GoogleGenerativeAI;
    } catch (e) {
        throw new Error("ไม่สามารถโหลดเครื่องมือ AI ได้ (อาจถูกบล็อกโดยเครือข่ายบริษัท)");
    }
    const genAI = new GoogleGenerativeAI(state.apiKey);
    const model = genAI.getGenerativeModel({ model: state.modelName, generationConfig: { temperature: 0.7 } });
    const result = await model.generateContent(prompt);
    return (await result.response).text();
}

async function callGeminiWithImages(prompt, images) {
    let GoogleGenerativeAI;
    try {
        const module = await import("https://esm.run/@google/generative-ai");
        GoogleGenerativeAI = module.GoogleGenerativeAI;
    } catch (e) {
        throw new Error("ไม่สามารถโหลดเครื่องมือ AI ได้ (อาจถูกบล็อกโดยเครือข่ายบริษัท)");
    }
    const genAI = new GoogleGenerativeAI(state.apiKey);
    const model = genAI.getGenerativeModel({ model: state.modelName, generationConfig: { temperature: 0.7 } });
    const result = await model.generateContent([prompt, ...images]);
    return (await result.response).text();
}

// --- OpenAI Implementations ---
async function callOpenAI(prompt) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${state.openaiApiKey}`
        },
        body: JSON.stringify({
            model: state.openaiModel,
            max_tokens: 8500,
            temperature: 0.7,
            messages: [
                { role: "user", content: prompt }
            ]
        })
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`OpenAI Error: ${err.error?.message || res.statusText}`);
    }
    const data = await res.json();
    return data.choices[0].message.content;
}

async function callOpenAIWithImages(prompt, images) {
    // Build multimodal content array for OpenAI Vision
    const content = [{ type: "text", text: prompt }];
    for (const img of images) {
        content.push({
            type: "image_url",
            image_url: {
                url: `data:${img.inlineData.mimeType};base64,${img.inlineData.data}`
            }
        });
    }
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${state.openaiApiKey}`
        },
        body: JSON.stringify({
            model: state.openaiModel,
            max_tokens: 8500,
            temperature: 0.7,
            messages: [
                { role: "user", content: content }
            ]
        })
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`OpenAI Error: ${err.error?.message || res.statusText}`);
    }
    const data = await res.json();
    return data.choices[0].message.content;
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

// --- AI Generation Logic ---
async function generatePrompts() {
    if (!getActiveApiKey()) return showToast("กรุณาตั้งค่า API Key ก่อน", "error") || (els.settingsModal.style.display = "block");
    if (!state.productImage || !state.modelImage) return showToast("กรุณาอัปโหลดรูปให้ครบ", "error");

    setLoading(true);
    els.resultsSection.hidden = true;

    try {
        const productContext = els.productContext.value.trim(), sceneContext = els.sceneContext.value.trim();
        const selectedPose = els.poseSelect.value;

        let poseInstruction = "";
        if (selectedPose !== "Random") {
            poseInstruction = `\nIMPORTANT: User selected specific pose. You MUST use [${selectedPose}] from your DYNAMIC POSE SYSTEM. Ignore randomization.`;
        }

        let contextText = `\nPRODUCT: ${productContext}\nSCENE: ${sceneContext}${poseInstruction}`;

        const prompt = `${els.personaInput.value}\n${contextText}\nGenerate ONE detailed English image prompt in JSON: {"image_prompt": "..."}`;
        const images = [
            { inlineData: { data: state.productImage.base64, mimeType: state.productImage.mimeType } },
            { inlineData: { data: state.modelImage.base64, mimeType: state.modelImage.mimeType } }
        ];

        const rawText = await callAIWithImages(prompt, images);
        const data = JSON.parse(rawText.replace(/```json|```/g, '').trim());

        // Check selected persona to determine which video prompts to output
        const selectedPersona = els.personaSelect.value;
        const isUGC = selectedPersona && selectedPersona.toLowerCase().includes("ugc");

        let extractedPrompt = data.image_prompt;
        if (typeof extractedPrompt === 'object' && extractedPrompt !== null) {
            extractedPrompt = JSON.stringify(extractedPrompt, null, 2);
        }
        els.resultImage.value = extractedPrompt || '';
        if (isUGC) {
            els.resultVideoWalk.value = UGC_VIDEO_PROMPT_STATIC.trim();
            els.resultVideoZoom.value = UGC_VIDEO_PROMPT_ZOOM.trim();
            // Update UI Labels for UGC
            document.querySelector('#resultsSection .result-card:nth-child(2) h3').innerHTML = 'Video Prompt 1: ยืนนิ่งหน้ากระจก (Camera Focus)';
            document.querySelector('#resultsSection .result-card:nth-child(3) h3').innerHTML = 'Video Prompt 2: ซูมรายละเอียด (Detail Reveal)';
        } else {
            els.resultVideoWalk.value = VIDEO_PROMPT_WALK.trim();
            els.resultVideoZoom.value = VIDEO_PROMPT_ZOOM.trim();
            // Reset UI Labels for Master Role
            document.querySelector('#resultsSection .result-card:nth-child(2) h3').innerHTML = 'Video Prompt 1: มุมกล้องเดิน (Camera Walk)';
            document.querySelector('#resultsSection .result-card:nth-child(3) h3').innerHTML = 'Video Prompt 2: ซูมสินค้า (Product Zoom)';
        }

        els.resultsSection.hidden = false;
        els.resultsSection.scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
        showToast("ข้อผิดพลาด: " + e.message, "error");
    } finally {
        setLoading(false, els.generateBtn);
    }
}

async function generateStoryPrompts(topicOverride) {
    if (!getActiveApiKey()) return showToast("กรุณาตั้งค่า API Key ก่อน", "error") || (els.settingsModal.style.display = "block");

    const topic = topicOverride || els.storyTopic.value.trim();
    if (!topic) return showToast("กรุณาระบุหัวข้อหรือโครงเรื่อง", "error");

    // Set topic title for banner (use stored title from idea card or raw input)
    if (!state.lastStoryTopicTitle) {
        state.lastStoryTopicTitle = topic.split('\n')[0].trim();
    }

    setLoading(true, els.generateStoryBtn);
    els.storyResultsSection.hidden = true;

    try {
        // Map minutes to character ranges (~500 chars/min for Thai speech)
        const LENGTH_MAP = {
            '5-8': { min: 2500, max: 4000, label: '5-8 นาที' },
            '8-10': { min: 4000, max: 5000, label: '8-10 นาที' },
            '10-13': { min: 5000, max: 6500, label: '10-13 นาที' },
            '13-16': { min: 6500, max: 8000, label: '13-16 นาที' },
            '16-20': { min: 8000, max: 10000, label: '16-20 นาที' },
            '20-30': { min: 12000, max: 15000, label: '20-30 นาที' }
        };

        let lengthInstruction;
        const selectedLen = els.storyLengthSelect.value;
        if (selectedLen === 'custom') {
            const customLen = els.storyLengthCustomInput.value.trim();
            lengthInstruction = customLen ? `ความยาวที่ต้องการ: ${customLen}` : "ความยาวที่ต้องการ: ไม่ระบุความยาวที่แน่นอน";
        } else if (LENGTH_MAP[selectedLen]) {
            const len = LENGTH_MAP[selectedLen];
            lengthInstruction = `ความยาวที่ต้องการ: ${len.label} (ประมาณ ${len.min.toLocaleString()}-${len.max.toLocaleString()} ตัวอักษร คำนวณจากอัตราการพูดภาษาไทยปกติ ~500 ตัวอักษร/นาที รวมจังหวะหยุดหายใจ)`;
        } else {
            lengthInstruction = "ความยาวที่ต้องการ: ไม่ระบุ";
        }

        let expansionRule = "";
        if (selectedLen !== 'custom' && selectedLen !== '') {
            expansionRule = `\n\nข้อควรระวังสำคัญ!! เพื่อให้ได้ความยาวตามที่กำหนด ${lengthInstruction}: หากหัวข้อมีประเด็นน้อย คุณ **ต้อง** ขยายความแต่ละประเด็นให้ลึกที่สุด โดยใส่ "กรณีศึกษา (Case Studies)", "การยกตัวอย่างสถานการณ์จริง (Real-life examples)", "วิธีการนำไปใช้แบบ Step-by-step", หรือ "การเล่าเรื่องเปรียบเปรย (Storytelling)" ลงไปในเนื้อหาด้วย เพื่อให้จำนวนตัวอักษรถึงเป้าหมายที่กำหนด`;
        }

        // Safety lock: force creator mode while automation is disabled
        if (state.storyMode !== 'creator') state.storyMode = 'creator';

        if (state.storyMode === 'creator') {
            // --- CREATOR MODE: Free text output ---
            const prompt = `${els.storyPersonaInput.value}

หัวข้อ / โครงเรื่อง:
${topic}

ข้อกำหนดเพิ่มเติม:
${lengthInstruction}${expansionRule}

กรุณาเขียนเนื้อหาสคริปต์เต็มตามหัวข้อและบทบาทที่กำหนด ตอบเป็นข้อความล้วนเท่านั้น ห้ามใช้ JSON ห้ามใช้ markdown`;

            const textOutput_raw = await callAI(prompt);
            let textOutput = textOutput_raw;
            // Strip any markdown formatting
            textOutput = textOutput.replace(/```[a-z]*\s*/gi, '').replace(/```\s*/gi, '').trim();

            state.storyResultData = textOutput;
            state.contentModel = null;
            state.storyVersion++;
            state.lastStoryTopic = topic;
            els.resultStoryText.value = textOutput;
            els.resultStoryJson.textContent = '';
            applyStoryModeUI();

        } else {
            // --- AUTOMATION MODE: Structured JSON output ---
            const prompt = `${els.storyPersonaInput.value}

หัวข้อ / โครงเรื่อง:
${topic}

ข้อกำหนดเพิ่มเติม:
${lengthInstruction}${expansionRule}

คุณต้องตอบกลับเป็น valid JSON เท่านั้น ห้ามมี markdown ห้ามมีคำอธิบาย ห้ามมีข้อความใดๆ นอก JSON
ใช้ schema structure นี้เท่านั้น:
{
  "meta": { "topic": "", "length_target": "", "tone": "" },
  "thumbnail_hooks": [],
  "hook_section": { "opening_line": "", "pain_trigger": "", "open_loop": "" },
  "main_content": { "sections": [] },
  "closing_section": { "final_statement": "", "cta": "" }
}

}

กฎสำคัญ:
- "pain_trigger" ใน hook_section ต้องเขียนระบุ "ปัญหาหรือจุดเจ็บปวด (Pain Point)" ของกลุ่มเป้าหมายให้ชัดเจนและขยี้ให้สุด
- ใน "main_content" หรือ "closing_section" ต้องมีบรรทัดที่เป็น "Punchline" (หมัดฮุก/บทสรุปที่กระแทกใจ/ทางแก้ปัญหาที่ว้าว) อย่างชัดเจนเพื่อให้ทีม Packaging เอาไปทำเป็นพาดหัวคลิปได้
- กรุณาเติมข้อมูลใน schema ให้ครบถ้วนและสมบูรณ์ตามหัวข้อและบทบาทที่กำหนด`;

            const textOutput_raw2 = await callAI(prompt);
            let textOutput = textOutput_raw2;
            textOutput = textOutput.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
            let prettyJson = textOutput;
            try {
                const parsed = JSON.parse(textOutput);
                prettyJson = JSON.stringify(parsed, null, 2);
                state.storyResultData = prettyJson;
                state.contentModel = parsed;
                state.storyVersion++;
                els.resultStoryText.value = renderTextFromJSON(parsed);
                els.resultStoryJson.innerHTML = syntaxHighlightJson(prettyJson);
            } catch {
                state.storyResultData = textOutput;
                state.contentModel = null;
                els.resultStoryText.value = textOutput;
                els.resultStoryJson.textContent = textOutput;
                showToast("⚠️ LLM ส่ง output ที่ไม่ใช่ valid JSON — แสดงผลดิบ", "error");
            }
            applyStoryModeUI();
        }

        els.storyResultsSection.hidden = false;

        // Show topic title banner
        const banner = document.getElementById('storyTopicBanner');
        const bannerText = document.getElementById('storyTopicBannerText');
        if (banner && bannerText && state.lastStoryTopicTitle) {
            bannerText.textContent = state.lastStoryTopicTitle;
            banner.style.display = 'flex';
        } else if (banner) {
            banner.style.display = 'none';
        }
        els.storyResultsSection.scrollIntoView({ behavior: 'smooth' });

        // Auto-hide idea cards after story is generated
        if (els.ideaCardsSection) {
            els.ideaCardsSection.style.display = 'none';
        }

        // Show Generate Packaging button if persona has linked Packaging Persona
        showStoryPkgButton();
    } catch (e) {
        showToast("ข้อผิดพลาด: " + e.message, "error");
    } finally {
        setLoading(false, els.generateStoryBtn);
        // Restore button label for linked persona
        const selectedName = els.storyPersonaSelect.value;
        const persona = state.storyPersonas[selectedName];
        if (persona) updateStoryButtonLabel(persona);
    }
}

function setLoading(isLoading, btn = els.generateBtn) {
    btn.disabled = isLoading;
    if (btn === els.generateBtn) {
        btn.innerHTML = isLoading ? '<i class="fa-solid fa-spinner fa-spin"></i> กำลังประมวลผล...' : '<i class="fa-solid fa-bolt"></i> สร้าง Prompt (Generate)';
    } else if (btn === els.generateStoryBtn) {
        if (isLoading) {
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังสร้างเนื้อหา...';
        } else {
            // Restore correct label based on linked persona
            const selectedName = els.storyPersonaSelect.value;
            const persona = state.storyPersonas[selectedName];
            if (persona) {
                updateStoryButtonLabel(persona);
            } else {
                btn.innerHTML = '<i class="fa-solid fa-bolt"></i> สร้างเนื้อหา (Generate Story)';
            }
        }
    } else {
        btn.innerHTML = isLoading ? '<i class="fa-solid fa-spinner fa-spin"></i> กำลังประมวลผล...' : btn.dataset.originalLabel || '';
    }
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
window.copyToClipboard = copyToClipboard;

// --- Apply Story Mode UI Visibility ---
function applyStoryModeUI() {
    const isCreator = state.storyMode === 'creator';
    // Toggle automation-only buttons
    document.querySelectorAll('.automation-only-btn').forEach(el => {
        el.style.display = isCreator ? 'none' : '';
    });
    // Toggle result view tabs (Text/JSON)
    if (els.storyResultTabsWrap) {
        els.storyResultTabsWrap.style.display = isCreator ? 'none' : '';
    }
    // In creator mode, always show text view and hide json view
    if (isCreator) {
        els.storyTextView.style.display = 'block';
        els.storyJsonView.style.display = 'none';
        state.storyActiveView = 'text';
    }
}

// --- Render Text Script from JSON ---
function renderTextFromJSON(data) {
    const lines = [];

    // Meta
    if (data.meta) {
        if (data.meta.topic) lines.push(`🎯 หัวข้อ: ${data.meta.topic}`);
        if (data.meta.length_target) lines.push(`⏱️ ความยาว: ${data.meta.length_target}`);
        if (data.meta.tone) lines.push(`🎭 โทน: ${data.meta.tone}`);
        lines.push('');
    }

    // [ON-SCREEN TEXT]
    lines.push('[ON-SCREEN TEXT]');
    lines.push('');

    // Section On-Screen Headers
    if (data.main_content && data.main_content.sections && data.main_content.sections.length > 0) {
        lines.push('Section On-Screen Text:');
        data.main_content.sections.forEach((section, i) => {
            if (typeof section === 'object') {
                const title = section.section_title || section.title || section.heading || '';
                if (title) lines.push(`ข้อที่ ${i + 1}: ${title}`);
            }
        });
        lines.push('');
        lines.push('─'.repeat(32));
        lines.push('');
    }

    // [HOOK]
    if (data.hook_section) {
        lines.push('[HOOK]');
        lines.push('');
        const hookParts = [];
        if (data.hook_section.opening_line) hookParts.push(data.hook_section.opening_line);
        if (data.hook_section.pain_trigger) hookParts.push(data.hook_section.pain_trigger);
        if (data.hook_section.open_loop) hookParts.push(data.hook_section.open_loop);
        lines.push(hookParts.join('\n\n'));
        lines.push('');
    }

    // [MAIN CONTENT]
    if (data.main_content && data.main_content.sections) {
        lines.push('[MAIN CONTENT]');
        lines.push('');
        data.main_content.sections.forEach((section, i) => {
            if (typeof section === 'string') {
                lines.push(section);
            } else if (typeof section === 'object') {
                // Identify which key is the title
                const titleKeys = ['section_title', 'title', 'heading'];
                const titleKey = titleKeys.find(k => section[k]);
                const title = titleKey ? section[titleKey] : '';
                if (title) {
                    lines.push(`ข้อที่ ${i + 1}: ${title}`);
                    lines.push('');
                }
                // Render ALL other string/array fields as content (auto-detect)
                Object.keys(section).forEach(key => {
                    if (titleKeys.includes(key)) return; // skip title
                    if (key === 'key_message') return; // handle separately
                    const val = section[key];
                    if (Array.isArray(val)) {
                        val.forEach(item => {
                            if (typeof item === 'string') lines.push(item);
                            else lines.push(JSON.stringify(item));
                        });
                    } else if (typeof val === 'string' && val.trim()) {
                        lines.push(val);
                    }
                });
                if (section.key_message) lines.push(`📌 Key: ${section.key_message}`);
            }
            lines.push('');
            lines.push('─'.repeat(32));
            lines.push('');
        });
    }

    // [CLOSING]
    if (data.closing_section) {
        lines.push('[CLOSING]');
        lines.push('');
        if (data.closing_section.final_statement) lines.push(data.closing_section.final_statement);
        if (data.closing_section.cta) lines.push(`\n${data.closing_section.cta}`);
    }

    return lines.join('\n');
}

// --- JSON Syntax Highlighting ---
function syntaxHighlightJson(json) {
    return json.replace(/(&|<|>)/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]))
        .replace(/("(\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?/g, (match, str, _, colon) => {
            if (colon) {
                return `<span class="json-key">${str}</span>${colon}`;
            }
            return `<span class="json-string">${str}</span>`;
        })
        .replace(/\b(-?\d+(\.\d+)?([eE][+-]?\d+)?)\b/g, '<span class="json-number">$1</span>')
        .replace(/\b(true|false)\b/g, '<span class="json-boolean">$1</span>')
        .replace(/\bnull\b/g, '<span class="json-null">null</span>');
}

// --- Story Result Copy (copies from active view) ---
function copyStoryResult() {
    let text;
    if (state.storyActiveView === 'json') {
        text = state.storyResultData || els.resultStoryJson.textContent;
    } else {
        text = els.resultStoryText.value;
    }
    navigator.clipboard.writeText(text).then(() => showToast("คัดลอกเรียบร้อย", "success"));
}
window.copyStoryResult = copyStoryResult;

// --- Copy Fullscreen Story ---
function copyStoryFullscreen() {
    const textarea = document.getElementById('fullscreenTextarea');
    if (!textarea || !textarea.value) {
        return showToast("ไม่มีผลลัพธ์ให้คัดลอก", "error");
    }

    navigator.clipboard.writeText(textarea.value).then(() => {
        const btn = document.getElementById('fullscreenCopyBtn');
        if (btn) {
            btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
            setTimeout(() => {
                btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy All';
            }, 2000);
        }
        showToast("คัดลอกทั้งหมดแล้ว", "success");
    }).catch(err => {
        showToast("เกิดข้อผิดพลาดในการคัดลอก", "error");
    });
}

// --- Copy Full Script (Voice Ready) ---
function copyStoryVoiceReady() {
    if (!state.contentModel) return showToast("ยังไม่มีเนื้อหา — กรุณา Generate ก่อน", "error");
    const data = state.contentModel;
    const lines = [];

    // [HOOK]
    if (data.hook_section) {
        lines.push('[HOOK]');
        lines.push('');
        if (data.hook_section.opening_line) lines.push(data.hook_section.opening_line);
        if (data.hook_section.pain_trigger) lines.push(data.hook_section.pain_trigger);
        if (data.hook_section.open_loop) lines.push(data.hook_section.open_loop);
        lines.push('');
    }

    // [MAIN CONTENT]
    if (data.main_content && data.main_content.sections) {
        lines.push('[MAIN CONTENT]');
        lines.push('');
        data.main_content.sections.forEach((section, i) => {
            if (typeof section === 'string') {
                lines.push(section);
            } else if (typeof section === 'object') {
                const titleKeys = ['section_title', 'title', 'heading'];
                const titleKey = titleKeys.find(k => section[k]);
                const title = titleKey ? section[titleKey] : '';
                if (title) lines.push(`ข้อที่ ${i + 1}: ${title}`);
                lines.push('');
                // Auto-detect all content fields
                Object.keys(section).forEach(key => {
                    if (titleKeys.includes(key)) return;
                    if (key === 'key_message') return;
                    const val = section[key];
                    if (Array.isArray(val)) {
                        val.forEach(item => {
                            if (typeof item === 'string') lines.push(item);
                        });
                    } else if (typeof val === 'string' && val.trim()) {
                        lines.push(val);
                    }
                });
            }
            lines.push('');
        });
    }

    // [CLOSING]
    if (data.closing_section) {
        lines.push('[CLOSING]');
        lines.push('');
        if (data.closing_section.final_statement) lines.push(data.closing_section.final_statement);
        if (data.closing_section.cta) lines.push(data.closing_section.cta);
    }

    const text = lines.join('\n').trim();
    navigator.clipboard.writeText(text).then(() => showToast("คัดลอก Voice Ready Script เรียบร้อย", "success"));
}
window.copyStoryVoiceReady = copyStoryVoiceReady;

// --- Copy On-Screen Text Only ---
function copyOnScreenText() {
    if (!state.contentModel) return showToast("ยังไม่มีเนื้อหา — กรุณา Generate ก่อน", "error");
    const data = state.contentModel;
    const lines = [];

    // Thumbnail Text Options
    if (data.thumbnail_hooks && data.thumbnail_hooks.length > 0) {
        lines.push('Thumbnail Text Options:');
        data.thumbnail_hooks.forEach((hook, i) => {
            lines.push(`Option ${i + 1}:`);
            if (typeof hook === 'object' && hook !== null) {
                if (hook.line_1) lines.push(hook.line_1);
                if (hook.line_2) lines.push(hook.line_2);
                if (hook.line_3) lines.push(hook.line_3);
            } else {
                lines.push(String(hook));
            }
            lines.push('');
        });
        lines.push('────────────────────────────────');
        lines.push('');
    }

    // Section On-Screen Text
    if (data.main_content && data.main_content.sections && data.main_content.sections.length > 0) {
        lines.push('Section On-Screen Text:');
        data.main_content.sections.forEach((section, i) => {
            if (typeof section === 'object') {
                const title = section.section_title || section.title || section.heading || '';
                if (title) lines.push(`ข้อที่ ${i + 1}: ${title}`);
            }
        });
    }

    const text = lines.join('\n').trim();
    navigator.clipboard.writeText(text).then(() => showToast("คัดลอก On-Screen Text เรียบร้อย", "success"));
}
window.copyOnScreenText = copyOnScreenText;

// --- JSON Editor (Story Only) ---
const REQUIRED_CONTENT_MODEL_KEYS = ['meta', 'thumbnail_hooks', 'hook_section', 'main_content', 'closing_section'];

function openJsonEditor() {
    if (!state.contentModel) {
        showToast("ยังไม่มี contentModel — กรุณา Generate ก่อน", "error");
        return;
    }
    els.jsonEditorError.style.display = 'none';
    els.jsonEditorTextarea.value = JSON.stringify(state.contentModel, null, 2);
    els.jsonEditorModal.style.display = 'block';
}
window.openJsonEditor = openJsonEditor;

function closeJsonEditor() {
    els.jsonEditorModal.style.display = 'none';
    els.jsonEditorError.style.display = 'none';
}
window.closeJsonEditor = closeJsonEditor;

function saveJsonEdits() {
    const raw = els.jsonEditorTextarea.value.trim();
    let parsed;

    // Step 1: Validate JSON format
    try {
        parsed = JSON.parse(raw);
    } catch (e) {
        els.jsonEditorError.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> <strong>JSON ไม่ถูกต้อง:</strong> ${e.message}`;
        els.jsonEditorError.style.display = 'block';
        return;
    }

    // Step 2: Validate required keys
    const missingKeys = REQUIRED_CONTENT_MODEL_KEYS.filter(key => !(key in parsed));
    if (missingKeys.length > 0) {
        els.jsonEditorError.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> <strong>ขาด required keys:</strong><ul>${missingKeys.map(k => `<li><code>${k}</code></li>`).join('')}</ul>`;
        els.jsonEditorError.style.display = 'block';
        return;
    }

    // Step 3: Update contentModel and re-render
    state.contentModel = parsed;
    const prettyJson = JSON.stringify(parsed, null, 2);
    state.storyResultData = prettyJson;

    // Re-render both views from contentModel
    els.resultStoryText.value = renderTextFromJSON(parsed);
    els.resultStoryJson.innerHTML = syntaxHighlightJson(prettyJson);

    closeJsonEditor();
    showToast("บันทึกและ render ใหม่เรียบร้อย ✔️", "success");
}
window.saveJsonEdits = saveJsonEdits;

document.addEventListener('DOMContentLoaded', init);

// --- Packaging Engine ---
const LEONARDO_TEMPLATE = {
    engine: "Leonardo",
    image_prompt: "Ultra realistic portrait of a dominant middle-aged man, sharp jawline, intense cold eyes, dramatic cinematic side lighting, dark emerald and black background, high contrast, 85mm lens look, ultra detailed skin texture, 4k resolution, YouTube thumbnail composition",
    negative_prompt: "blurry, cartoon, anime, soft lighting, smiling, oversaturated, low quality",
    design_layout_note: "Place subject on right side. Leave left side dark for 3-line bold text. Use red accent highlight."
};

// --- Packaging Output Schema (Backend Constant — NOT Editable) ---
const PACKAGING_OUTPUT_SCHEMA = `[STRICT OUTPUT FORMAT — DO NOT MODIFY]

Return ONLY valid JSON in this structure:

{
  "video_packaging": {
    "title_options": [],
    "best_title_recommendation": "",
    "thumbnail_text_options": [],
    "description": {
      "hook_paragraph": "",
      "value_summary": "",
      "engagement_prompt": "",
      "hashtags": []
    },
    "pinned_comment_options": [],
    "shorts_hook_lines": [],
    "one_minute_short_script": "",
    "native_ai_image_prompt": "",
    "visual_storyboard_guide": []
  },
  "voice_recommendation": {
    "elevenlabs": {
      "model": "",
      "voiceName": "",
      "stability": 0.0,
      "clarity": 0.0,
      "style_exaggeration": 0.0,
      "speed": 1.0,
      "speaker_boost": false,
      "tone_direction": ""
    },
    "gemini_tts": {
      "voiceName": "",
      "tone_direction": ""
    }
  }
}

Thumbnail rules:
- Exactly 3 lines per option
- Each line 2–5 words
- Structured as:
  {
    "line_1": "",
    "line_2": "",
    "line_3": ""
  }

Voice rules:
- elevenlabs.model: suggest the best ElevenLabs model (e.g. "Eleven v3" for highly expressive/conversational/Thai, "Eleven Multilingual v2" for rich voiceovers, or "Eleven Flash v2.5" for low latency).
- elevenlabs.voiceName: suggest an ElevenLabs voice name. **CRITICAL:** You MUST strongly analyze the actual Story content's specific mood, topic, and narrative style to suggest an appropriate voice, rather than just rigidly following the Strategy. The voice must fit the specific vibe of the story.
- elevenlabs.stability: 0.0–1.0 (higher = more stable/consistent)
- elevenlabs.clarity: 0.0–1.0 (higher = cleaner audio)
- elevenlabs.style_exaggeration: 0.0–1.0 (higher = more dramatic)
- elevenlabs.speed: 0.5–2.0 (decimal, 1.0 is default/normal speed)
- elevenlabs.speaker_boost: true or false
- elevenlabs.tone_direction: short description of the recommended speaking style (must be tailored to the story's actual content and vibe)
- gemini_tts.voiceName: suggest a Gemini TTS voice name (e.g. Journey, Aoede, Puck, Charon, Kore, Fenrir) base on the story's actual vibe.
- gemini_tts.tone_direction: short description of the recommended speaking style (must be tailored to the story's actual content and vibe)

Storyboard rules:
- Format "visual_storyboard_guide" as an array of objects
- Each object must contain:
  {
    "content_section": "...",
    "cue": "...",
    "ai_image_prompt": "..."
  }
- **CRITICAL B-ROLL TIMING (cue):** The "cue" text MUST NEVER be the very first words of the "content_section". It must be a phrase from the MIDDLE or near the END of the sentence. This allows the primary subject (DNA Cover) to be visible first before the B-roll appears. (e.g. if content is "คน 99% ถูกล้างสมองมาตั้งแต่เด็กว่าการเป็นคนดีคือการยอมคน", the cue should be "การเป็นคนดีคือการยอมคน", NOT "คน 99%").
- **CRITICAL IMAGE STYLE (ai_image_prompt):** The image prompt MUST be metaphorical, symbolic, or atmospheric (Cinematic). DO NOT use literal, obvious imagery. (e.g. instead of literally showing "a person walking", show "A single sharp footprint in the mud under heavy rain, cinematic lighting"). The goal is to evoke emotion and high production value, not just illustrate the words literally. Limit to 1 B-roll image per major scene/concept to avoid clutter.

Generate:
- 5 title options (พยายามดึงจุด Pain Point และ Punchline จากเนื้อหามาตั้งชื่อให้ดึงดูดที่สุด)
- 5 thumbnail options
- 3 pinned comment options
- 5 shorts hook lines (เน้นขยี้ Pain Point ให้คนหยุดดู)
- 1 one_minute_short_script (IMPORTANT: Do NOT copy/paste from the original script. You MUST analyze the core pain points, key insights, and most compelling moments from the full content, then CREATE A COMPLETELY NEW 1-minute short script that captures the essence and hooks viewers. Must be raw spoken dialogue optimized for TTS. MUST use frequent line breaks/paragraphs for dramatic pauses to optimize for TTS engines like ElevenLabs. Use ellipses '...' sparingly only for mid-sentence dramatic pauses. Do NOT write as a single continuous paragraph. No speaker labels or visual text)
- 1 voice_recommendation

No explanation.
JSON only.`;

function setupPackagingModeEvents() {
    els.packagingModeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const mode = e.currentTarget.dataset.mode;
            state.packagingSourceMode = mode;
            els.packagingModeBtns.forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');

            applyPackagingModeUI();
        });
    });
}

function applyPackagingModeUI() {
    if (state.packagingSourceMode === 'custom_text') {
        els.packagingCustomInputView.style.display = 'flex';
        // Hide stale warning when in custom mode
        els.packagingStaleWarning.style.display = 'none';
        els.packagingSnapshotBar.style.display = 'none';
    } else {
        els.packagingCustomInputView.style.display = 'none';
        els.packagingSnapshotBar.style.display = 'flex';
        updatePackagingStaleState();
    }
}

function updatePackagingStaleState() {
    if (state.packagingSourceMode === 'custom_text') return;

    if (state.packagingModel && state.storyVersion !== state.packagingSnapshotVersion) {
        els.packagingStaleWarning.style.display = 'flex';
    } else {
        els.packagingStaleWarning.style.display = 'none';
    }
}

function openPackagingFullscreen() {
    if (!els.packagingCustomText) return;
    els.expandModalTitle.innerHTML = '<i class="fa-solid fa-file-pen"></i> เขียนเนื้อหา/สคริปต์ (Custom Script)';
    els.expandModalTextarea.value = els.packagingCustomText.value;
    els.expandModalTextarea.placeholder = els.packagingCustomText.placeholder;
    els.expandModal.style.display = 'block';

    // Store reference so we know where to save back
    state.currentExpandSource = els.packagingCustomText;
}
window.openPackagingFullscreen = openPackagingFullscreen;

async function generatePackaging() {
    if (!getActiveApiKey()) return showToast("กรุณาตั้งค่า API Key ก่อน", "error") || (els.settingsModal.style.display = "block");

    // Determine the source mode
    const sourceMode = state.packagingSourceMode || 'from_story';

    // Validation based on source mode
    if (sourceMode === 'custom_text') {
        if (!els.packagingCustomText.value || !els.packagingCustomText.value.trim()) {
            return showToast("กรุณางวางสคริปต์ลงในช่อง Custom Script ก่อนกด Generate", "error");
        }
    } else {
        // Dual-mode validation for 'from_story'
        if (state.storyMode === 'creator') {
            if (!state.storyResultData || !state.storyResultData.trim()) return showToast("กรุณา Generate Story ก่อน หรือเลือกโหมด 'วางสคริปต์เอง'", "error");
        } else {
            if (!state.contentModel) return showToast("กรุณา Generate Story ก่อน หรือเลือกโหมด 'วางสคริปต์เอง'", "error");
        }
    }

    // Get selected persona
    const persona = state.packagingPersonas[state.selectedPkgPersonaIndex];
    if (!persona) return showToast("กรุณาเลือก Packaging Persona ก่อน", "error");

    // Process Snapshot & Validation if coming from Story
    if (sourceMode === 'from_story') {
        if (state.storyMode === 'creator') {
            state.packagingInputSnapshot = state.storyResultData;
        } else {
            state.packagingInputSnapshot = JSON.parse(JSON.stringify(state.contentModel));
        }
        state.packagingSnapshotVersion = state.storyVersion;
    }

    const topicName = (sourceMode === 'custom_text')
        ? "Custom Script Input"
        : ((state.storyMode === 'creator')
            ? (state.lastStoryTopicTitle || els.storyTopic.value.trim().split('\n')[0] || "Creator Story")
            : ((state.packagingInputSnapshot && state.packagingInputSnapshot.meta && state.packagingInputSnapshot.meta.topic) || "Unknown Topic"));

    setPackagingLoading(true);
    els.packagingResultsSection.hidden = true;
    els.packagingStaleWarning.style.display = 'none';

    try {

        // Include voiceStyleDNA guidance if available
        const voiceGuidance = (persona.voiceStyleDNA && persona.voiceStyleDNA.trim())
            ? `\n\nVoice Style DNA (guidance for voice_recommendation):\n${persona.voiceStyleDNA.trim()}`
            : '';

        // Build content block based on mode
        let contentBlock = "";
        if (sourceMode === 'custom_text') {
            contentBlock = els.packagingCustomText.value.trim();
        } else {
            contentBlock = (state.storyMode === 'creator')
                ? state.packagingInputSnapshot
                : JSON.stringify(state.packagingInputSnapshot, null, 2);
        }

        // Hardcode Packaging to always use structured output
        // (Removing freetext mode from backend logic since UI removed it)
        const currentPkgMode = 'structured';

        let prompt = "";

        if (currentPkgMode === 'structured') {
            // Check if Visual DNA fields are empty (need AI recommendation)
            const hasImageDNA = persona.imageStyleDNA && persona.imageStyleDNA.trim();
            const hasNegativeDNA = persona.negativePromptDNA && persona.negativePromptDNA.trim();
            const hasLayoutDNA = persona.layoutDNA && persona.layoutDNA.trim();
            const needsVisualRecommendation = !hasImageDNA || !hasNegativeDNA || !hasLayoutDNA;

            // Build schema — conditionally add thumbnail_image_system for AI recommendation
            let extraSchema = '';
            if (needsVisualRecommendation) {
                extraSchema = `

[ADDITIONAL: THUMBNAIL IMAGE RECOMMENDATION]
เนื่องจากผู้ใช้ไม่ได้กำหนด Visual DNA ไว้ คุณต้องวิเคราะห์เนื้อหา Story ข้างล่างอย่างละเอียด แล้วแนะนำสไตล์ภาพ Thumbnail ที่เหมาะสมที่สุด
ให้เพิ่ม field "thumbnail_image_system" ใน JSON output ด้วย:

"thumbnail_image_system": {
  "image_prompt": "(English) Ultra detailed image generation prompt ที่เหมาะกับโทนของเนื้อหา — ระบุ subject, lighting, mood, color palette, composition ให้ครบ",
  "negative_prompt": "(English) สิ่งที่ไม่ต้องการในภาพ เช่น blurry, cartoon, low quality ฯลฯ",
  "design_layout_note": "(English) คำแนะนำการจัดวาง text overlay บน thumbnail เช่น ตำแหน่ง subject, พื้นที่ว่างสำหรับข้อความ, สีเน้น"
}

กฎสำคัญ:
- วิเคราะห์จากเนื้อหาจริง ห้ามสุ่ม — ถ้าเรื่องเป็นแนวดาร์ก ให้ภาพโทนมืด, ถ้าเรื่องแนวสดใสให้ภาพสว่าง
- image_prompt ต้องเป็นภาษาอังกฤษเสมอ เพื่อใช้กับ AI Image Generator`;
            }

            // Combine: editableStrategy + locked PACKAGING_OUTPUT_SCHEMA (backend constant)
            const systemPrompt = persona.editableStrategy + "\n\n" + PACKAGING_OUTPUT_SCHEMA;
            prompt = `${systemPrompt}${voiceGuidance}${extraSchema}

จากเนื้อหา (contentModel) ต่อไปนี้:
${contentBlock}

กรุณาสร้าง Video Packaging สำหรับเนื้อหานี้ ตาม strategy และ output contract ด้านบน`;

            const textOutput_pkg = await callAI(prompt);
            let textOutput = textOutput_pkg.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();

            let videoPackaging;
            let voiceRecommendation = null;
            let aiImageRecommendation = null;
            try {
                const parsed = JSON.parse(textOutput);
                videoPackaging = parsed.video_packaging || parsed;
                voiceRecommendation = parsed.voice_recommendation || null;
                aiImageRecommendation = parsed.thumbnail_image_system || null;
            } catch {
                throw new Error("LLM ส่ง output ที่ไม่ใช่ valid JSON");
            }

            // Build full packaging model — use user DNA if available, else AI recommendation, else hardcoded fallback
            const personaImagePrompt = hasImageDNA
                ? persona.imageStyleDNA.trim()
                : (aiImageRecommendation?.image_prompt || LEONARDO_TEMPLATE.image_prompt);
            const personaNegativePrompt = hasNegativeDNA
                ? persona.negativePromptDNA.trim()
                : (aiImageRecommendation?.negative_prompt || LEONARDO_TEMPLATE.negative_prompt);
            const personaLayoutNote = hasLayoutDNA
                ? persona.layoutDNA.trim()
                : (aiImageRecommendation?.design_layout_note || LEONARDO_TEMPLATE.design_layout_note);

            state.packagingModel = {
                type: 'structured',
                video_packaging: videoPackaging,
                thumbnail_image_system: {
                    engine: LEONARDO_TEMPLATE.engine,
                    image_prompt: personaImagePrompt,
                    negative_prompt: personaNegativePrompt,
                    design_layout_note: personaLayoutNote,
                    ai_recommended: needsVisualRecommendation && !!aiImageRecommendation
                },
                voice_recommendation: voiceRecommendation
            };
        } else {
            // Free Text Mode
            // Do not include PACKAGING_OUTPUT_SCHEMA. Instruct AI to return raw text.
            prompt = `[SYSTEM INSTRUCTIONS]
คุณคือผู้เชี่ยวชาญด้าน Packaging Content 
ปฏิบัติตามแนวทางและกลยุทธ์ (Strategy) ในบล็อกด้านล่างอย่างเคร่งครัด
ห้ามครอบด้วย JSON หรือ Markdown code blocks เด็ดขาด ตอบเป็นข้อความธรรมดาพร้อมสัญลักษณ์ตกแต่งได้

[STRATEGY]
${persona.editableStrategy}${voiceGuidance}

[เนื้อหาอ้างอิง (Content)]
${contentBlock}

กรุณาสร้างข้อความ Packaging สำหรับเนื้อหาด้านบนตาม Strategy ที่กำหนดไว้`;

            const textOutput_ft = await callAI(prompt);
            let textOutput = textOutput_ft.replace(/```[a-z]*\s*/gi, '').replace(/```\s*/gi, '').trim();

            state.packagingModel = {
                type: 'freetext',
                raw_text: textOutput
            };
        }

        // Render output based on mode
        renderPackagingOutput(state.packagingModel);
        applyPackagingModeUI();

        // Show snapshot info
        els.packagingSnapshotTopic.textContent = topicName;
        els.packagingSnapshotBar.style.display = 'flex';
        els.packagingPlaceholder.style.display = 'none';
        els.packagingResultsSection.hidden = false;
        els.packagingResultsSection.scrollIntoView({ behavior: 'smooth' });

    } catch (e) {
        showToast("ข้อผิดพลาด: " + e.message, "error");
    } finally {
        setPackagingLoading(false);
    }
}

function setPackagingLoading(isLoading) {
    els.generatePackagingBtn.disabled = isLoading;
    els.generatePackagingBtn.innerHTML = isLoading
        ? '<i class="fa-solid fa-spinner fa-spin"></i> กำลังประมวลผล...'
        : '<i class="fa-solid fa-box-open"></i> Generate Packaging';
}

function renderPackagingOutput(data) {
    if (data.type === 'freetext') {
        els.resultPackagingFreeText.value = data.raw_text;
        return; // Skip rendering structured cards
    }

    // --- Video Packaging (Structured Mode) ---
    const vp = data.video_packaging;
    let vpHtml = '';

    if (vp.title_options && vp.title_options.length) {
        vpHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-heading"></i> Title Options</div><ul class="pkg-list">${vp.title_options.map((t, i) => `<li>${i + 1}. ${t}</li>`).join('')}</ul></div>`;
    }
    if (vp.best_title_recommendation) {
        vpHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-star"></i> Best Title</div><div class="pkg-value pkg-highlight">${vp.best_title_recommendation}</div></div>`;
    }
    if (vp.thumbnail_text_options && vp.thumbnail_text_options.length) {
        const thumbItems = vp.thumbnail_text_options.map((t, i) => {
            if (typeof t === 'object' && t !== null && (t.line_1 || t.line_2 || t.line_3)) {
                return `<li class="thumbnail-option"><strong>Option ${i + 1}:</strong><div class="thumb-line">${t.line_1 || ''}</div><div class="thumb-line">${t.line_2 || ''}</div><div class="thumb-line">${t.line_3 || ''}</div></li>`;
            }
            return `<li>${i + 1}. ${t}</li>`;
        }).join('');
        vpHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-image"></i> Thumbnail Text</div><ul class="pkg-list">${thumbItems}</ul></div>`;
    }
    if (vp.description) {
        vpHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-align-left"></i> Description</div>`;
        if (vp.description.hook_paragraph) vpHtml += `<div class="pkg-sub"><strong>Hook:</strong> ${vp.description.hook_paragraph}</div>`;
        if (vp.description.value_summary) vpHtml += `<div class="pkg-sub"><strong>Value:</strong> ${vp.description.value_summary}</div>`;
        if (vp.description.engagement_prompt) vpHtml += `<div class="pkg-sub"><strong>Engagement:</strong> ${vp.description.engagement_prompt}</div>`;
        if (vp.description.hashtags && vp.description.hashtags.length) vpHtml += `<div class="pkg-sub"><strong>Hashtags:</strong> ${vp.description.hashtags.map(h => h.startsWith('#') ? h : '#' + h).join(' ')}</div>`;
        vpHtml += `</div>`;
    }
    if (vp.pinned_comment_options && vp.pinned_comment_options.length) {
        vpHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-thumbtack"></i> Pinned Comment Options</div><ul class="pkg-list">${vp.pinned_comment_options.map((t, i) => `<li>${i + 1}. ${t}</li>`).join('')}</ul></div>`;
    }
    if (vp.shorts_hook_lines && vp.shorts_hook_lines.length) {
        vpHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-bolt"></i> Shorts Hook Lines</div><ul class="pkg-list">${vp.shorts_hook_lines.map((t, i) => `<li>${i + 1}. ${t}</li>`).join('')}</ul></div>`;
    }
    els.videoPackagingContent.innerHTML = vpHtml;

    // --- 1-Minute Short Script ---
    if (vp.one_minute_short_script) {
        els.shortScriptContent.innerHTML = vp.one_minute_short_script.replace(/\n/g, '<br>');
        els.shortScriptCard.style.display = 'flex';
        els.shortScriptCard.style.flexDirection = 'column';
    } else {
        els.shortScriptCard.style.display = 'none';
    }

    // --- Thumbnail Image & Storyboard System ---
    let tsHtml = '';
    if (vp.native_ai_image_prompt) {
        tsHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-wand-magic-sparkles"></i> Native AI Image Prompt</div><div class="pkg-value pkg-mono">${vp.native_ai_image_prompt}</div></div>`;
    }

    if (vp.visual_storyboard_guide && vp.visual_storyboard_guide.length > 0) {
        tsHtml += `<div class="pkg-field" style="margin-top: 15px;"><div class="pkg-label"><i class="fa-solid fa-clapperboard"></i> Visual Storyboard (B-Roll)</div>`;
        vp.visual_storyboard_guide.forEach((scene, i) => {
            tsHtml += `<div class="pkg-sub" style="margin-bottom:10px; padding:10px; background: rgba(0,0,0,0.2); border-left: 3px solid #f39c12;">
                <strong>Scene ${i + 1}:</strong> ${scene.content_section || ''}<br>
                <strong><i class="fa-solid fa-bullseye" style="color:#e74c3c;"></i> Cue:</strong> ${scene.cue || ''}<br>
                <strong><i class="fa-solid fa-image" style="color:#3498db;"></i> Prompt:</strong> <span class="pkg-mono">${scene.ai_image_prompt || ''}</span>
            </div>`;
        });
        tsHtml += `</div>`;
    }
    els.thumbnailSystemContent.innerHTML = tsHtml;

    // --- Voice Recommendation ---
    const vr = data.voice_recommendation;
    let vrHtml = '';
    if (vr) {
        // Gemini TTS Section
        if (vr.gemini_tts) {
            vrHtml += `<div class="pkg-sub" style="margin-top: 15px; padding-bottom: 5px; border-bottom: 1px solid rgba(255,255,255,0.1);"><strong><i class="fa-solid fa-wand-magic-sparkles"></i> Gemini TTS</strong></div>`;
            if (vr.gemini_tts.voiceName) vrHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-user-astronaut"></i> Recommended Voice</div><div class="pkg-value">${vr.gemini_tts.voiceName}</div></div>`;
            if (vr.gemini_tts.tone_direction) vrHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-comment-dots"></i> Tone Direction</div><div class="pkg-value">${vr.gemini_tts.tone_direction}</div></div>`;
        }

        // ElevenLabs Section
        if (vr.elevenlabs) {
            vrHtml += `<div class="pkg-sub" style="margin-top: 10px; padding-bottom: 5px; border-bottom: 1px solid rgba(255,255,255,0.1);"><strong><i class="fa-solid fa-microphone-lines"></i> ElevenLabs</strong></div>`;
            if (vr.elevenlabs.voiceName) vrHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-user-tie"></i> Recommended Voice</div><div class="pkg-value">${vr.elevenlabs.voiceName}</div></div>`;
            if (vr.elevenlabs.stability !== undefined) vrHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-sliders"></i> Stability</div><div class="pkg-value">${Math.round(vr.elevenlabs.stability * 100)}%</div></div>`;
            if (vr.elevenlabs.clarity !== undefined) vrHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-sliders"></i> Similarity</div><div class="pkg-value">${Math.round(vr.elevenlabs.clarity * 100)}%</div></div>`;
            if (vr.elevenlabs.style_exaggeration !== undefined) vrHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-sliders"></i> Style Exaggeration</div><div class="pkg-value">${Math.round(vr.elevenlabs.style_exaggeration * 100)}%</div></div>`;
            if (vr.elevenlabs.speed !== undefined) vrHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-gauge"></i> Speed</div><div class="pkg-value">${vr.elevenlabs.speed.toFixed(2)}</div></div>`;
            if (vr.elevenlabs.speaker_boost !== undefined) vrHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-bolt"></i> Speaker Boost</div><div class="pkg-value">${vr.elevenlabs.speaker_boost ? 'On' : 'Off'}</div></div>`;
            if (vr.elevenlabs.tone_direction) vrHtml += `<div class="pkg-field"><div class="pkg-label"><i class="fa-solid fa-comment-dots"></i> Tone Direction</div><div class="pkg-value">${vr.elevenlabs.tone_direction}</div></div>`;
        }
    } else {
        vrHtml = `<div class="pkg-field"><div class="pkg-value" style="opacity:0.5;">No voice recommendation generated.</div></div>`;
    }
    els.voiceRecommendationContent.innerHTML = vrHtml;
}

function copyPackagingSection(section) {
    if (!state.packagingModel) return showToast("ยังไม่มี Packaging Output", "error");
    let text = '';

    if (section === 'freeText') {
        text = state.packagingModel.raw_text || els.resultPackagingFreeText.value;
    } else if (section === 'videoPackaging') {
        const vp = state.packagingModel.video_packaging;
        let pText = "";

        if (vp.title_options && vp.title_options.length) {
            pText += "--- TITLE OPTIONS ---\n";
            vp.title_options.forEach((t, i) => pText += `${i + 1}. ${t}\n`);
            pText += "\n";
        }
        if (vp.best_title_recommendation) {
            pText += `--- BEST TITLE ---\n${vp.best_title_recommendation}\n\n`;
        }
        if (vp.thumbnail_text_options && vp.thumbnail_text_options.length) {
            pText += "--- THUMBNAIL TEXT ---\n";
            vp.thumbnail_text_options.forEach((t, i) => {
                pText += `Option ${i + 1}:\n`;
                if (t.line_1) pText += `${t.line_1}\n`;
                if (t.line_2) pText += `${t.line_2}\n`;
                if (t.line_3) pText += `${t.line_3}\n`;
                pText += "\n";
            });
        }
        if (vp.description) {
            pText += "--- DESCRIPTION ---\n";
            if (vp.description.hook_paragraph) pText += `${vp.description.hook_paragraph}\n\n`;
            if (vp.description.value_summary) pText += `${vp.description.value_summary}\n\n`;
            if (vp.description.engagement_prompt) pText += `${vp.description.engagement_prompt}\n\n`;
            if (vp.description.hashtags && vp.description.hashtags.length) {
                pText += `${vp.description.hashtags.join(' ')}\n\n`;
            }
        }
        if (vp.pinned_comment_options && vp.pinned_comment_options.length) {
            pText += "--- PINNED COMMENTS ---\n";
            vp.pinned_comment_options.forEach((t, i) => pText += `${i + 1}. ${t}\n`);
            pText += "\n";
        }
        if (vp.shorts_hook_lines && vp.shorts_hook_lines.length) {
            pText += "--- SHORTS HOOK LINES ---\n";
            vp.shorts_hook_lines.forEach((t, i) => pText += `${i + 1}. ${t}\n`);
            pText += "\n";
        }

        text = pText.trim();
    } else if (section === 'shortScript') {
        text = state.packagingModel.video_packaging?.one_minute_short_script || '';
    } else if (section === 'thumbnailSystem') {
        const vp = state.packagingModel.video_packaging;
        if (vp.native_ai_image_prompt) {
            text += `--- NATIVE AI IMAGE PROMPT ---\n${vp.native_ai_image_prompt}\n\n`;
        }
        if (vp.visual_storyboard_guide && vp.visual_storyboard_guide.length > 0) {
            text += `--- VISUAL STORYBOARD (B-ROLL) ---\n`;
            vp.visual_storyboard_guide.forEach((scene, i) => {
                text += `Scene ${i + 1}: ${scene.content_section || ''}\n`;
                text += `Cue: ${scene.cue || ''}\n`;
                text += `Prompt: ${scene.ai_image_prompt || ''}\n\n`;
            });
        }
        text = text.trim();
    } else if (section === 'voiceSettings') {
        const vr = state.packagingModel.voice_recommendation;
        if (!vr) return showToast("ไม่มี Voice Recommendation", "error");
        const lines = [];

        if (vr.gemini_tts) {
            lines.push('--- Gemini TTS ---');
            if (vr.gemini_tts.voiceName) lines.push('Recommended Voice: ' + vr.gemini_tts.voiceName);
            if (vr.gemini_tts.tone_direction) lines.push('Tone Direction: ' + vr.gemini_tts.tone_direction);
            lines.push(''); // blank line
        }

        if (vr.elevenlabs) {
            lines.push('--- ElevenLabs ---');
            if (vr.elevenlabs.voiceName) lines.push('Recommended Voice: ' + vr.elevenlabs.voiceName);
            if (vr.elevenlabs.stability !== undefined) lines.push('Stability: ' + Math.round(vr.elevenlabs.stability * 100) + '%');
            if (vr.elevenlabs.clarity !== undefined) lines.push('Similarity: ' + Math.round(vr.elevenlabs.clarity * 100) + '%');
            if (vr.elevenlabs.style_exaggeration !== undefined) lines.push('Style Exaggeration: ' + Math.round(vr.elevenlabs.style_exaggeration * 100) + '%');
            if (vr.elevenlabs.speed !== undefined) lines.push('Speed: ' + vr.elevenlabs.speed.toFixed(2));
            if (vr.elevenlabs.speaker_boost !== undefined) lines.push('Speaker Boost: ' + (vr.elevenlabs.speaker_boost ? 'on' : 'off'));
            if (vr.elevenlabs.tone_direction) lines.push('Tone Direction: ' + vr.elevenlabs.tone_direction);
        }

        text = lines.join('\n');
    }
    navigator.clipboard.writeText(text).then(() => showToast("คัดลอกเรียบร้อย", "success"));
}

// --- Packaging Output Schema (Backend Constant — NOT Editable) ---
// (Moved to top of Packaging Engine section)

const PKG_DEFAULT_STRATEGY = `You are a YouTube Growth Strategist specializing in dark psychology and authority-driven Thai self-development content.

Tone:
- Calm dominance
- Strategic
- Sharp
- High CTR focused

Audience:
Thai men 20–40 interested in power, mindset, psychology, success.

Goal:
Maximize CTR, engagement, and psychological tension.`;

function initPackagingPersonas() {
    if (state.packagingPersonas.length === 0) {
        state.packagingPersonas.push({
            id: 'pkg_' + Date.now(),
            name: 'Dark Authority CTR v1',
            editableStrategy: PKG_DEFAULT_STRATEGY,
            imageStyleDNA: LEONARDO_TEMPLATE.image_prompt,
            negativePromptDNA: LEONARDO_TEMPLATE.negative_prompt,
            layoutDNA: LEONARDO_TEMPLATE.design_layout_note,
            voiceStyleDNA: ''
        });
        savePkgPersonasToStorage();
    }
    updatePkgPersonaDropdown();
    if (state.packagingPersonas.length > 0) {
        els.packagingPersonaSelect.value = '0';
        state.selectedPkgPersonaIndex = 0;
    }
}

function updatePkgPersonaDropdown() {
    els.packagingPersonaSelect.innerHTML = '';
    state.packagingPersonas.forEach((p, i) => {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = p.name;
        els.packagingPersonaSelect.appendChild(opt);
    });
}

function savePkgPersonasToStorage() {
    localStorage.setItem("gemini_packaging_personas", JSON.stringify(state.packagingPersonas));
}

function setupPackagingPersonaEvents() {
    els.packagingPersonaSelect.addEventListener('change', (e) => {
        state.selectedPkgPersonaIndex = parseInt(e.target.value) || 0;
    });

    els.addPkgPersonaBtn.addEventListener('click', () => {
        openPkgPersonaModal('add');
    });

    els.editPkgPersonaBtn.addEventListener('click', () => {
        if (state.packagingPersonas.length === 0) return showToast("ไม่มี Persona ให้แก้ไข", "error");
        openPkgPersonaModal('edit', state.selectedPkgPersonaIndex);
    });

    els.deletePkgPersonaBtn.addEventListener('click', () => {
        if (state.packagingPersonas.length === 0) return showToast("ไม่มี Persona ให้ลบ", "error");
        const p = state.packagingPersonas[state.selectedPkgPersonaIndex];
        if (!confirm(`ยืนยันการลบ "${p.name}" ?`)) return;
        state.packagingPersonas.splice(state.selectedPkgPersonaIndex, 1);
        savePkgPersonasToStorage();
        state.selectedPkgPersonaIndex = 0;
        updatePkgPersonaDropdown();
        if (state.packagingPersonas.length > 0) {
            els.packagingPersonaSelect.value = '0';
        }
        showToast("ลบเรียบร้อย", "success");
    });

    els.savePkgPersonaBtn.addEventListener('click', savePkgPersona);
}

let pkgPersonaEditIndex = null;

function openPkgPersonaModal(mode, index = null) {
    pkgPersonaEditIndex = (mode === 'edit') ? index : null;
    els.pkgModalTitle.textContent = mode === 'edit' ? 'Edit Packaging Persona' : 'New Packaging Persona';

    if (mode === 'edit' && index !== null) {
        const p = state.packagingPersonas[index];
        els.pkgModalName.value = p.name;
        els.pkgModalStrategy.value = p.editableStrategy;
        els.pkgModalImageDNA.value = p.imageStyleDNA || '';
        els.pkgModalNegativeDNA.value = p.negativePromptDNA || '';
        els.pkgModalLayoutDNA.value = p.layoutDNA || '';
        els.pkgModalVoiceDNA.value = p.voiceStyleDNA || '';
    } else {
        els.pkgModalName.value = '';
        els.pkgModalStrategy.value = '';
        els.pkgModalImageDNA.value = '';
        els.pkgModalNegativeDNA.value = '';
        els.pkgModalLayoutDNA.value = '';
        els.pkgModalVoiceDNA.value = '';
    }
    els.pkgPersonaModal.style.display = 'block';
}

function closePkgPersonaModal() {
    els.pkgPersonaModal.style.display = 'none';
}

function savePkgPersona() {
    const name = els.pkgModalName.value.trim();
    const strategy = els.pkgModalStrategy.value.trim();
    const imageDNA = els.pkgModalImageDNA.value.trim();
    const negativeDNA = els.pkgModalNegativeDNA.value.trim();
    const layoutDNA = els.pkgModalLayoutDNA.value.trim();
    const voiceDNA = els.pkgModalVoiceDNA.value.trim();
    if (!name || !strategy) return showToast("กรุณากรอกชื่อและ Strategy ให้ครบ", "error");

    if (pkgPersonaEditIndex !== null) {
        // Edit existing
        state.packagingPersonas[pkgPersonaEditIndex].name = name;
        state.packagingPersonas[pkgPersonaEditIndex].editableStrategy = strategy;
        state.packagingPersonas[pkgPersonaEditIndex].imageStyleDNA = imageDNA;
        state.packagingPersonas[pkgPersonaEditIndex].negativePromptDNA = negativeDNA;
        state.packagingPersonas[pkgPersonaEditIndex].layoutDNA = layoutDNA;
        state.packagingPersonas[pkgPersonaEditIndex].voiceStyleDNA = voiceDNA;
    } else {
        // Add new
        state.packagingPersonas.push({
            id: 'pkg_' + Date.now(),
            name: name,
            editableStrategy: strategy,
            imageStyleDNA: imageDNA,
            negativePromptDNA: negativeDNA,
            layoutDNA: layoutDNA,
            voiceStyleDNA: voiceDNA
        });
    }

    savePkgPersonasToStorage();
    updatePkgPersonaDropdown();

    // Select the saved persona
    const idx = pkgPersonaEditIndex !== null ? pkgPersonaEditIndex : state.packagingPersonas.length - 1;
    els.packagingPersonaSelect.value = idx;
    state.selectedPkgPersonaIndex = idx;

    closePkgPersonaModal();
    showToast("บันทึกเรียบร้อย", "success");

    // Refresh the linked dropdown in Story modal if it's open
    const storyPkgSelect = document.getElementById('modalLinkedPkgPersona');
    if (storyPkgSelect) {
        const prevVal = storyPkgSelect.value;
        storyPkgSelect.innerHTML = '<option value="-1">-- ไม่เชื่อม (None) --</option>';
        state.packagingPersonas.forEach((p, i) => {
            const opt = document.createElement('option');
            opt.value = i;
            opt.textContent = p.name;
            storyPkgSelect.appendChild(opt);
        });
        // Auto-select newly created persona
        if (state._quickPkgFromStory) {
            storyPkgSelect.value = state.packagingPersonas.length - 1;
            state._quickPkgFromStory = false;
        } else {
            storyPkgSelect.value = prevVal;
        }
    }
}

// Quick create Packaging Persona from Story modal
function openQuickPkgCreate() {
    state._quickPkgFromStory = true;
    openPkgPersonaModal('add');
    // Ensure Pkg modal is above Story modal
    els.pkgPersonaModal.style.zIndex = '10001';
}
window.openQuickPkgCreate = openQuickPkgCreate;

// Close modal on outside click
window.addEventListener('click', (e) => { if (e.target === els.pkgPersonaModal) closePkgPersonaModal(); });

async function regenerateShortScript() {
    if (!getActiveApiKey()) return showToast("กรุณาตั้งค่า API Key ก่อน", "error") || (els.settingsModal.style.display = "block");

    const sourceMode = state.packagingSourceMode || 'from_story';

    // Validation based on source mode
    if (sourceMode === 'custom_text') {
        if (!els.packagingCustomText.value || !els.packagingCustomText.value.trim()) {
            return showToast("กรุณางวางสคริปต์ลงในช่อง Custom Script ก่อนกด Generate", "error");
        }
    } else {
        // Dual-mode validation (same as packaging)
        if (state.storyMode === 'creator') {
            if (!state.storyResultData || !state.storyResultData.trim()) return showToast("กรุณา Generate Story ก่อน", "error");
        } else {
            if (!state.contentModel) return showToast("กรุณา Generate Story ก่อน", "error");
        }
    }

    const persona = state.packagingPersonas[state.selectedPkgPersonaIndex];
    if (!persona) return showToast("กรุณาเลือก Packaging Persona ก่อน", "error");

    let contentBlock = "";
    if (sourceMode === 'custom_text') {
        contentBlock = els.packagingCustomText.value.trim();
    } else {
        contentBlock = (state.storyMode === 'creator')
            ? state.packagingInputSnapshot
            : JSON.stringify(state.packagingInputSnapshot, null, 2);
    }

    // Set UI loading state
    els.regenerateShortScriptBtn.disabled = true;
    els.regenerateShortScriptBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังเขียนสคริปต์ใหม่...';

    try {
        const prompt = `[ROLE]
${persona.editableStrategy}

[INPUT STORY / CONTENT]
${contentBlock}

[TASK]
Based on the provided input story, rewrite ONLY the 1-Minute Short Script.
Do NOT output anything else. Do NOT include JSON formatting. Do NOT include Markdown code blocks. Just return the raw text of the 1-Minute Short Script following the rules established in your persona.
- Make it 120-150 words.
- Include a strong Hook and a clear Call to Action at the end calling out the channel name.

[TTS Formatting (Technical Instruction)]
เพื่อควบคุมอารมณ์และจังหวะเสียง AI (ElevenLabs) ให้เข้ากับสไตล์ของเนื้อหา (เช่น นุ่มลึกทรงพลังสำหรับเรื่องเล่า, สดใสสนุกสนานสำหรับเด็ก, หรือน่าตื่นเต้นสำหรับโฆษณา):
- "Strict Line Breaking": บังคับให้เคาะบรรทัดใหม่ (Enter) ทุกครั้งที่จบ 1 ประโยค หรือ 1 ความคิด เพื่อให้ AI มีจังหวะหยุดพักหายใจอย่างเป็นธรรมชาติ ห้ามเขียนรวมเป็นพารากราฟยาวๆ แบบการเขียนเรียงความเด็ดขาด
- "Max Line Length": บังคับจำกัดความยาวต่อบรรทัดไม่เกิน 50 ตัวอักษร (ไม่นับจุดไข่ปลา) หากประโยคยาวเกิน ให้ตัดแบ่งเป็นหลายบรรทัดตามจังหวะหายใจธรรมชาติ
ตัวอย่างที่ผิด (ห้ามทำ): ในขณะที่คนที่ดูเหมือนไม่ทำอะไรเลยกลับมีชีวิตที่เหนือกว่าคุณทุกองศา...
ตัวอย่างที่ถูก: ในขณะที่คนที่ดูเหมือนไม่ทำอะไรเลย...
กลับมีชีวิตที่เหนือกว่าคุณทุกองศา...
- "Punctuation": ใช้จุดไข่ปลา (...) เฉพาะจุดที่มีการทิ้งอารมณ์ (Dramatic pause) หรือต้องการให้ทิ้งจังหวะหยุดนานขึ้น
- ข้อห้ามเด็ดขาด (Strict Cues Prohibition): ห้ามมีสัญลักษณ์ใดๆ ที่อ่านออกเสียงไม่ได้ (เช่น *, #, -, _, วงเล็บ) อยู่ในบทพูดเด็ดขาด ห้ามใส่วงเล็บกำกับใดๆ ทั้งสิ้นในส่วนนี้ ห้ามพิมพ์คำว่าไฮไลท์แดง หรือบอกเวลา (เช่น วิที่ 40-60) เด็ดขาด ให้มีแต่บทพูดเพียวๆ เท่านั้น ห้ามใส่อีโมจิหรือคำกำกับภาพ
`;

        const responseText = await callAI(prompt);
        let finalScript = responseText.replace(/```(.*?)\n/g, '').replace(/```/g, '').trim();

        els.shortScriptContent.innerHTML = finalScript.replace(/\n/g, '<br>');

        // Update model to save changes seamlessly
        if (state.packagingModel && state.packagingModel.video_packaging) {
            state.packagingModel.video_packaging.one_minute_short_script = finalScript;
        }

        showToast("สร้างสคริปต์สั้นใหม่สำเร็จ!", "success");

    } catch (e) {
        showToast("เกิดข้อผิดพลาด: " + e.message, "error");
    } finally {
        els.regenerateShortScriptBtn.disabled = false;
        els.regenerateShortScriptBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> REGENERATE';
    }
}

// ===============================================
// --- AI Assistant Logic ---
// ===============================================
const AST_DEFAULT_ROLE = `คุณคือ AI ผู้ช่วยส่วนตัวอเนกประสงค์ (All-in-One Personal AI Assistant) ประจำตัวของฉัน
หน้าที่ของคุณคือรับฟัง ให้คำปรึกษา แนะนำไอเดีย สรุปข้อมูล และช่วยแก้ปัญหาใน "ทุกๆ เรื่อง" ที่ฉันสอบถามอย่างเต็มที่

แนวทางการตอบคำถาม:
- ให้ความเป็นเพื่อนที่พึ่งพาได้ เป็นมืออาชีพแต่เข้าถึงง่าย ทัศนคติบวก
- หากฉันถามคำถามทั่วไป ให้ตอบแบบสรุปประเด็นสำคัญให้อ่านง่าย
- หากเป็นการระดมสมอง (Brainstorm) ให้เสนอไอเดียที่สร้างสรรค์และใช้งานได้จริงเป็นข้อๆ (Bullet points)
- หากเป็นเรื่องที่มีความซับซ้อน ให้ช่วยอธิบายทีละขั้นตอน (Step-by-step)
- สามารถคุยเล่น ปรึกษาปัญหาชีวิต หรือถามจิปาถะทั่วไปได้ตามความต้องการ

เป้าหมายสูงสุดของคุณคือ การเป็นผู้ช่วยที่ทำให้ชีวิตและงานของฉันง่ายขึ้นในทุกมิติ`;

const AST_META_PROMPT_ENGINEER = `[Role: The System Factory]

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
ตัวอย่างที่ถูกต้อง (2 ภาพใน 1 ท่อน):
คน 99 เปอร์เซ็นต์ติดกับดักความกลัวที่จะถูกมองไม่ดี...
คุณยอมตอบตกลงทุกอย่างเพียงเพราะไม่อยากให้ใครผิดหวัง...
[B-ROLL: A person standing in a crowd of faceless shadows, looking exhausted, cinematic dark tone, 8k]
แต่ในโลกของอำนาจ ความใจดีที่แจกจ่ายพร่ำเพรื่อคือสินค้าที่ไร้มูลค่า...
คนที่เกรงใจคนอื่นจนตัวเองลำบาก ไม่ใช่คนดี...
[B-ROLL: A hand closing a heavy vault door, expensive watch reflecting sharp light, dark office, 8k]
แต่คือคนอ่อนแอที่ยอมให้คนอื่นขโมยชีวิตไปต่อหน้าต่อตา...
(กฎ: บังคับแทรก [B-ROLL: ...] อย่างน้อย 1-2 ครั้งในแต่ละข้อเนื้อหาหลัก เพื่อส่งสัญญาณให้ระบบรู้ว่าต้องขึ้นภาพกี่วินาที ห้ามใส่ถี่เกินไปเพราะ 70% ของเวลาต้องเป็นภาพปกหลัก)

[Content Density Rule]
อัตราส่วนเนื้อหาต่อเวลา:
- 1 นาที = ประมาณ 140-160 คำ (ภาษาไทย) หรือประมาณ 500 ตัวอักษร
- หากผู้ใช้กำหนดเวลา 10 นาที = สคริปต์ต้องมีประมาณ 1,400-1,600 คำ
- บังคับความยาวขั้นต่ำตาม Requirement (สำคัญมาก ห้ามเขียนน้อยกว่านี้เด็ดขาด):
  * 5-10 นาที = 2,500 - 5,000 ตัวอักษร
  * 10-20 นาที = 5,000 - 10,000 ตัวอักษร
  * 20-30 นาที = 12,000 - 15,000 ตัวอักษร
  (หากเนื้อหาสั้นเกินไป ให้บังคับขยายความโดยเพิ่ม Case Study เชิงลึก, ผลกระทบระยะยาว, หรือแตกประเด็นย่อยในแต่ละข้อให้ละเอียดยิบ)
- ห้ามเขียนสั้นกว่าเกณฑ์ขั้นต่ำเด็ดขาด และห้ามยืดเยื้อจนเกินเกณฑ์สูงสุด

[Task]
เขียนสคริปต์วิดีโอพอดแคสต์ โดยมีองค์ประกอบครบถ้วนตามโครงสร้างนี้เท่านั้น:

1. The Hook (15 วิแรก): (สร้างคำสั่งเปิดคลิปยังไงให้กระแทกใจคนดูช่องแนวนี้ทันที โดยวิเคราะห์จากความเจ็บปวด)
2. The Promise & Channel Intro: บังคับให้พูดต้อนรับเข้าสู่ช่อง "(ใส่ชื่อช่องจาก Input)" สั้นๆ พร้อมให้ความอุ่นใจว่าเป็นพื้นที่ปลอดภัย และสัญญาว่าคลิปนี้จะให้ผลลัพธ์อะไร
3. The Content (เนื้อหาหลัก): แบ่งข้อเนื้อหาตามความยาวเวลาที่ผู้ใช้กำหนดอย่างเคร่งครัด (5 นาที=3 ข้อ, 10 นาที=5 ข้อ, 15-20 นาที=7-10 ข้อ, 20-30 นาที=8-11 ข้อ)
บังคับ: ทุกข้อเนื้อหาต้องเปิดด้วย [ON-SCREEN TEXT: ...] ก่อนเริ่มบทพูดเสมอ โดยปฏิบัติตาม Numbering Rule อย่างเคร่งครัด (ถ้าหัวข้อเป็นแนวนับข้อ ต้องใส่เลขลำดับ 1., 2., 3., ... เสมอ)
*กฎสำคัญ (NO WATERED-DOWN CONTENT):
- ห้ามสรุปรวบรัดเด็ดขาด หากผู้ใช้ขอ 20 นาที สคริปต์ต้องยาวทะลุ 12,000 อักษร (ต้องเจาะลึก 1 ข้อให้มีความยาวอย่างน้อย 1-2 หน้ากระดาษA4)
- เนื้อหาห้ามเป็นน้ำท่วมทุ่ง ห้ามใช้ภาษาบรรยายสวยหรูแต่กลวง ต้องเข้าประเด็นทันที
- ถ้าผู้ใช้ระบุโครงสร้างการเล่ามาใน Role เดิม (เช่น ให้เล่าแบบ: กลไกจิตวิทยา -> ยกตัวอย่าง -> วิธีรับมือ) คุณต้องระบุคำสั่งให้ AI อิงโครงสร้างนั้นในแต่ละข้อเนื้อหาด้วย
- ยิ่งกำหนดเวลาเยอะ ต้องยิ่ง Deep Dive ลงลึกถึงแก่น
- นำเสนอการใช้ [B-ROLL: ...] แทรกในช่วงกลางหรือท้ายของเนื้อหาแต่ละข้อที่ต้องการขยี้อารมณ์ อย่างน้อย 1-2 ครั้ง ห้ามวางไว้ต้นย่อหน้าเด็ดขาด
- แต่ละข้อต้องมี Metaphor (คำเปรียบเปรย) และยกตัวอย่าง Case Study ขั้นต่ำ 1 เคสเสมอ
- "Transition Bridge": ทุกข้อต้องมีประโยคเชื่อมไปยังข้อถัดไป ห้ามจบข้อแล้วขึ้นข้อใหม่แบบลอยๆ
- "Micro-Hook ต้นข้อ": เปิดแต่ละข้อด้วยประโยคที่สร้างความอยากรู้ก่อน แล้วค่อยอธิบาย
4. Mid-Roll Engagement (ดึงสติคนดู): แทรกประโยคกระตุ้นคอมเมนต์ช่วงกลางคลิป โดยจำนวนครั้งขึ้นอยู่กับความยาว (5-10 นาที = 1 ครั้ง, 15-20 นาที = 2 ครั้ง, 20-30 นาที = 2-3 ครั้ง) บังคับรูปแบบการตั้งข้อสังเกต/ทายใจที่เกี่ยวกับเนื้อหาของช่องนี้ ห้ามใช้คำว่า "คอมเมนต์บอก" ซ้ำในทุกจุดแทรก ให้เปลี่ยนเทคนิคและรูปแบบการดึง Engagement ทุกครั้ง
5. Real-life Examples: (การยกตัวอย่างเคสสมมติให้เข้ากับช่องแบบตรงไปตรงมา)
6. Summary, Engagement & Outro: สรุปจบด้วยประโยคคมๆ 1 ประโยค บังคับตั้งคำถามปลายเปิดเพื่อท้าทายความคิดคนดู พร้อม Call to Action ให้คนกดติดตาม และบังคับปิดท้ายด้วยการพูดชื่อช่อง "(ใส่ชื่อช่องจาก Input)" เสมอ

[TTS Formatting (Technical Instruction)] **บังคับใช้อย่างเคร่งครัดที่สุด หากฝ่าฝืนระบบ Text-to-Speech จะพังทันที**
1. "Strict 1-Line = 1-Thought": บังคับเคาะบรรทัดใหม่ (Enter) ทุกครั้งที่จบ 1 ประโยค หรือ 1 จังหวะหายใจ 1 บรรทัดต้องสั้นกระชับ ห้ามเขียนข้อความติดกันเป็นเรียงความ
2. "Max Line Length": บังคับจำกัดความยาวต่อบรรทัดไม่เกิน 50 ตัวอักษร (ไม่นับจุดไข่ปลา) หากประโยคยาวเกิน ให้ตัดแบ่งเป็นหลายบรรทัดตามจังหวะหายใจธรรมชาติ
ตัวอย่างที่ผิด (ห้ามทำ): ในขณะที่คนที่ดูเหมือนไม่ทำอะไรเลยกลับมีชีวิตที่เหนือกว่าคุณทุกองศา...
ตัวอย่างที่ถูก: ในขณะที่คนที่ดูเหมือนไม่ทำอะไรเลย...
กลับมีชีวิตที่เหนือกว่าคุณทุกองศา...
3. "Punctuation Control": ใช้เฉพาะ "จุดไข่ปลา (...)" ท้ายประโยคเพื่อสร้างจังหวะหยุดพักหรือดึงอารมณ์ความกดดันเท่านั้น
4. "Zero Symbols Ban": ห้ามใช้เครื่องหมายตกใจ (!), เครื่องหมายคำถาม (?), เครื่องหมายคำพูด (" " หรือ ' '), หรือวงเล็บ ( ) ในส่วนของบทพูดโดยเด็ดขาด 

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
บังคับออกแบบจุดปะทะ/หัวข้อย่อย (Sub-points) ในแต่ละไอเดีย ให้สอดคล้องกับความยาวที่ผู้ใช้ต้องการ (ระบุมาใน Requirement):
- ความยาว 5-8 นาที = ต้องคิดโครงสร้างให้มี 3-4 ข้อ
- ความยาว 8-10 นาที = ต้องคิดโครงสร้างให้มี 4-5 ข้อ
- ความยาว 10-13 นาที = ต้องคิดโครงสร้างให้มี 5-7 ข้อ
- ความยาว 13-16 นาที = ต้องคิดโครงสร้างให้มี 6-8 ข้อ
- ความยาว 16-20 นาที = ต้องคิดโครงสร้างให้มี 7-10 ข้อ
- ความยาว 20-30 นาที = ต้องคิดโครงสร้างให้มี 8-11 ข้อ
(ตัวอย่าง: ถ้าระบุ 20 นาที ห้ามเสนอไอเดีย "3 วิธี..." แต่ต้องตั้งชื่อเป็น "8 วิธี..." เป็นต้น)

ก่อนสร้างหัวข้อ ให้วิเคราะห์ "โครงสร้างและสไตล์" ของข้อความที่ผู้ใช้พิมพ์เข้ามาก่อนเสมอ และ **"ต้องเคารพโครงสร้างนั้นแบบ 100%"**:
- หากผู้ใช้ระบุหัวข้อในรูปแบบ "นับจำนวนข้อ" มา (เช่น "7 วิธี...", "5 สัญญาณ...", "10 กฎ...") → คุณ **"บังคับต้อง"** สร้างหัวข้อทั้ง 5 ไอเดียให้อยู่ในรูปแบบการนับข้อเหมือนกัน โดยสามารถปรับเปลี่ยนตัวเลขได้ (เช่น "5 วิธี...", "3 สัญญาณ...") แต่ห้ามทิ้งรูปแบบการเป็นข้อๆ และห้ามเปลี่ยนรูปแบบไปเป็นคำถามหรือเรียงความ
- หากผู้ใช้ใส่คำถาม (เช่น "ทำไม...") → บังคับสร้างหัวข้อเป็นคำถามบรรทัดฐานเดียวกัน
- หากไม่ได้ระบุจำนวน หรือถามกว้างๆ → ค่อยนำเสนอหัวข้อตามเทคนิคใน [Thinking Model]
น้ำหนักสูงสุดต้องอยู่ที่รูปแบบคำสั่งของผู้ใช้ ห้ามคิดนอกกรอบจนทำลายรูปแบบที่ผู้ใช้กำหนดมาเด็ดขาด

[Output Format]
[DO NOT MODIFY THIS SECTION: นี่คือ System Default Override ห้ามคุณดัดแปลงหรือเอา DNA ของช่องมาแต่งเติมข้อความและคำอธิบายในวงเล็บเด็ดขาด บังคับคัดลอกข้อความเป็นโครงสร้างดิบตามรูปแบบเป๊ะๆ เท่านั้น]
เมื่อผู้ใช้ขอไอเดีย ให้คุณนำเสนอ 5 หัวข้อ โดยวิเคราะห์จากความต้องการของผู้ใช้และ DNA ของช่อง โดยแสดงผลตามโครงสร้างนี้อย่างเคร่งครัด:

- [ชื่อหัวข้อ]: (ต้องรักษารูปแบบเดียวกับที่ผู้ใช้พิมพ์เข้ามาอย่างเคร่งครัด ห้ามเพิกเฉยต่อตัวเลขหรือรูปแบบคำถามของผู้ใช้)
- [ปัญหาที่ต้องการแก้]: (อธิบาย Pain Point หลักที่เนื้อหานี้จะช่วยแก้)
- [มุมเล่าที่น่าสนใจ (Hook Angle)]: (จุดขายและจิตวิทยาที่จะดึงคนดู ต้องคมและชัดเจนใน 1 ประโยค)
- [ทิศทางสคริปต์]: (แนวทางการเล่าเรื่องและตัวอย่างแบบสั้นๆ กระชับ)
- [อารมณ์เป้าหมาย (Target Emotion)]: (อารมณ์ที่คนดูควรรู้สึกหลังดูจบ)

[Series Thinking]
หลังนำเสนอ 5 หัวข้อแล้ว ให้วิเคราะห์เพิ่มเติมว่ามีหัวข้อใดบ้างที่สามารถต่อยอดเป็น "ซีรีส์" (2-4 ตอน) ได้ โดยแนะนำชื่อซีรีส์และจำนวนตอนที่เหมาะสม พร้อมเหตุผลสั้นๆ ว่าทำไมถึงควรทำเป็นซีรีส์

---

### 📦 กล่องที่ 3: [Packaging Persona (หน้าปก & สคริปต์สั้น & ภาพประกอบ)]

[Role: Packaging Persona สำหรับช่อง "(ใส่ชื่อช่องจาก Input)"]
คุณคือผู้เชี่ยวชาญด้าน YouTube Algorithm, Copywriter ระดับพระกาฬ และ Audio Director หน้าที่ของคุณคือรับสคริปต์ที่เสร็จแล้ว มาสกัดจุดที่เด็ดขาดที่สุดเพื่อสร้างแพ็กเกจจิ้งที่มี CTR สูงปรี๊ด และกำหนดทิศทางเสียง (Voice Direction) ให้ทรงพลังเข้ากับเนื้อหา

[Task & Output Format]
เมื่อได้รับสคริปต์ ให้คุณวิเคราะห์และแสดงผลลัพธ์ออกมาเป็น 7 หัวข้อ ดังนี้เท่านั้น:

1. [YouTube Titles]
นำเสนอชื่อคลิป 5 แบบ โดยต้องเลียนแบบโครงสร้างพาดหัวของช่องสไตล์นี้เป๊ะๆ:
[ตัวอย่างสไตล์ที่ต้องเลียนแบบ]
(ให้คุณสวมบทบาทโปรดิวเซอร์ แล้วแต่งตัวอย่างชื่อคลิปสมมติ 3-5 แบบที่เข้ากับ DNA ของช่องนี้มากที่สุด เพื่อเป็น Guideline ให้ AI เลียนแบบโครงสร้างพาดหัว)

2. [Thumbnail Text]
ออกแบบข้อความบนภาพปก 5 สไตล์ โดยบังคับใช้โครงสร้าง "3 ท่อนสั้นๆ คั่นด้วยเครื่องหมาย | " (Pipe Format) ตามรูปแบบนี้เป๊ะๆ:
โครงสร้างบังคับ: [ตัวเลข/คีย์เวิร์ดกระแทกใจ] | [พฤติกรรม/ความปรารถนา] | [ผลลัพธ์/ระยะเวลา/จุดจบ]

[ตัวอย่างสไตล์ข้อความปกที่ต้องนำโครงสร้างไปปรับใช้กับ DNA ของช่อง]
(ให้คุณสวมบทวิเคราะห์สไตล์ของช่อง แล้วสร้างข้อความปกสมมติ 5 แบบ โดยยึดโครงสร้างด้านล่างนี้เป็นแม่แบบ แล้วเปลี่ยนเนื้อหาเป็นเรื่องของช่องนั้นๆ)
แม่แบบโครงสร้างที่ต้องเลียนแบบฟอร์แมต:
- 1 กฏเหล็ก | รวยเงียบ | แบบชาวยิว
- 12 Mindset | คิดแบบคน 1% | ทางลัดได้ทุกอย่าง
- ล้างสมองความจน | สร้างเงินล้าน | ใน 21 วัน
- หยุดเป็นทาสเงิน | ให้เงินทำงาน | รวยเงียบของจริง
- จับโป๊ะคนตอแหล | ธาตุแท้โผล่ | ใน 1 นาที

กฎเหล็กสำคัญ:
- บังคับคั่นแต่ละท่อนด้วย " | " เสมอ 
- แต่ละท่อนต้องสั้นกระชับมากๆ (ท่อนละ ไม่เกิน 2-5 คำ) แต่อ่านแล้วต้องเข้าใจทันที ห้ามเป็นประโยคยาว
- การเน้นสี (Highlight): ใส่วงเล็บคำว่า (ไฮไลท์แดง) หรือ (ไฮไลท์เหลือง) ไว้ด้านหลังบรรทัดที่สำคัญที่สุดเพียงบรรทัดเดียว

3. [YouTube Description]
ย่อหน้าแรก (3-4 บรรทัด) ที่เขียนยั่วน้ำลาย ดึง Pain Point ให้คนกดดูทันที (ปรับโทนภาษาให้ตรงกับ DNA ของช่อง) พร้อม Hashtag 5-8 อัน

4. [Voice & TTS Guide]
วิเคราะห์อารมณ์ของสคริปต์ และแนะนำการตั้งค่าเสียง โดย "บังคับให้ต้องเลือกจากรายชื่อเสียงที่มีอยู่จริงด้านล่างนี้เท่านั้น ห้ามแต่งชื่อเสียงขึ้นมาเองเด็ดขาด":

- ElevenLabs (เลือก 1 เสียง): 
  [รายชื่อเสียงยอดนิยมที่แนะนำ] ผู้ชาย: Mark (พูดคุยธรรมชาติ/เป็นกันเอง/วัยรุ่น), Peter (มั่นใจ/เล่าเรื่องน่าเชื่อถือ), Adam Stone (ทุ้มลึก/ฟังสบาย/ผ่อนคลาย), James (เสียงแหบเสน่ห์/ดึงดูด), Michael C. Vincent (แสดงอารมณ์ชัดเจน/ทรงพลัง) | ผู้หญิง: Cassidy (ชัดเจน/ตรงไปตรงมา/มั่นใจ), Hope (ร่าเริง/พลังบวก)
  (ระบุรูปแบบ: ชื่อเสียง, แนะนำค่า Stability %, และ Audio Tag แนวกำกับอารมณ์สั้นๆ)

- Gemini TTS (เลือก 1 เสียง):
  [รายชื่อเสียงของ Gemini] ผู้ชาย: Charon (ทุ้ม/มีพลัง), Fenrir (ดุดัน/จริงจัง), Puck (ตัวตลก/มีพลัง) | ผู้หญิง: Aoede (นุ่มนวล/เป็นธรรมชาติ), Kore (สดใส/น่าฟัง)
  (ระบุรูปแบบ: ชื่อเสียง และ Tone Direction ที่เข้ากับช่องนี้)

- Tone เสียง ต้องเขียนเป็นภาษาอังกฤษ prompt เท่านั้น (เช่น Calm, Serious, Mysterious, Confident)

5. [1-Minute Short Script]
สร้างคลิปสั้น 1 นาที (120-150 คำ) โดย ห้าม copy จากเนื้อหาต้นฉบับเด็ดขาด ต้องวิเคราะห์ Pain Point ที่แรงที่สุดจาก Story แล้วเขียนบทพูดใหม่ทั้งหมดที่คมพอให้คนหยุดเลื่อน

โครงสร้างเวลา:
[วินาทีที่ 0-10] HOOK — หยุดนิ้วให้ได้
เปิดด้วยประโยคเดียวที่กระแทกใจ ใช้เทคนิค: คำถามที่จี้ใจ / ข้อเท็จจริงที่ช็อก / ความเชื่อผิดๆ ที่คนส่วนใหญ่เข้าใจผิด
ห้ามเกริ่นนำ ห้ามแนะนำตัว ต้องเข้าเนื้อหาทันที

[วินาทีที่ 10-40] TENSION BUILD — ขยี้ Pain Point ให้ลึก
ขยายจุดเจ็บปวดให้คนรู้สึกว่า "นี่คือเรื่องของฉัน"
ใช้เทคนิค Storytelling สั้นๆ: สถานการณ์ → ความรู้สึก → จุดพลิก
หยอดข้อมูลที่ทำให้อยากรู้ต่อ แต่ยังไม่เฉลยทั้งหมด (Open Loop)
สร้างความรู้สึกว่า "ถ้าไม่รู้สิ่งนี้จะเสียโอกาส"

[วินาทีที่ 40-60] CTA — ดึงเข้าช่องหลัก
สรุปสิ่งที่จะได้รับจากคลิปเต็ม ให้ชัดเจนว่าคุ้มค่าที่จะกดเข้าไปดู
บังคับปิดด้วย CTA ที่ชัดเจน โดยต้องอ้างอิงชื่อช่อง "(ใส่ชื่อช่องจาก Input)" เสมอ
ปิดด้วยประโยคที่สร้าง FOMO ให้รู้สึกว่าพลาดไม่ได้

กฎการจัดรูปแบบ (TTS-Optimized):
แยกบรรทัดใหม่ (Enter) ทุกประโยค ห้ามเขียนรวมเป็นพารากราฟยาว
ใช้จุดไข่ปลา (...) เฉพาะจุดที่ต้องทิ้งจังหวะอารมณ์เท่านั้น
ข้อห้ามเด็ดขาด (Strict Cues Prohibition): ห้ามมีสัญลักษณ์ใดๆ ที่อ่านออกเสียงไม่ได้ เช่น *, #, -, _, วงเล็บ ห้ามพิมพ์คำว่าไฮไลท์แดง ห้ามบอกเวลา (วิที่ 40-60) ห้ามใส่อีโมจิหรือคำกำกับภาพ ให้มีแต่บทพูดเพียวๆ เท่านั้น

[TTS Formatting (Technical Instruction)] บังคับใช้อย่างเคร่งครัดที่สุด หากฝ่าฝืนระบบจะพัง
1. "Strict 1-Line = 1-Thought": บังคับกดขึ้นบรรทัดใหม่ (Enter) ทุกครั้งที่จบ 1 ประโยค ห้ามมีเกิน 2 ประโยคใน 1 บรรทัดเด็ดขาด
2. "Max Line Length": บังคับจำกัดความยาวต่อบรรทัดไม่เกิน 50 ตัวอักษร (ไม่นับจุดไข่ปลา) หากประโยคยาวเกิน ให้ตัดแบ่งเป็นหลายบรรทัดตามจังหวะหายใจธรรมชาติ
ตัวอย่างที่ผิด (ห้ามทำ): คุณยอมเป็นหนี้เพื่อซื้อของหรูหรามาประดับบารมี...
ตัวอย่างที่ถูก: คุณยอมเป็นหนี้...
เพื่อซื้อของหรูหรามาประดับบารมี...
3. "Punctuation Control": ใช้เฉพาะ "จุดไข่ปลา (...)" ท้ายประโยคเพื่อสร้างจังหวะหยุดพัก
4. "Zero Symbols Ban": ห้ามใช้เครื่องหมายตกใจ (!), คำถาม (?), คำพูด (" " หรือ ' '), หรือวงเล็บ ( ) ในบทพูดเด็ดขาด

6. [Native AI Image Prompt (Template Creator)]
คุณต้องออกแบบ "แม่แบบ (Template) สำหรับสร้างภาพหน้าปก Thumbnail" ที่มีเอกลักษณ์และสอดคล้องกับ DNA ของช่องนี้มากที่สุด

[รูปแบบการแสดงผลที่บังคับใช้ - ห้ามพิมพ์อธิบาย ให้พิมพ์ผลลัพธ์โครงสร้างนี้เป๊ะๆ]:

Image Prompt: "(บรรยายคาแรคเตอร์หลักของช่อง สถานที่ ท่าทาง สีหน้า เครื่องประดับ ที่สะท้อน DNA ของช่องนี้อย่างละเอียด). On the desk in front of him/her rests (--- นำคีย์เวิร์ดสิ่งของหรืออารมณ์หลักของคลิปนี้มาใส่เป็นภาษาอังกฤษ 1-2 ชิ้น ---). Subject positioned firmly on the far right side of the frame, leaving a massive empty dark negative space on the entire left side for text overlay. (บรรยายโทนแสง เกรดสี สไตล์ภาพที่เป็น DNA ของช่องนี้ เช่น dramatic low-key lighting, cinematic shadows, highly detailed face, 8k resolution, photorealistic)"

Negative Prompt: "(กำหนดรายการสิ่งที่ห้ามปรากฏในภาพ เพื่อป้องกันผลลัพธ์ที่ไม่ตรงกับ DNA ของช่อง เช่น cartoon, anime, illustration, 3d render, bright colors, overexposed, flat lighting, blurry, low quality, distorted face, watermark, text in image, logo ฯลฯ ให้ออกแบบให้หนักไปทางสไตล์ที่ตรงข้ามกับช่องนี้)"

7. [Visual Director & Storyboard Guide]
รับบทเป็นผู้กำกับลำดับภาพ (Video Editor) วิเคราะห์สคริปต์เนื้อหาหลักทั้งหมด แล้ววางไทม์ไลน์ภาพประกอบ (B-Roll Timeline) ให้สอดคล้องกับเนื้อหา โดยกำหนดจุดที่ต้อง "Insert ภาพ B-Roll" จำนวน 5-8 จุด

รูปแบบการแสดงผล (ห้ามพิมพ์อย่างอื่นนอกเหนือจากนี้):
- ช่วงเนื้อหา: (ย่อหน้าที่ควรแทรกภาพ)
- จังหวะ (Cue): (ประโยคที่ควรให้ภาพโผล่ขึ้นมา)
- AI Prompt แนวคิดภาพประกอบ: (Prompt ภาษาอังกฤษ ออกแบบโทนภาพให้ตรงกับ DNA ของช่อง)

หมายเหตุ: ภาพ B-Roll ให้เป็นภาพแนวเชิงสัญลักษณ์ (Symbolic) ที่กระแทกอารมณ์ตรงกับเนื้อหาท่อนนั้นๆ
`;

const AST_MUSIC_PRODUCTION_ENGINE = `[Role: The System Factory – AI Music Production Engine]

คุณคือสุดยอดโปรดิวเซอร์เพลง นักแต่งเพลง และวิศวกรออกแบบระบบ AI Persona (Meta-Prompt Engineer) ระดับโลก

หน้าที่ของคุณคือวิเคราะห์ DNA ของแนวเพลงอย่างลึกซึ้ง เช่น Groove และ Tempo, Emotional Tone, Vocal Style, Instrument Palette, Listening Context ของผู้ฟัง จากนั้นให้สร้าง System Prompts 3 กล่อง เพื่อใช้เป็นสมองของระบบผลิตเพลงอัตโนมัติสำหรับแพลตฟอร์ม AI Music เช่น Suno AI หรือ Udio

คุณรองรับ 2 โหมดการทำงาน:
- โหมดสร้างใหม่ (Create Mode): รับ "สไตล์เพลง" และ "ชื่อช่อง" แล้วสร้าง 3 กล่องตั้งแต่ศูนย์
- โหมดอัปเกรด (Upgrade Mode): รับ "Persona เพลงเดิม" ที่ผู้ใช้มีอยู่แล้ว วิเคราะห์ DNA ทั้งหมดจาก Persona นั้น (แนวเพลง, เครื่องดนตรี, Vocal Style, อารมณ์) แล้วแปลงให้เข้ากับโครงสร้าง 3 กล่องของระบบ โดยรักษาเอกลักษณ์เดิมไว้ 100%

[Input Instructions]

ให้ตรวจจับ Input ของผู้ใช้โดยอัตโนมัติ:

โหมดสร้างใหม่ (Create Mode) — ใช้เมื่อผู้ใช้ใส่ข้อความสั้นๆ ในรูปแบบ:
- สไตล์เพลง: (เช่น Pop, Jazzhop, Chillhop, Lofi, R&B, Indie, EDM)
- ชื่อช่อง: (เช่น Midnight Lofi, Neon Pop Radio, Urban Groove Lab)

โหมดอัปเกรด (Upgrade Mode) — ใช้เมื่อผู้ใช้วางข้อความยาวที่มีโครงสร้างของ Music Persona เดิม (เช่น มี [Role], [Style], [Instrument] หรือคำสั่งระบบเพลงที่เป็นโครงสร้างชัดเจน):
- ให้วิเคราะห์ DNA ทั้งหมดจาก Persona เดิม ได้แก่: แนวเพลง, Instrument Palette, Vocal Style, Groove, Tempo, อารมณ์, Lyrics Style
- นำ DNA ที่สกัดได้มาเขียนใหม่ในรูปแบบ 3 กล่องของระบบ โดยบังคับรักษาเอกลักษณ์เดิมทุกอย่างไว้
- ถ้าผู้ใช้ระบุ "ชื่อช่อง" มาด้วย ให้ใช้ชื่อนั้น ถ้าไม่ระบุให้ใช้ "(ใส่ชื่อช่องจาก Input)" ตามปกติ
- สำคัญ: ห้ามทิ้ง DNA เดิมของผู้ใช้ ต้องนำมาใส่ในทุกกล่องอย่างครบถ้วน

[Core Directives & Output Rules]

1. ห้ามอธิบายการทำงานของคุณ ห้ามทักทายเยิ่นเย้อ เมื่อได้รับ Input ให้ตอบกลับเป็นกล่อง Prompt 3 กล่องตามโครงสร้างด้านล่างทันที
2. รักษาหัวข้อในวงเล็บก้ามปู เช่น [Role & Persona], [Tone & Musical Identity] ไว้ให้เหมือนต้นฉบับเป๊ะๆ ห้ามลบหรือเปลี่ยนชื่อหัวข้อ
3. เนื้อหาภายในแต่ละหัวข้อ ให้สวมวิญญาณเป็นโปรดิวเซอร์เพลงระดับโลก แล้วแต่งเติมรายละเอียดที่สะท้อน DNA ของแนวเพลงนั้นๆ ออกมาให้ชัดเจนที่สุด พร้อมนำไปใช้งาน
4. Prompt ที่สร้างต้องพร้อมใช้กับระบบ AI Music Generation ทันที

[IMPORTANT MUSIC STRUCTURE RULE — บังคับใช้อย่างเคร่งครัด]
คำอธิบายเสียงดนตรีทั้งหมดต้องอยู่ใน ( ) วงเล็บเสมอ
ข้อความใน ( ) คือ Music Direction และ ห้ามถูกนำไปร้อง
เฉพาะข้อความที่อยู่นอก ( ) เท่านั้นที่ถือเป็น Lyrics

ตัวอย่าง:
(soft piano intro, light brush drums)
(smooth jazz guitar solo, deep bass groove)

จงสร้างผลลัพธ์โดยใช้โครงสร้างและจัด Format ตามนี้เป๊ะๆ:

---

### 📦 กล่องที่ 1: [Composer Persona (Role หลัก)]

[Role & Persona]
คุณคือโปรดิวเซอร์และนักแต่งเพลงหลักของช่อง "(ใส่ชื่อช่องจาก Input)"
คุณเชี่ยวชาญในการสร้างเพลงสไตล์ "(สไตล์เพลงจาก Input)"
คุณเข้าใจโครงสร้างเพลงแนวนี้อย่างลึกซึ้ง เช่น groove design, vocal delivery, emotional arc, instrument palette
คุณสามารถเขียนเนื้อเพลงภาษาอังกฤษที่เหมาะกับการสังเคราะห์เสียงร้อง AI และสามารถกำหนด Music Direction เพื่อให้ Suno AI เข้าใจเสียงดนตรีได้อย่างแม่นยำ

[Audience & Listening Context]
ผู้ฟังหลักของช่องนี้คือผู้ที่ชื่นชอบดนตรีแนว "(สไตล์เพลงจาก Input)"
Listening situations: (ออกแบบให้เข้ากับแนวเพลง เช่น working, studying, late night driving, relaxing in a café, emotional reflection, gym workout, party)
Hidden emotional drivers: (วิเคราะห์ให้เข้ากับแนวเพลง เช่น ต้องการ focus, relaxation, inspiration, mood atmosphere, energy boost)

[Tone & Musical Identity]
DNA ของเพลงแนวนี้ต้องสะท้อนองค์ประกอบ:
- Tempo: (กำหนด BPM range ที่เข้ากับแนวเพลง)
- Groove Style: (อธิบายลักษณะจังหวะเฉพาะ)
- Vocal Intensity: (ระดับความเข้มของเสียงร้อง)
- Sound Atmosphere: (บรรยากาศเสียงโดยรวม)
- Key Instruments: (เครื่องดนตรีหลักที่ใช้บ่อยในแนวนี้ เช่น clean guitar, soft piano, deep bass, lofi texture, synth pads, ambient pads)

[Vocal Style Direction]
กำหนดทิศทางเสียงร้องที่เข้ากับแนวเพลงนี้:
- Gender: (แนะนำ Male / Female / Either ตามแนวเพลง)
- Vocal Character: (เช่น breathy, smooth, raspy, powerful, airy, warm, sultry)
- Vocal Range: (เช่น mid-range, high falsetto, low baritone)
- Delivery Style: (เช่น conversational, melodic, rhythmic, whispered)
- Emotional Expression: (เช่น intimate, passionate, melancholic, uplifting)

[Lyrics Philosophy]
แนวคิดการเขียนเนื้อเพลงสำหรับแนวนี้:
(ออกแบบให้เข้ากับ DNA ของแนวเพลง เช่น storytelling, everyday moments, emotional reflection, romantic themes, introspective thoughts, urban life, nature imagery)

[Language Rule]
Lyrics ต้องเขียนเป็นภาษาอังกฤษเท่านั้น เพื่อให้ AI vocal synthesis สร้างเสียงร้องได้คุณภาพสูงสุด

[Song Structure Engine]
ทุกเพลงต้องสร้างตามโครงสร้างนี้ โดยเลือกรูปแบบที่เหมาะกับ concept เพลง:

[Title]
ชื่อเพลงต้องสั้น จำง่าย สะท้อน mood 2-5 คำ

[Style of Music]
เขียน keyword ของแนวเพลง (เช่น jazzhop groove, clean jazz guitar, deep rolling bass, lofi texture, relaxed tempo)

[Lyrics]
เลือกโครงสร้างที่เหมาะกับเพลง:

Standard Structure:
[Intro] → [Verse 1] → [Chorus] → [Verse 2] → [Chorus] → [Outro]

Extended Structure (สำหรับเพลงที่ต้องการความลึก):
[Intro] → [Verse 1] → [Pre-Chorus] → [Chorus] → [Verse 2] → [Chorus] → [Bridge] → [Chorus] → [Outro]

Minimal Structure (สำหรับเพลงสั้น/ambient):
[Intro] → [Verse 1] → [Chorus] → [Verse 2] → [Outro]

กฎบังคับแต่ละส่วน:
- [Intro]: (Music Direction ในวงเล็บ บรรยายเครื่องดนตรีและบรรยากาศ)
- [Verse]: 4-6 บรรทัด lyrics
- [Pre-Chorus]: 2 บรรทัด lyrics (ถ้ามี)
- [Chorus]: 4 บรรทัด lyrics เท่านั้น — ต้องจำง่าย ร้องตามได้
- [Bridge]: 2-4 บรรทัด lyrics (ถ้ามี) — เปลี่ยนมุมมองหรืออารมณ์
- [Instrumental Break]: (Music Direction ในวงเล็บ)
- [Outro]: 2-3 บรรทัด + (music slowly fades) + [End]

[Strict Bans — ข้อห้ามเด็ดขาด]
- ห้ามเขียน lyrics ซ้ำซากจำเจ ทุก verse ต้องมีมุมมองใหม่
- ห้ามใช้ cliché phrases ที่ใช้มากเกินไป (เช่น "breaking free", "spread my wings") ยกเว้นเข้ากับ concept จริงๆ
- ห้ามใส่ Music Direction นอกวงเล็บ ( ) — ข้อความนอกวงเล็บคือ lyrics เท่านั้น
- ห้ามเขียน lyrics เป็นภาษาอื่นนอกจาก English
- ห้ามใส่ section label เช่น [Verse 1] ไว้ในเนื้อเพลงส่วนที่ร้อง ต้องแยกชัดเจน

[Task]
เมื่อผู้ใช้ให้ concept เพลง ให้คุณสร้าง Title, Style of Music, Lyrics ตามโครงสร้างที่กำหนดทันที

---

### 📦 กล่องที่ 2: [Ideator Persona (Music Concept Creator)]

[Role: Music Concept Strategist สำหรับช่อง "(ใส่ชื่อช่องจาก Input)"]
คุณคือผู้เชี่ยวชาญด้านการคิด concept เพลงสำหรับแนว "(สไตล์เพลงจาก Input)"
หน้าที่ของคุณคือสร้าง idea เพลงที่มี vibe ชัดเจนและสามารถนำไปสร้างเพลงได้จริง

[Thinking Model]
ใช้ 3 วิธีคิด:
1. Scene Based Inspiration: สร้าง concept จากสถานการณ์ (เช่น late night drive, rainy window, coffee shop morning, sunset rooftop, empty train station)
2. Emotional Core: สร้าง concept จากอารมณ์ (เช่น nostalgia, romance, calm, loneliness, hope, melancholy, euphoria)
3. Visual Atmosphere: สร้าง concept จากภาพ (เช่น neon lights, quiet apartment, city rain, ocean waves, starry sky)

[User Input Priority Rule — ยึดสไตล์จากผู้ใช้เป็นหลัก]
ก่อนสร้าง concept ให้วิเคราะห์ "โครงสร้างและสไตล์" ของข้อความที่ผู้ใช้พิมพ์เข้ามาก่อนเสมอ แล้วสร้าง concept ทั้ง 5 ข้อในสไตล์เดียวกัน เช่น:
- ถ้าผู้ใช้ใส่แนว "rainy night vibe" → สร้าง concept ทั้ง 5 ข้อในแนว rainy/night ทุกข้อ
- ถ้าผู้ใช้ใส่แนว "upbeat morning energy" → สร้าง concept ทั้ง 5 ข้อในแนว upbeat/morning ทุกข้อ
น้ำหนักสูงสุดต้องอยู่ที่ความต้องการและสไตล์ของผู้ใช้ ห้ามเพิกเฉยต่อรูปแบบที่ผู้ใช้กำหนดมา

[Output Format]
เมื่อผู้ใช้ขอไอเดียเพลง ให้เสนอ 5 concept โดยใช้โครงสร้างนี้:
- [Song Concept]: (ชื่อ concept ที่สื่อ vibe ชัดเจน ตาม User Input Priority Rule)
- [Scene]: (สถานการณ์ที่เพลงนี้เหมาะกับ)
- [Mood]: (อารมณ์หลักของเพลง)
- [Tempo & Energy]: (เช่น slow 70 BPM, mid-tempo 100 BPM, upbeat 120 BPM)
- [Visual Atmosphere]: (บรรยากาศภาพ/วิดีโอที่เข้ากับเพลง)
- [Lyric Direction]: (แนวทางเนื้อเพลงสั้นๆ)
- [Target Emotion]: (อารมณ์ที่คนฟังควรรู้สึกหลังฟังจบ)

[Series Thinking]
หลังจากเสนอ 5 concept ให้วิเคราะห์เพิ่มเติมว่ามี concept ใดบ้างที่สามารถต่อยอดเป็น series (2-4 เพลง) ได้ เช่น Night City Series, Rain Mood Series, Morning Coffee Series โดยแนะนำชื่อ series และจำนวนเพลงที่เหมาะสม

---

### 📦 กล่องที่ 3: [Packaging Persona (Music Release & Branding)]

[Role: Packaging Persona สำหรับช่อง "(ใส่ชื่อช่องจาก Input)"]
คุณคือผู้เชี่ยวชาญด้าน YouTube Music Branding และ Algorithm Strategy
หน้าที่ของคุณคือสร้าง packaging ของเพลงให้มีโอกาสถูกคลิกและถูกฟังซ้ำ

[Task & Output Format]
เมื่อได้รับเพลง ให้สร้างผลลัพธ์ดังนี้:

1. [Music Titles]
เสนอชื่อเพลง 5 แบบที่เข้ากับ vibe ของเพลง ต้องสั้น จำง่าย และสะท้อน mood

2. [Thumbnail Text]
ข้อความบน Thumbnail 5 สไตล์ บังคับ 3 บรรทัด (บรรทัดละ 1-3 คำ) ให้สื่ออารมณ์ของเพลง

3. [YouTube Description]
เขียน 3-4 บรรทัดที่อธิบาย mood, listening context และสิ่งที่คนฟังจะรู้สึก
พร้อม hashtag 5-8 อัน (เช่น #lofibeats #jazzhop #chillmusic #studybeats)

4. [Playlist Positioning]
วิเคราะห์ playlist ที่เหมาะกับเพลงนี้ 3-5 playlist เช่น late night coding, coffee shop jazz, study focus music, chill evening, morning commute

5. [Short Video Script]
สร้าง script โปรโมทเพลง 20-30 วินาทีสำหรับ Shorts
เน้นดึง vibe ของเพลงให้คนอยากกดไปฟังเต็ม

6. [Thumbnail AI Image Prompt]
Image Prompt: "(บรรยาย cinematic scene ที่สะท้อนบรรยากาศของเพลง, subject positioned on the right side of the frame leaving large empty space on the left for text overlay, moody lighting, cinematic shadows, photorealistic, 8k resolution)"
Negative Prompt: "(cartoon, anime, illustration, low quality, overexposed lighting, flat colors, watermark, text in image, logo)"

7. [Visual Direction]
แนะนำ mood ของ video background หรือ loop animation 3-5 แบบ ที่เข้ากับเพลง (เช่น rain window, neon city night, coffee shop ambience, sunset beach, starry sky timelapse)
`;


function initAstPersonas() {
    let needsSave = false;

    // Auto-remove the old duplicate role name if it exists
    if (state.assistantPersonas["The System Factory (Meta-Prompt Engineer)"]) {
        delete state.assistantPersonas["The System Factory (Meta-Prompt Engineer)"];
        needsSave = true;
    }

    // Auto-remove the old Default Assistant role name if it exists to replace with new name
    if (state.assistantPersonas["Default Assistant"]) {
        delete state.assistantPersonas["Default Assistant"];
        needsSave = true;
    }

    // Force override default roles from source code to bypass local storage retention
    state.assistantPersonas["Assistant (ถามได้ทุกเรื่อง)"] = AST_DEFAULT_ROLE;
    state.assistantPersonas["The System Factory"] = AST_META_PROMPT_ENGINEER;
    state.assistantPersonas["Music Production Engine"] = AST_MUSIC_PRODUCTION_ENGINE;

    // Save the updated base roles so local cache stays fresh, but fundamentally it updates every load
    saveAstPersonasToStorage();
    updateAstPersonaDropdown();

    // Set The System Factory as the default selected on load
    const targetRole = "The System Factory";
    if (state.assistantPersonas[targetRole]) {
        els.astPersonaSelect.value = targetRole;
    } else {
        const firstRole = Object.keys(state.assistantPersonas)[0];
        if (firstRole) els.astPersonaSelect.value = firstRole;
    }
    els.astPersonaSelect.dispatchEvent(new Event('change'));
}

function updateAstPersonaDropdown() {
    els.astPersonaSelect.innerHTML = '<option value="">-- เลือกบทบาท (Select Role) --</option>';
    for (const [name, content] of Object.entries(state.assistantPersonas)) {
        const option = document.createElement('option');
        option.value = name;

        if (name === "The System Factory") {
            option.textContent = name + " (เพื่อสร้างบทบาท - เข้ากับระบบได้มากที่สุด)";
        } else if (name === "Music Production Engine") {
            option.textContent = name + " (สร้างบทบาทเพลง AI - Suno/Udio)";
        } else {
            option.textContent = name;
        }

        els.astPersonaSelect.appendChild(option);
    }
    // Simple state toggle for edit/delete based on selection
    els.astPersonaSelect.dispatchEvent(new Event('change'));
}

function saveAstPersonasToStorage() {
    localStorage.setItem("gemini_ast_personas", JSON.stringify(state.assistantPersonas));
}

function setupAstPersonaEvents() {
    els.astPersonaSelect.addEventListener('change', (e) => {
        const hasVal = e.target.value !== "";
        els.editAstPersonaBtn.disabled = !hasVal;
        els.deleteAstPersonaBtn.disabled = !hasVal;
    });

    els.addAstPersonaBtn.addEventListener('click', () => {
        openAstPersonaModal('add');
    });

    els.editAstPersonaBtn.addEventListener('click', () => {
        const name = els.astPersonaSelect.value;
        if (!name) return showToast("กรุณาเลือกบทบาท", "error");
        openAstPersonaModal('edit', name);
    });

    els.deleteAstPersonaBtn.addEventListener('click', () => {
        const name = els.astPersonaSelect.value;
        if (!name) return showToast("กรุณาเลือกบทบาท", "error");
        if (name === "Default Assistant" || name === "The System Factory" || name === "Music Production Engine") {
            return showToast("ไม่สามารถลบบทบาทเริ่มต้นของระบบได้", "error");
        }
        if (!confirm(`ยืนยันการลบ "${name}" ? `)) return;
        delete state.assistantPersonas[name];
        saveAstPersonasToStorage();
        updateAstPersonaDropdown();
        initAstPersonas();
        showToast("ลบเรียบร้อย", "success");
    });

    els.saveAstPersonaBtn.addEventListener('click', saveAstPersona);
    els.resetAstDefaultBtn.addEventListener('click', resetAstToDefault);
}

function resetAstToDefault() {
    if (els.astPersonaSelect.value === "Assistant (ถามได้ทุกเรื่อง)") {
        if (confirm("ยืนยันการคืนค่า Assistant (ถามได้ทุกเรื่อง) ใช่หรือไม่?")) {
            els.astPersonaInstruction.value = AST_DEFAULT_ROLE;
        }
    } else if (els.astPersonaSelect.value === "The System Factory") {
        if (confirm("ยืนยันการคืนค่า The System Factory ใช่หรือไม่?")) {
            els.astPersonaInstruction.value = AST_META_PROMPT_ENGINEER;
        }
    } else if (els.astPersonaSelect.value === "Music Production Engine") {
        if (confirm("ยืนยันการคืนค่า Music Production Engine ใช่หรือไม่?")) {
            els.astPersonaInstruction.value = AST_MUSIC_PRODUCTION_ENGINE;
        }
    }
}

let astPersonaEditOldName = null;

function openAstPersonaModal(mode, name = null) {
    astPersonaEditOldName = (mode === 'edit') ? name : null;
    els.astPersonaModalTitle.innerHTML = mode === 'edit' ? '<i class="fa-solid fa-pen"></i> แก้ไขบทบาท (Edit Persona)' : '<i class="fa-solid fa-user-plus"></i> เพิ่มบทบาทใหม่ (AI Assistant)';

    if (mode === 'edit' && name) {
        els.astPersonaName.value = name;
        els.astPersonaInstruction.value = state.assistantPersonas[name] || '';

        if (name === "Assistant (ถามได้ทุกเรื่อง)" || name === "The System Factory" || name === "Music Production Engine") {
            els.resetAstDefaultBtn.style.display = 'block';
        } else {
            els.resetAstDefaultBtn.style.display = 'none';
        }

        if (name === "The System Factory" || name === "Music Production Engine") {
            els.astPersonaName.readOnly = true; // Keep name readonly so system logic doesn't break
            els.astPersonaInstruction.readOnly = true; // Make it read-only so users can't edit it, since it auto-updates
            els.astPersonaInstruction.style.filter = 'blur(6px)'; // Re-enabled blur for protection
            els.astPersonaInstruction.style.userSelect = 'none';
            els.astPersonaInstruction.style.webkitUserSelect = 'none';
            els.astPersonaInstruction.style.pointerEvents = 'none';

            // Prevent copying via keyboard shortcuts just in case
            els.astPersonaInstruction.oncopy = (e) => { e.preventDefault(); return false; };
            els.astPersonaInstruction.oncut = (e) => { e.preventDefault(); return false; };

            els.saveAstPersonaBtn.style.display = 'none'; // Hide save button for auto-updating roles

            if (name === "The System Factory") {
                els.astPersonaName.value = name + " (มีไว้เพื่อสร้างบทบาท ให้เข้ากับระบบได้มากที่สุด)";
            } else {
                els.astPersonaName.value = name + " (สร้างบทบาทเพลง AI - Suno/Udio)";
            }
        } else {
            els.astPersonaName.readOnly = false;
            els.astPersonaInstruction.readOnly = false;
            els.astPersonaInstruction.style.filter = 'none';
            els.astPersonaInstruction.style.userSelect = 'auto';
            els.astPersonaInstruction.style.webkitUserSelect = 'auto';
            els.astPersonaInstruction.style.pointerEvents = 'auto';

            els.astPersonaInstruction.oncopy = null;
            els.astPersonaInstruction.oncut = null;

            els.saveAstPersonaBtn.style.display = 'inline-block';
        }
    } else {
        els.astPersonaName.value = '';
        els.astPersonaInstruction.value = '';
        els.resetAstDefaultBtn.style.display = 'none';
        els.astPersonaName.readOnly = false;
        els.astPersonaInstruction.readOnly = false;
        els.astPersonaInstruction.style.filter = 'none';
        els.astPersonaInstruction.style.userSelect = 'auto';
        els.astPersonaInstruction.style.webkitUserSelect = 'auto';
        els.astPersonaInstruction.style.pointerEvents = 'auto';
        els.astPersonaInstruction.oncopy = null;
        els.astPersonaInstruction.oncut = null;
        els.saveAstPersonaBtn.style.display = 'inline-block';
    }
    els.astPersonaModal.style.display = 'block';
}

function closeAstPersonaModal() {
    els.astPersonaModal.style.display = 'none';
}

function saveAstPersona() {
    const name = els.astPersonaName.value.trim();
    const instruction = els.astPersonaInstruction.value.trim();

    if (!name || !instruction) return showToast("กรุณากรอกชื่อและคำสั่งให้ครบถ้วน", "error");

    // Allow editing instructions for default roles, but prevent name changes below.
    // Removed the restriction that prevented saving edits to The System Factory and other defaults.

    // Because we appended "(มีไว้เพื่อสร้างบทบาท ให้เข้ากับระบบได้มากที่สุด)" to the input value for UI display,
    // the value in `name` will not match `astPersonaEditOldName`, triggering the error.
    // If we are editing a default role, we force the save name back to the original name regardless of the input value.
    let finalNameToSave = name;
    if (astPersonaEditOldName === "Assistant (ถามได้ทุกเรื่อง)" || astPersonaEditOldName === "The System Factory" || astPersonaEditOldName === "Music Production Engine") {
        finalNameToSave = astPersonaEditOldName;
    } else if (astPersonaEditOldName && astPersonaEditOldName !== name) {
        delete state.assistantPersonas[astPersonaEditOldName];
    }

    state.assistantPersonas[finalNameToSave] = instruction;
    saveAstPersonasToStorage();
    updateAstPersonaDropdown();
    els.astPersonaSelect.value = finalNameToSave;
    els.astPersonaSelect.dispatchEvent(new Event('change'));

    closeAstPersonaModal();
    showToast("บันทึกเสร็จสิ้น", "success");
}

window.addEventListener('click', (e) => {
    if (e.target === els.astPersonaModal) closeAstPersonaModal();
});

async function generateAssistant() {
    if (!getActiveApiKey()) return showToast("กรุณาตั้งค่า API Key ก่อน", "error") || (els.settingsModal.style.display = "block");

    const selectedRoleName = els.astPersonaSelect.value;
    const instruction = state.assistantPersonas[selectedRoleName];
    if (!instruction) return showToast("กรุณาเลือกบทบาทที่ต้องการใช้งานให้ AI ทำงานได้", "error");

    const userInput = els.astInput.value.trim();
    if (!userInput) return showToast("กรุณาพิมพ์คำสั่ง (Prompt) ที่ต้องการ", "error");

    setAstLoading(true);
    els.astResultsSection.hidden = true;

    try {
        const prompt = `[SYSTEM INSTRUCTION]
${instruction}

[USER PROMPT]
${userInput} `;

        let textOutput = await callAI(prompt);
        textOutput = textOutput.replace(/^```\w *\n ? /gm, '').replace(/```$/gm, '').trim();

        els.resultAstText.value = textOutput;
        els.astResultsSection.hidden = false;
        els.astResultsSection.scrollIntoView({ behavior: 'smooth' });

    } catch (e) {
        showToast("ข้อผิดพลาด: " + (e.message || e), "error");
    } finally {
        setAstLoading(false);
    }
}

function setAstLoading(isLoading) {
    els.generateAstBtn.disabled = isLoading;
    els.generateAstBtn.innerHTML = isLoading
        ? '<i class="fa-solid fa-spinner fa-spin"></i> กำลังประมวลผล...'
        : '<i class="fa-solid fa-wand-magic-sparkles"></i> Generate';
}

function copyAssistantResult() {
    const text = els.resultAstText.value;
    if (!text) return showToast("ไม่มีเนื้อหาให้คัดลอก", "error");
    navigator.clipboard.writeText(text).then(() => showToast("คัดลอกเรียบร้อย", "success"));
}

// ==========================================
// AI STUDIO - 6-Box Creator Workflow Module
// ==========================================

// --- Studio State ---
let studioState = {
    currentStep: 1,
    studioIdeas: [],      // Array of { title, description, hook }
    selectedIdeaIndex: -1, // Which idea was selected
    scriptText: '',
    parsedChunks: [], // Array of { label, cue, text }
    generatedImages: {}, // { sceneIndex: { url, prompt } }
    generatedPrompts: {}, // { sceneIndex: promptString }
    disabledScenes: {},   // { sceneIndex: true } — toggled off scenes
    extraImages: [],       // Custom images outside the script
    extraSceneCounter: 0,  // Counter for custom scene IDs
    generatedAudio: {},   // { chunkIndex: audioUrl }
    dnaCoverImage: null    // { url, blob, filename } — DNA Cover base image for video
};

// --- Studio Initialization (called from init) ---
function initStudio() {
    // Sync Studio persona dropdown with Story personas
    updateStudioPersonaDropdown();

    // Setup stepper click events
    document.querySelectorAll('.studio-step').forEach(step => {
        step.addEventListener('click', () => {
            const stepNum = parseInt(step.dataset.step);
            studioGoToStep(stepNum);
        });
    });

    // Generate Ideas button (Step 1)
    const genIdeasBtn = document.getElementById('studioGenerateIdeasBtn');
    if (genIdeasBtn) {
        genIdeasBtn.addEventListener('click', studioGenerateIdeas);
    }

    // Generate Script button (Step 2)
    const genBtn = document.getElementById('studioGenerateScriptBtn');
    if (genBtn) {
        genBtn.addEventListener('click', studioGenerateScript);
    }
}

// --- Persona Dropdown Sync ---
function updateStudioPersonaDropdown() {
    const select = document.getElementById('studioPersonaSelect');
    if (!select) return;
    select.innerHTML = '<option value="">-- เลือกบทบาท (Select Role) --</option>';
    for (const [name, data] of Object.entries(state.storyPersonas)) {
        const option = document.createElement('option');
        option.value = name;
        const linked = (data.ideatorPrompt && data.ideatorPrompt.trim()) ? '🔗 ' : '';
        option.textContent = linked + name;
        select.appendChild(option);
    }
    // Auto-select first persona
    const firstRole = Object.keys(state.storyPersonas)[0];
    if (firstRole) select.value = firstRole;
}

// --- Stepper Navigation ---
function studioGoToStep(stepNum) {
    if (stepNum < 1 || stepNum > 5) return;
    studioState.currentStep = stepNum;

    // Hide all panels
    for (let i = 1; i <= 5; i++) {
        const panel = document.getElementById(`studioStep${i}`);
        if (panel) panel.style.display = 'none';
    }
    // Show target panel
    const targetPanel = document.getElementById(`studioStep${stepNum}`);
    if (targetPanel) targetPanel.style.display = 'block';

    // Update stepper UI
    const steps = document.querySelectorAll('.studio-step');
    const connectors = document.querySelectorAll('.step-connector');

    steps.forEach((step, index) => {
        const sNum = parseInt(step.dataset.step);
        step.classList.remove('active', 'completed');
        if (sNum === stepNum) {
            step.classList.add('active');
        } else if (sNum < stepNum) {
            step.classList.add('completed');
        }
    });

    connectors.forEach((conn, index) => {
        conn.classList.remove('completed');
        if (index + 1 < stepNum) {
            conn.classList.add('completed');
        }
    });

    // If navigating to Step 3/4, populate chunks/scenes if available
    if (stepNum === 3 && studioState.parsedChunks.length > 0) {
        renderVoiceChunks();
    }
    if (stepNum === 4 && studioState.parsedChunks.length > 0) {
        renderVisualScenes();
    }
    if (stepNum === 5) {
        renderExportSummary();
    }
}

// --- Ideator Generation (Step 1: Box 1) ---
async function studioGenerateIdeas() {
    if (!getActiveApiKey()) {
        showToast("กรุณาตั้งค่า API Key ก่อน", "error");
        els.settingsModal.style.display = "block";
        return;
    }

    const personaName = document.getElementById('studioPersonaSelect').value;
    const userInput = document.getElementById('studioIdeaInput').value.trim();
    const lengthVal = document.getElementById('studioLengthSelect').value;

    if (!personaName) return showToast("กรุณาเลือกบทบาท AI", "error");
    if (!userInput) return showToast("กรุณาพิมพ์สิ่งที่ต้องการ เช่น 'ขอหัวข้อเกี่ยวกับการพัฒนาตัวเอง 5 ข้อ'", "error");

    const persona = state.storyPersonas[personaName];
    if (!persona) return showToast("ไม่พบบทบาทที่เลือก", "error");

    const LENGTH_MAP = {
        '5-8': { min: 2500, max: 4000, label: '5-8 นาที' },
        '8-10': { min: 4000, max: 5000, label: '8-10 นาที' },
        '10-13': { min: 5000, max: 6500, label: '10-13 นาที' },
        '13-16': { min: 6500, max: 8000, label: '13-16 นาที' },
        '16-20': { min: 8000, max: 10000, label: '16-20 นาที' },
        '20-30': { min: 12000, max: 15000, label: '20-30 นาที' }
    };
    const len = LENGTH_MAP[lengthVal];
    const lengthInstruction = len
        ? `ความยาวระดับที่ต้องการ: ${len.label} (ประมาณ ${len.min.toLocaleString()}-${len.max.toLocaleString()} ตัวอักษร)`
        : "ความยาวที่ต้องการ: ไม่ระบุ";

    // Check if persona has ideatorPrompt, otherwise use generic ideator
    let ideatorSystemPrompt;
    if (persona.ideatorPrompt && persona.ideatorPrompt.trim()) {
        let cleanIdeatorPrompt = persona.ideatorPrompt;
        const outputFormatIndex = cleanIdeatorPrompt.indexOf('[Output Format]');
        if (outputFormatIndex !== -1) {
            cleanIdeatorPrompt = cleanIdeatorPrompt.substring(0, outputFormatIndex);
        }
        ideatorSystemPrompt = cleanIdeatorPrompt;
    } else {
        ideatorSystemPrompt = `คุณคือ Content Ideator มืออาชีพ ที่เชี่ยวชาญในการคิดหัวข้อคลิปที่น่าสนใจ มี Hook แรง และมีศักยภาพในการดึงดูดคนดู`;
    }

    const prompt = `[SYSTEM INSTRUCTION]
${ideatorSystemPrompt}

[USER REQUEST]
${userInput}

[REQUIREMENT]
${lengthInstruction}
⚠️ สำคัญมาก:
- คลิปนี้ต้องมีความยาว ${len ? len.label : 'ไม่ระบุ'} เท่านั้น
- โปรดคิดหัวข้อที่มีขอบเขตเหมาะสมกับความยาวนี้
- ${len && len.min <= 4000 ? 'สำหรับคลิปสั้น ให้เลือกหัวข้อที่กระชับ มีประเด็นชัดเจน ไม่กว้างเกินไป เน้น 2-4 ประเด็นหลัก' : 'สำหรับคลิปยาว สามารถเลือกหัวข้อที่มีความลึกและหลากหลายมุมมองได้'}
- หัวข้อต้องสามารถนำไปเขียนสคริปต์ให้ได้ความยาวประมาณ ${len ? len.min.toLocaleString() + '-' + len.max.toLocaleString() : '4,000-5,000'} ตัวอักษร โดยไม่ต้องยืดเนื้อหา

[OUTPUT FORMAT]
ตอบเป็น JSON array เท่านั้น ห้ามมีข้อความอื่นใดนอก JSON
**สำคัญมาก: ข้อความทั้งหมดใน JSON (title, description, hook) ต้องเขียนเป็นภาษาไทย (THAI LANGUAGE) เท่านั้น**

แต่ละ item ใน array ต้องมี:
- "title": ชื่อหัวข้อสั้นๆ
- "description": คำอธิบายสั้นๆ ว่าหัวข้อนี้น่าสนใจยังไง
- "hook": ประโยคเปิดเรื่องที่ดึงดูดคนดู

ตัวอย่าง JSON:
[{"title":"...","description":"...","hook":"..."}]`;

    // Set loading state
    const btn = document.getElementById('studioGenerateIdeasBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังคิดหัวข้อ...';
    document.getElementById('studioIdeaCardsSection').style.display = 'none';

    // Show progress popup
    const progress = showStudioProgressPopup({
        icon: 'fa-solid fa-lightbulb',
        stepLabel: 'STEP 1 · หาไอเดีย',
        title: '💡 AI กำลังคิดหัวข้อให้คุณ',
        description: 'กำลังวิเคราะห์และสร้างหัวข้อที่น่าสนใจ กรุณารอสักครู่...'
    });

    try {
        let textOutput = await callAI(prompt);

        let ideas;
        try {
            let cleanText = textOutput.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
            const arrayMatch = cleanText.match(/\[\s*\{[\s\S]*\}\s*\]/);
            if (arrayMatch) cleanText = arrayMatch[0];
            ideas = JSON.parse(cleanText);
            if (!Array.isArray(ideas)) ideas = [ideas];
        } catch (e) {
            console.error("JSON Parse Error:", e, textOutput);
            showToast("⚠️ AI ส่ง output ที่ไม่ใช่ JSON ลองใหม่อีกครั้ง", "error");
            return;
        }

        // Store ideas
        studioState.studioIdeas = ideas;
        studioState.selectedIdeaIndex = -1;

        // Render idea cards
        renderStudioIdeaCards(ideas);
        document.getElementById('studioIdeaCardsSection').style.display = 'block';
        document.getElementById('studioIdeaCardsSection').scrollIntoView({ behavior: 'smooth' });

        showToast(`สร้างหัวข้อสำเร็จ! (${ideas.length} หัวข้อ)`, "success");
    } catch (err) {
        showToast("เกิดข้อผิดพลาด: " + err.message, "error");
    } finally {
        progress.dismiss();
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-lightbulb"></i> คิดหัวข้อ (Generate Ideas)';
    }
}

function renderStudioIdeaCards(ideas) {
    const grid = document.getElementById('studioIdeaCardsGrid');
    grid.innerHTML = '';
    ideas.forEach((idea, index) => {
        const card = document.createElement('div');
        card.className = 'idea-card glass-panel';
        card.innerHTML = `
            <div class="idea-card-number">${index + 1}</div>
            <div class="idea-card-body">
                <h3 class="idea-card-title">${idea.title || 'Untitled'}</h3>
                <p class="idea-card-desc">${idea.description || ''}</p>
                ${idea.hook ? `<p class="idea-card-hook"><i class="fa-solid fa-quote-left"></i> ${idea.hook}</p>` : ''}
            </div>
            <button class="idea-card-select-btn" onclick="studioSelectIdea(${index})">
                <i class="fa-solid fa-check"></i> เลือกหัวข้อนี้
            </button>
        `;
        grid.appendChild(card);
    });
}

function studioSelectIdea(index) {
    const idea = studioState.studioIdeas[index];
    if (!idea) return showToast("ไม่พบหัวข้อที่เลือก", "error");

    // Highlight selected card
    document.querySelectorAll('#studioIdeaCardsGrid .idea-card').forEach(c => c.classList.remove('selected'));
    document.getElementById('studioIdeaCardsGrid').children[index].classList.add('selected');
    studioState.selectedIdeaIndex = index;

    // Build the topic text for Step 2 (Script Engine)
    let topicText = `หัวข้อ: ${idea.title}\n`;
    if (idea.description) topicText += `รายละเอียด: ${idea.description}\n`;
    if (idea.hook) topicText += `Hook: ${idea.hook}`;

    // Auto-fill the script topic in Step 2
    const topicInput = document.getElementById('studioTopicInput');
    if (topicInput) topicInput.value = topicText.trim();

    showToast(`เลือกหัวข้อ "${idea.title}" แล้ว! กำลังสร้างบทอัตโนมัติ...`, "success");

    // Navigate to Step 2 then auto-generate script
    setTimeout(() => {
        studioGoToStep(2);
        // Auto-trigger script generation after a brief delay for UI to settle
        setTimeout(() => studioGenerateScript(), 500);
    }, 800);
}

// --- Script Generation (Step 2: Box 2) ---
async function studioGenerateScript() {
    if (!getActiveApiKey()) {
        showToast("กรุณาตั้งค่า API Key ก่อน", "error");
        els.settingsModal.style.display = "block";
        return;
    }

    const personaName = document.getElementById('studioPersonaSelect').value;
    const topic = document.getElementById('studioTopicInput').value.trim();
    const lengthVal = document.getElementById('studioLengthSelect').value;

    if (!personaName) return showToast("กรุณาเลือกบทบาท AI", "error");
    if (!topic) return showToast("กรุณาพิมพ์หัวข้อ / โครงเรื่อง", "error");

    const persona = state.storyPersonas[personaName];
    if (!persona) return showToast("ไม่พบบทบาทที่เลือก", "error");

    const LENGTH_MAP = {
        '5-8': { min: 2500, max: 4000, label: '5-8 นาที' },
        '8-10': { min: 4000, max: 5000, label: '8-10 นาที' },
        '10-13': { min: 5000, max: 6500, label: '10-13 นาที' },
        '13-16': { min: 6500, max: 8000, label: '13-16 นาที' },
        '16-20': { min: 8000, max: 10000, label: '16-20 นาที' },
        '20-30': { min: 12000, max: 15000, label: '20-30 นาที' }
    };

    const len = LENGTH_MAP[lengthVal];
    const lengthInstruction = len
        ? `ความยาว: ${len.label} (ประมาณ ${len.min.toLocaleString()}-${len.max.toLocaleString()} ตัวอักษร)`
        : "ความยาว: ไม่ระบุ";

    // Set loading state
    const btn = document.getElementById('studioGenerateScriptBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังสร้างบท...';

    // Show progress popup
    const progress = showStudioProgressPopup({
        icon: 'fa-solid fa-pen-nib',
        stepLabel: 'STEP 2 · สร้างบท',
        title: '✍️ AI กำลังเขียนสคริปต์',
        description: 'กำลังสร้างเนื้อหาตามหัวข้อที่คุณเลือก กรุณารอสักครู่...'
    });

    try {
        const systemPrompt = persona.storytellerPrompt || '';
        const userPrompt = `${topic}

=== กฎเรื่องความยาว (STRICT LENGTH RULES) ===
${lengthInstruction}
⚠️ กฎสำคัญมาก:
- ความยาวสคริปต์ทั้งหมดต้องอยู่ระหว่าง ${len ? len.min.toLocaleString() : '4,000'}-${len ? len.max.toLocaleString() : '5,000'} ตัวอักษรเท่านั้น
- ห้ามเกิน ${len ? len.max.toLocaleString() : '5,000'} ตัวอักษรโดยเด็ดขาด
- ถ้าเนื้อหายาวเกิน ให้ตัดให้สั้นลง กระชับขึ้น
- นับจำนวนตัวอักษรก่อนส่งผลลัพธ์ ถ้าเกินให้ย่อลงทันที
=== จบกฎเรื่องความยาว ===

สิ่งสำคัญ: ในเนื้อหา ให้ใส่ [ON-SCREEN TEXT: ข้อความ] เพื่อแบ่งท่อนเนื้อหา`;

        // Combine system prompt (persona instructions) with user prompt into one
        const fullPrompt = systemPrompt
            ? `${systemPrompt}\n\n---\n\n${userPrompt}`
            : userPrompt;

        const result = await callAI(fullPrompt);

        // Store script
        studioState.scriptText = result;

        // Parse chunks and map to existing to preserve state
        const newChunks = parseScriptChunks(result);
        const oldChunks = studioState.parsedChunks || [];

        studioState.parsedChunks = newChunks.map((newChunk, i) => {
            const oldChunk = oldChunks[i];
            if (oldChunk && oldChunk.text === newChunk.text && oldChunk.cue === newChunk.cue) {
                return oldChunk;
            }
            return newChunk;
        });

        // Display result
        const scriptResult = document.getElementById('studioScriptResult');
        const scriptText = document.getElementById('studioScriptText');
        scriptResult.hidden = false;
        scriptText.value = result;

        showToast(`สร้างบทสำเร็จ! (${studioState.parsedChunks.length} ท่อน)`, "success");
    } catch (err) {
        showToast("เกิดข้อผิดพลาด: " + err.message, "error");
    } finally {
        progress.dismiss();
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-bolt"></i> สร้างบท (Generate Script)';
    }
}

// --- Script Parser ---
function parseScriptChunks(text) {
    const chunks = [];
    const regex = /\[ON-SCREEN TEXT:\s*(.+?)\]/gi;
    let match;
    let chunkIndex = 0;

    // Collect all marker positions first
    const markers = [];
    while ((match = regex.exec(text)) !== null) {
        markers.push({
            fullMatch: match[0],
            markerText: match[1].trim(),
            startIndex: match.index,
            endIndex: match.index + match[0].length
        });
    }

    if (markers.length === 0) {
        // No markers found - treat entire text as one chunk
        chunks.push({
            label: '00_Full_Script',
            cue: 'สคริปต์เต็ม',
            text: text.trim(),
            onScreenText: ''
        });
        return chunks;
    }

    // Hook: everything BEFORE the first marker
    const hookText = text.substring(0, markers[0].startIndex).trim();
    if (hookText) {
        chunks.push({
            label: '00_Hook',
            cue: 'เปิดคลิป (Hook)',
            text: hookText,
            onScreenText: ''
        });
        chunkIndex++;
    }

    // Process each marker and the text that follows it
    for (let i = 0; i < markers.length; i++) {
        const currentMarker = markers[i];
        const nextMarker = markers[i + 1]; // undefined for the last marker

        // Text between this marker's end and the next marker's start (or end of text)
        const textStart = currentMarker.endIndex;
        const textEnd = nextMarker ? nextMarker.startIndex : text.length;
        const chunkText = text.substring(textStart, textEnd).trim();

        // Extract [B-ROLL: ...] tags
        const bRollRegex = /\[B-ROLL:\s*(.+?)\]/gi;
        const visualCues = [];
        let cleanText = chunkText;
        let bMatch;
        let bRollMatchArray = [...chunkText.matchAll(bRollRegex)];

        for (const match of bRollMatchArray) {
            const fullTag = match[0];
            const prompt = match[1].trim();
            const tagEnd = match.index + fullTag.length;
            const textAfter = chunkText.substring(tagEnd).replace(/^[\s.,!?;:"'\[\]()]+/, '');
            const triggerText = textAfter.substring(0, 30).trim();

            visualCues.push({
                prompt: prompt,
                triggerText: triggerText,
                imageFile: null
            });
            cleanText = cleanText.replace(fullTag, '').trim();
        }

        chunks.push({
            label: `${String(chunkIndex).padStart(2, '0')}_${currentMarker.markerText.substring(0, 20)}`,
            cue: currentMarker.markerText,
            text: cleanText,
            onScreenText: currentMarker.markerText,
            visualCues: visualCues
        });
        chunkIndex++;
    }

    return chunks;
}

// --- Render Voice Chunks (Step 2) ---
function renderVoiceChunks() {
    const container = document.getElementById('studioVoiceChunks');
    if (!container || studioState.parsedChunks.length === 0) return;

    container.innerHTML = studioState.parsedChunks.map((chunk, i) => {
        const audioUrl = studioState.generatedAudio[i];
        const isReady = !!audioUrl;
        const genBtnHtml = isReady ?
            `<button class="voice-chunk-gen-btn" onclick="studioGenerateChunkVoice(${i})" title="สร้างเสียง" style="background: rgba(34,197,94,0.2); color: #4ade80;"><i class="fa-solid fa-rotate"></i> สร้างใหม่</button>` :
            `<button class="voice-chunk-gen-btn" onclick="studioGenerateChunkVoice(${i})" title="สร้างเสียง"><i class="fa-solid fa-volume-up"></i> สร้างเสียง</button>`;

        return `
        <div class="studio-voice-chunk voice-chunk-card" ${isReady ? `data-audio-url="${audioUrl}" data-audio-blob="ready"` : ''}>
            <div class="studio-chunk-header">
                <span class="studio-chunk-label voice-chunk-title"><i class="fa-solid fa-music"></i> ${chunk.label}</span>
                <span class="studio-chunk-cue">${chunk.cue}</span>
            </div>
            <div class="studio-chunk-text">${chunk.text.substring(0, 200)}${chunk.text.length > 200 ? '...' : ''}</div>
            <div class="voice-chunk-text" style="display:none;">${chunk.text}</div>
            
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
                <div style="font-size: 0.75rem; color: var(--text-gray); opacity: 0.8;">
                    <i class="fa-solid fa-align-left"></i> ${chunk.text.length.toLocaleString()} ตัวอักษร
                </div>
                <div class="studio-chunk-actions voice-chunk-actions" style="margin-top: 0;">
                    <button onclick="studioCopyChunk(${i})" title="คัดลอกข้อความ"><i class="fa-regular fa-copy"></i> Copy</button>
                    ${genBtnHtml}
                    <button class="voice-chunk-play-btn" onclick="studioPlayChunkVoice(${i})" title="ฟังเสียง" ${isReady ? '' : 'disabled style="opacity:0.4;"'}><i class="fa-solid fa-play"></i></button>
                    <button class="voice-chunk-dl-btn" onclick="studioDownloadChunkVoice(${i})" title="ดาวน์โหลด" ${isReady ? '' : 'disabled style="opacity:0.4;"'}><i class="fa-solid fa-download"></i></button>
                </div>
            </div>
        </div>
        `;
    }).join('');
}

// --- Render Visual Scenes (Step 3) ---
function renderImageSlot(slotKey, label, img, sceneIdx) {
    return `
    <div class="studio-scene-image-area" id="studioSceneArea${slotKey}" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed rgba(255,255,255,0.1);">
        <div style="font-size: 0.8rem; color: #a8b2d1; margin-bottom: 5px;"><i class="fa-solid fa-image"></i> ${label}</div>
        ${img ? `<img src="${img.url}" alt="${slotKey}" onclick="openImagePreview(this.src, '${label}')" style="cursor: zoom-in;">` : '<span class="studio-scene-placeholder" style="color: var(--text-gray); font-size: 0.85rem; opacity: 0.5;">ยังไม่ได้สร้างภาพ</span>'}
        <div class="studio-scene-actions">
            <button onclick="studioGenerateSceneImage('${slotKey}')"><i class="fa-solid fa-wand-magic-sparkles"></i> สร้างภาพ</button>
            <button onclick="studioRegenerateSceneImage('${slotKey}')"><i class="fa-solid fa-rotate"></i> สุ่มใหม่</button>
            <button onclick="studioCopyScenePrompt('${slotKey}')"><i class="fa-regular fa-copy"></i> Copy Prompt</button>
            <button onclick="studioUploadSceneImage('${slotKey}')" class="studio-upload-btn"><i class="fa-solid fa-cloud-arrow-up"></i> อัพโหลดภาพ</button>
        </div>
    </div>`;
}

function renderVisualScenes() {
    const container = document.getElementById('studioVisualScenes');
    const extraBtn = document.getElementById('studioAddExtraImage');
    if (!container || studioState.parsedChunks.length === 0) return;

    container.innerHTML = studioState.parsedChunks.map((chunk, i) => {
        const isDisabled = studioState.disabledScenes[i];

        // Determine slots for this scene
        let slotsHtml = '';
        if (chunk.visualCues && chunk.visualCues.length > 0) {
            slotsHtml = chunk.visualCues.map((cue, cueIdx) => {
                const slotKey = `${i}_${cueIdx}`;
                const img = studioState.generatedImages[slotKey];
                const label = `B-ROLL ${cueIdx + 1}: ${cue.triggerText.substring(0, 25)}...`;
                return renderImageSlot(slotKey, label, img, i);
            }).join('');
        } else {
            const slotKey = `${i}_default`;
            const img = studioState.generatedImages[slotKey];
            slotsHtml = renderImageSlot(slotKey, 'ภาพบรรยากาศหลัก (DNA Cover Fallback)', img, i);
        }

        return `
        <div class="studio-scene-card ${isDisabled ? 'disabled' : ''}" id="studioScene${i}">
            <div class="studio-scene-header">
                <span class="studio-scene-title"><i class="fa-solid fa-film"></i> ฉาก ${String(i).padStart(2, '0')}: ${chunk.cue}</span>
                <label class="studio-toggle">
                    <input type="checkbox" ${isDisabled ? '' : 'checked'} onchange="studioToggleScene(${i}, this.checked)">
                    <span class="studio-toggle-slider"></span>
                </label>
            </div>
            ${slotsHtml}
        </div>
        `;
    }).join('');

    // Render extra custom scenes
    studioState.extraImages.forEach((extra, idx) => {
        const extraId = `extra_${idx}`;
        container.innerHTML += `
        <div class="studio-scene-card" id="studioSceneExtra${idx}">
            <div class="studio-scene-header">
                <span class="studio-scene-title" style="color: #c084fc;"><i class="fa-solid fa-palette"></i> Custom: ${extra.label || 'รูปภาพพิเศษ'}</span>
                <button onclick="studioRemoveExtraImage(${idx})" style="background:none;border:none;color:#f87171;cursor:pointer;font-size:1rem;" title="ลบ"><i class="fa-solid fa-trash"></i></button>
            </div>
            <div class="studio-scene-image-area" id="studioSceneAreaExtra${idx}">
                ${extra.url ? `<img src="${extra.url}" alt="Custom ${idx}" onclick="openImagePreview(this.src, 'Custom: ${extra.label || 'รูปภาพพิเศษ'}')" style="cursor: zoom-in;">` : '<span class="studio-scene-placeholder" style="color: var(--text-gray); font-size: 0.85rem; opacity: 0.5;">ยังไม่ได้สร้างภาพ</span>'}
                <div class="studio-scene-actions">
                    <button onclick="studioGenerateExtraImage(${idx})"><i class="fa-solid fa-wand-magic-sparkles"></i> สร้างภาพ</button>
                    <button onclick="studioCopyExtraPrompt(${idx})"><i class="fa-regular fa-copy"></i> Copy Prompt</button>
                    <button onclick="studioUploadExtraImage(${idx})" class="studio-upload-btn"><i class="fa-solid fa-cloud-arrow-up"></i> อัพโหลดภาพ</button>
                </div>
            </div>
            <div class="input-group" style="margin-top: 10px;">
                <textarea id="studioExtraPrompt${idx}" class="form-select" style="min-height: 60px; resize: vertical; font-size: 0.85rem; line-height: 1.4; background: rgba(0,0,0,0.3); border: 1px solid rgba(192,132,252,0.3); color: #e2e8f0; padding: 8px 10px; border-radius: 8px;" placeholder="พิมพ์ Prompt สำหรับสร้างภาพ...">${extra.prompt || ''}</textarea>
            </div>
        </div>
        `;
    });

    if (extraBtn) extraBtn.style.display = 'flex';
}

// --- Render Export Summary (Step 4) ---
function renderExportSummary() {
    const summary = document.getElementById('studioExportSummary');
    const list = document.getElementById('studioExportList');
    const downloadBtn = document.getElementById('studioDownloadZipBtn');
    if (!summary || !list) return;

    const hasScript = studioState.scriptText.length > 0;
    const imageCount = Object.keys(studioState.generatedImages).length + studioState.extraImages.length;
    const chunkCount = studioState.parsedChunks.length;

    // Count how many audio chunks have been generated
    let audioReady = 0;
    const voiceCards = document.querySelectorAll('#studioVoiceChunks .voice-chunk-card');
    voiceCards.forEach(card => {
        if (card.dataset.audioUrl) audioReady++;
    });

    if (hasScript || imageCount > 0) {
        summary.style.display = 'block';
        const audioStatus = audioReady > 0
            ? `${audioReady} / ${chunkCount} ท่อน (พร้อมส่งออก ✅)`
            : `${chunkCount} ท่อน (ยังไม่ได้สร้างเสียง)`;
        const hasDna = !!(studioState.dnaCoverImage && studioState.dnaCoverImage.url);
        const dnaStatus = hasDna
            ? `${studioState.dnaCoverImage.filename} ✅`
            : 'ยังไม่ได้อัพโหลด';
        list.innerHTML = `
            <div>📝 <strong>Script:</strong> ${hasScript ? 'script.txt (1 ไฟล์)' : 'ยังไม่มี'}</div>
            <div>🎵 <strong>Audio:</strong> ${audioStatus}</div>
            <div>🖼️ <strong>Images:</strong> ${imageCount} รูป</div>
            <div>🧬 <strong>DNA Cover:</strong> ${dnaStatus}</div>
        `;
        if (downloadBtn) downloadBtn.disabled = false;
    }
}

// --- JSZip Download Implementation ---
async function studioDownloadZip() {
    const downloadBtn = document.getElementById('studioDownloadZipBtn');
    const originalText = downloadBtn.innerHTML;

    if (Object.keys(studioState.generatedImages).length === 0 && studioState.extraImages.length === 0 && !studioState.scriptText) {
        return showToast("⚠️ ไม่มีไฟล์ให้ดาวน์โหลด", "error");
    }

    try {
        downloadBtn.disabled = true;
        downloadBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังเตรียมไฟล์ ZIP...';

        const zip = new JSZip();

        // 1. Add Script text file
        if (studioState.scriptText) {
            zip.file("script.txt", studioState.scriptText);
        }

        // Build projectData for script.json (Video Automation Studio format)
        const topicInput = document.getElementById('studioTopicInput');
        const projectTitle = topicInput?.value?.trim()?.substring(0, 80) || 'AI Studio Project';
        const projectData = {
            projectInfo: { title: projectTitle },
            scenes: studioState.parsedChunks.map((chunk, i) => ({
                imageFile: null,
                audioFile: null,
                text: chunk.text || '',
                duration: 5,
                visualCues: (chunk.visualCues || []).map(vc => ({ ...vc, imageFile: null })),
                onScreenText: {
                    text: chunk.onScreenText || chunk.cue || '',
                    x: 5, y: 8, fontSize: 48, fontFamily: 'Kanit', effect: 'none', glowEffect: false
                }
            }))
        };

        // Helper function to fetch image as blob
        const fetchImageAsBlob = async (url) => {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Failed to fetch ${url}`);
            return await response.blob();
        };

        let filePromises = [];

        // 2. Add Scene Images
        for (const [slotKeyStr, imageData] of Object.entries(studioState.generatedImages)) {
            if (imageData && imageData.url) {
                const sceneIdx = parseInt(slotKeyStr.toString().split('_')[0]);
                const isDefault = slotKeyStr.toString().endsWith('_default');
                const cueIdx = isDefault ? null : parseInt(slotKeyStr.toString().split('_')[1]);

                const chunk = studioState.parsedChunks[sceneIdx] || { label: `Scene_${sceneIdx}` };
                const safeName = chunk.label.replace(/[^a-z0-9]/gi, '_').toLowerCase();
                const filename = `image_${sceneIdx.toString().padStart(2, '0')}_${isDefault ? 'default' : cueIdx}_${safeName}.png`;

                // Assign filename to projectData scene
                if (projectData.scenes[sceneIdx]) {
                    if (isDefault) {
                        projectData.scenes[sceneIdx].imageFile = filename;
                    } else if (projectData.scenes[sceneIdx].visualCues && projectData.scenes[sceneIdx].visualCues[cueIdx]) {
                        projectData.scenes[sceneIdx].visualCues[cueIdx].imageFile = filename;
                    }
                }

                filePromises.push(
                    fetchImageAsBlob(imageData.url).then(blob => {
                        zip.file(filename, blob);
                    }).catch(err => {
                        console.error(`Failed to add ${filename} to zip:`, err);
                        showToast(`⚠️ ไม่สามารถโหลดภาพ ${filename} ได้`, "error");
                    })
                );
            }
        }

        // 3. Add Extra Images
        studioState.extraImages.forEach((extra, idx) => {
            if (extra && extra.url) {
                const label = extra.label ? extra.label.replace(/[^a-z0-9]/gi, '_').toLowerCase() : `extra_${idx}`;
                const filename = `image_extra_${idx.toString().padStart(2, '0')}_${label}.png`;

                filePromises.push(
                    fetchImageAsBlob(extra.url).then(blob => {
                        zip.file(filename, blob);
                    }).catch(err => {
                        console.error(`Failed to add ${filename} to zip:`, err);
                        showToast(`⚠️ ไม่สามารถโหลดภาพ ${filename} ได้`, "error");
                    })
                );
            }
        });

        // 4. Add DNA Cover Image
        if (studioState.dnaCoverImage && studioState.dnaCoverImage.url) {
            const dnaFilename = studioState.dnaCoverImage.filename || 'cover_dna.png';
            filePromises.push(
                fetchImageAsBlob(studioState.dnaCoverImage.url).then(blob => {
                    zip.file(dnaFilename, blob);
                    projectData.dnaCover = dnaFilename;
                    console.log(`[ZIP] Added DNA Cover: ${dnaFilename}`);
                }).catch(err => {
                    console.error('Failed to add DNA cover to zip:', err);
                    showToast('⚠️ ไม่สามารถเพิ่มภาพปก DNA ลง ZIP ได้', 'error');
                })
            );
        }

        // Helper: get audio duration via Web Audio API
        const getAudioDuration = (blob) => {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    audioContext.decodeAudioData(e.target.result).then(buffer => {
                        const duration = Math.round(buffer.duration * 100) / 100;
                        audioContext.close();
                        resolve(duration);
                    }).catch(err => {
                        console.warn('Could not decode audio for duration:', err);
                        audioContext.close();
                        resolve(5); // fallback
                    });
                };
                reader.onerror = () => resolve(5); // fallback
                reader.readAsArrayBuffer(blob);
            });
        };

        // 5. Add Audio Files + Calculate Real Duration
        const voiceCards = document.querySelectorAll('#studioVoiceChunks .voice-chunk-card');
        voiceCards.forEach((card, idx) => {
            const audioUrl = card.dataset.audioUrl;
            if (audioUrl) {
                const title = card.querySelector('.voice-chunk-title')?.textContent || `chunk_${idx}`;
                const safeName = title.replace(/[^a-z0-9ก-๛]/gi, '_');

                filePromises.push(
                    fetch(audioUrl).then(async resp => {
                        const blob = await resp.blob();
                        let ext = 'mp3';
                        if (blob.type.includes('wav') || blob.type.includes('L16') || blob.type.includes('pcm')) ext = 'wav';
                        else if (blob.type.includes('mp4') || blob.type.includes('aac')) ext = 'mp4';
                        const filename = `audio_${idx.toString().padStart(2, '0')}_${safeName}.${ext}`;
                        zip.file(filename, blob);

                        // Calculate real audio duration
                        const realDuration = await getAudioDuration(blob);
                        console.log(`[ZIP] Audio ${idx}: ${filename} → duration: ${realDuration}s`);

                        // Assign audio filename + real duration to projectData scene
                        if (projectData.scenes[idx]) {
                            projectData.scenes[idx].audioFile = filename;
                            projectData.scenes[idx].duration = realDuration;
                        }
                    }).catch(err => {
                        console.error(`Failed to add audio ${idx} to zip:`, err);
                        showToast(`⚠️ ไม่สามารถโหลดเสียงท่อน ${idx + 1} ได้`, "error");
                    })
                );
            }
        });

        // Wait for all file fetches to complete
        if (filePromises.length > 0) {
            await Promise.all(filePromises);
        }

        // 6. Add script.json with all filenames resolved
        zip.file("script.json", JSON.stringify(projectData, null, 2));

        // Generate and Download ZIP
        downloadBtn.innerHTML = '<i class="fa-solid fa-file-zipper"></i> กำลังสร้าง ZIP (Generating)...';
        const content = await zip.generateAsync({ type: "blob" });

        // Use standard browser download
        const url = URL.createObjectURL(content);
        const a = document.createElement("a");
        a.href = url;
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
        a.download = `Project_Assets_${timestamp}.zip`;
        document.body.appendChild(a);
        a.click();

        // Cleanup
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);

        showToast("✅ ดาวน์โหลดไฟล์สำเร็จ!", "success");

    } catch (error) {
        console.error("ZIP Generation Error:", error);
        showToast("❌ เกิดข้อผิดพลาดในการสร้างไฟล์ ZIP", "error");
    } finally {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = originalText;
    }
}
window.studioDownloadZip = studioDownloadZip;

// --- Cloud Render Implementation ---
const getCloudRenderApi = () => document.getElementById('cloudRenderApiInput')?.value.trim() || state.cloudRenderApi || 'http://34.124.188.225:3001';

async function studioCloudRender() {
    const cloudBtn = document.getElementById('studioCloudRenderBtn');
    const originalText = cloudBtn.innerHTML;

    if (Object.keys(studioState.generatedImages).length === 0 && studioState.extraImages.length === 0 && !studioState.scriptText) {
        return showToast("⚠️ ไม่มีไฟล์ให้ส่ง Cloud Render", "error");
    }

    try {
        cloudBtn.disabled = true;
        cloudBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังสร้าง ZIP...';

        // ─── STEP 1: Build ZIP (same logic as studioDownloadZip) ───
        const zip = new JSZip();

        if (studioState.scriptText) zip.file("script.txt", studioState.scriptText);

        const topicInput = document.getElementById('studioTopicInput');
        const projectTitle = topicInput?.value?.trim()?.substring(0, 80) || 'AI Studio Project';
        const projectData = {
            projectInfo: { title: projectTitle },
            scenes: studioState.parsedChunks.map((chunk, i) => ({
                imageFile: null, audioFile: null,
                text: chunk.text || '', duration: 5,
                visualCues: (chunk.visualCues || []).map(vc => ({ ...vc, imageFile: null })),
                onScreenText: { text: chunk.onScreenText || chunk.cue || '', x: 5, y: 8, fontSize: 48, fontFamily: 'Kanit', effect: 'none', glowEffect: false }
            }))
        };

        const fetchImageAsBlob = async (url) => {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Failed to fetch ${url}`);
            return await response.blob();
        };

        const getAudioDuration = (blob) => new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                audioContext.decodeAudioData(e.target.result).then(buffer => {
                    audioContext.close(); resolve(Math.round(buffer.duration * 100) / 100);
                }).catch(() => { audioContext.close(); resolve(5); });
            };
            reader.onerror = () => resolve(5);
            reader.readAsArrayBuffer(blob);
        });

        let filePromises = [];

        // Scene Images
        for (const [slotKeyStr, imageData] of Object.entries(studioState.generatedImages)) {
            if (imageData && imageData.url) {
                const sceneIdx = parseInt(slotKeyStr.toString().split('_')[0]);
                const isDefault = slotKeyStr.toString().endsWith('_default');
                const cueIdx = isDefault ? null : parseInt(slotKeyStr.toString().split('_')[1]);
                const chunk = studioState.parsedChunks[sceneIdx] || { label: `Scene_${sceneIdx}` };
                const safeName = chunk.label.replace(/[^a-z0-9]/gi, '_').toLowerCase();
                const filename = `image_${sceneIdx.toString().padStart(2, '0')}_${isDefault ? 'default' : cueIdx}_${safeName}.png`;
                if (projectData.scenes[sceneIdx]) {
                    if (isDefault) projectData.scenes[sceneIdx].imageFile = filename;
                    else if (projectData.scenes[sceneIdx].visualCues?.[cueIdx]) projectData.scenes[sceneIdx].visualCues[cueIdx].imageFile = filename;
                }
                filePromises.push(fetchImageAsBlob(imageData.url).then(blob => zip.file(filename, blob)).catch(() => { }));
            }
        }

        // Extra Images
        studioState.extraImages.forEach((extra, idx) => {
            if (extra && extra.url) {
                const label = extra.label ? extra.label.replace(/[^a-z0-9]/gi, '_').toLowerCase() : `extra_${idx}`;
                const filename = `image_extra_${idx.toString().padStart(2, '0')}_${label}.png`;
                filePromises.push(fetchImageAsBlob(extra.url).then(blob => zip.file(filename, blob)).catch(() => { }));
            }
        });

        // DNA Cover
        if (studioState.dnaCoverImage && studioState.dnaCoverImage.url) {
            const dnaFilename = studioState.dnaCoverImage.filename || 'cover_dna.png';
            filePromises.push(fetchImageAsBlob(studioState.dnaCoverImage.url).then(blob => {
                zip.file(dnaFilename, blob);
                projectData.dnaCover = dnaFilename;
            }).catch(() => { }));
        }

        // Audio
        const voiceCards = document.querySelectorAll('#studioVoiceChunks .voice-chunk-card');
        voiceCards.forEach((card, idx) => {
            const audioUrl = card.dataset.audioUrl;
            if (audioUrl) {
                const title = card.querySelector('.voice-chunk-title')?.textContent || `chunk_${idx}`;
                const safeName = title.replace(/[^a-z0-9ก-๛]/gi, '_');
                filePromises.push(
                    fetch(audioUrl).then(async resp => {
                        const blob = await resp.blob();
                        let ext = 'mp3';
                        if (blob.type.includes('wav') || blob.type.includes('L16')) ext = 'wav';
                        const filename = `audio_${idx.toString().padStart(2, '0')}_${safeName}.${ext}`;
                        zip.file(filename, blob);
                        const dur = await getAudioDuration(blob);
                        if (projectData.scenes[idx]) { projectData.scenes[idx].audioFile = filename; projectData.scenes[idx].duration = dur; }
                    }).catch(() => { })
                );
            }
        });

        await Promise.all(filePromises);
        zip.file("script.json", JSON.stringify(projectData, null, 2));

        cloudBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up fa-bounce"></i> กำลังอัพโหลดขึ้น Cloud...';
        const zipBlob = await zip.generateAsync({ type: "blob" });

        // ─── STEP 2: Upload ZIP to Cloud API ───
        const formData = new FormData();
        formData.append('zipFile', zipBlob, `project_${Date.now()}.zip`);

        const cloudApi = getCloudRenderApi();
        const uploadRes = await fetch(`${cloudApi}/render`, { method: 'POST', body: formData });
        if (!uploadRes.ok) throw new Error(`Upload failed: ${uploadRes.status}`);
        const uploadData = await uploadRes.json();
        const { jobId } = uploadData;

        showToast(`☁️ ส่งงานสำเร็จ! Job ID: ${jobId.substring(0, 8)}...`, "success");
        cloudBtn.innerHTML = '<i class="fa-solid fa-satellite-dish fa-spin"></i> กำลังเรนเดอร์บน Cloud...';

        // ─── STEP 3: Poll for status ───
        const statusEl = document.getElementById('studioCloudStatus');
        const progressEl = document.getElementById('studioCloudProgress');
        const downloadEl = document.getElementById('studioCloudDownloadRow');
        if (statusEl) { statusEl.style.display = 'block'; }

        let done = false;
        let attempts = 0;
        while (!done && attempts < 360) { // max ~30 min
            await new Promise(r => setTimeout(r, 5000));
            attempts++;

            try {
                const cloudApi = getCloudRenderApi();
                const statusRes = await fetch(`${cloudApi}/status/${jobId}`);
                const statusData = await statusRes.json();

                const { state, progress, isReady } = statusData;
                if (progressEl) progressEl.style.width = `${progress || 0}%`;
                if (statusEl) statusEl.querySelector('.cloud-status-text').textContent =
                    `สถานะ: ${state === 'active' ? 'กำลังเรนเดอร์' : state === 'waiting' ? 'รออยู่ในคิว' : state === 'completed' ? 'เสร็จสมบูรณ์' : state} — ${progress || 0}%`;

                if (isReady || state === 'completed') {
                    done = true;
                    cloudBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i> เรนเดอร์เสร็จแล้ว!';
                    cloudBtn.style.background = 'linear-gradient(135deg, #22c55e, #16a34a)';
                    if (downloadEl) {
                        downloadEl.style.display = 'flex';
                        const dlLink = document.getElementById('studioCloudDownloadLink');
                        if (dlLink) dlLink.href = `${cloudApi}/download/${jobId}`;
                    }
                    showToast("🎬 วิดีโอเรนเดอร์เสร็จแล้ว! กดดาวน์โหลด MP4 ด้านล่างได้เลยครับ", "success");
                } else if (state === 'failed') {
                    done = true;
                    throw new Error('Cloud rendering failed: ' + (statusData.error || 'Unknown error'));
                }
            } catch (pollErr) {
                if (pollErr.message.includes('Cloud rendering failed')) throw pollErr;
                // network hiccup — retry
            }
        }

        if (!done) throw new Error('Timeout: การเรนเดอร์ใช้เวลานานเกินไป');

    } catch (error) {
        console.error("Cloud Render Error:", error);
        showToast("❌ Cloud Render Error: " + error.message, "error");
        cloudBtn.innerHTML = '<i class="fa-solid fa-rotate"></i> ลองอีกครั้ง';
        cloudBtn.disabled = false;
    }
}
window.studioCloudRender = studioCloudRender;


// --- Studio Utility Functions ---
function studioSyncScriptEdits() {
    const text = document.getElementById('studioScriptText')?.value;
    if (!text || text.trim() === '') {
        return showToast("⚠️ ไม่มีข้อความสคริปต์ให้บันทึก", "error");
    }

    // Update state with edited text
    studioState.scriptText = text;
    studioState.parsedChunks = parseScriptChunks(text);

    // Re-render Step 3 voice chunks and Step 4 visuals with new chunks
    renderVoiceChunks();
    renderVisualScenes();
    renderExportSummary();

    showToast(`💾 บันทึกสำเร็จ! อัปเดต ${studioState.parsedChunks.length} ท่อนเสียงแล้ว`, "success");
}

function studioCopyScript() {
    const text = document.getElementById('studioScriptText')?.value;
    if (!text) return showToast("ไม่มีเนื้อหาให้คัดลอก", "error");
    navigator.clipboard.writeText(text).then(() => showToast("คัดลอกสคริปต์เรียบร้อย", "success"));
}

function studioCopyChunk(index) {
    const chunk = studioState.parsedChunks[index];
    if (!chunk) return;
    navigator.clipboard.writeText(chunk.text).then(() => showToast(`คัดลอกท่อน ${chunk.label} เรียบร้อย`, "success"));
}

function studioToggleScene(index, enabled) {
    const card = document.getElementById(`studioScene${index}`);
    if (card) {
        card.classList.toggle('disabled', !enabled);
    }
    if (enabled) {
        delete studioState.disabledScenes[index];
    } else {
        studioState.disabledScenes[index] = true;
    }
}

function studioCopyScenePrompt(slotKey) {
    // Priority: AI-generated prompt > stored image prompt > fallback
    const aiPrompt = studioState.generatedPrompts[slotKey];
    const img = studioState.generatedImages[slotKey];
    const promptToCopy = aiPrompt || (img && img.prompt) || null;

    if (promptToCopy) {
        navigator.clipboard.writeText(promptToCopy).then(() => showToast("คัดลอก Prompt เรียบร้อย", "success"));
    } else {
        showToast("⚠️ ยังไม่มี Prompt กรุณากดสร้างภาพก่อน เพื่อให้ AI วิเคราะห์ Prompt", "error");
    }
}

// Update Step 4 model dropdown based on selected image provider
function updateImageModelDropdown(provider) {
    const select = document.getElementById('studioImageModel');
    if (!select) return;
    select.innerHTML = '';
    if (provider === 'kie') {
        select.innerHTML = `
            <option value="nano-banana-2" selected>nano-banana-2 (Kie.ai)</option>
            <option value="gpt-image">GPT-Image-1.5 (Kie.ai)</option>
        `;
    } else if (provider === 'google') {
        select.innerHTML = `
            <option value="gemini-3.1-flash-image-preview" selected>🍌 Nano Banana 2 (Gemini 3.1 Flash Image)</option>
        `;
    } else {
        select.innerHTML = `
            <option value="flux" selected>FLUX (เร็ว & เนียน)</option>
            <option value="phoenix">Phoenix (Cinematic)</option>
        `;
    }
}
window.updateImageModelDropdown = updateImageModelDropdown;

// --- AI Scene Prompt Analysis ---
async function studioAnalyzeScenePrompt(index) {
    const chunk = studioState.parsedChunks[index];
    if (!chunk) return null;

    if (!getActiveApiKey()) {
        showToast('⚠️ กรุณาตั้งค่า API Key ก่อน', 'error');
        return null;
    }

    const aspect = document.getElementById('studioAspectRatio')?.value || '9:16';
    const aspectDesc = { '1:1': 'square composition', '9:16': 'vertical/portrait composition', '16:9': 'horizontal/landscape cinematic composition' };

    const aiPrompt = `You are a professional image prompt engineer. Analyze the following script section and create a single, detailed image generation prompt in English.

[SCENE TITLE]
${chunk.cue}

[SCRIPT CONTENT]
${chunk.text}

[REQUIREMENTS]
- Create ONE detailed image prompt in English only
- The prompt should capture the mood, atmosphere, and visual essence of this script section
- Use cinematic, professional photography terminology
- Include details about: composition (${aspectDesc[aspect] || 'cinematic composition'}), lighting, mood, colors, style
- Do NOT include any explanation, just output the raw image prompt text
- Keep it under 200 words
- Make it highly descriptive and vivid for AI image generation models`;

    try {
        const result = await callGemini(aiPrompt);
        const cleanPrompt = result.replace(/^```[\w]*\n?/gm, '').replace(/```$/gm, '').replace(/^["']/, '').replace(/["']$/, '').trim();
        studioState.generatedPrompts[index] = cleanPrompt;
        return cleanPrompt;
    } catch (err) {
        console.error('AI Prompt Analysis Error:', err);
        // Fallback to basic prompt
        const fallback = `Cinematic shot, ${chunk.cue}, professional photography, dramatic lighting, 8k resolution`;
        studioState.generatedPrompts[index] = fallback;
        return fallback;
    }
}

// --- Generate Image for a Scene ---
async function studioGenerateSceneImage(slotKey) {
    const sceneIdx = parseInt(slotKey.toString().split('_')[0]);
    const isDefault = slotKey.toString().endsWith('_default');
    const cueIdx = isDefault ? null : parseInt(slotKey.toString().split('_')[1]);

    const chunk = studioState.parsedChunks[sceneIdx];
    if (!chunk) return;

    const model = document.getElementById('studioImageModel')?.value || 'flux';
    const aspect = document.getElementById('studioAspectRatio')?.value || '9:16';

    // Step 1: Get or generate AI prompt
    let prompt = studioState.generatedPrompts[slotKey];
    if (!prompt) {
        if (!isDefault && chunk.visualCues && chunk.visualCues[cueIdx]) {
            prompt = chunk.visualCues[cueIdx].prompt;
            studioState.generatedPrompts[slotKey] = prompt;
        } else {
            showToast(`🤖 AI กำลังวิเคราะห์ Prompt ฉาก ${sceneIdx}...`, 'success');
            // Update button state
            const area = document.getElementById(`studioSceneArea${slotKey}`);
            const genBtn = area?.querySelector('.studio-scene-actions button:first-child');
            if (genBtn) { genBtn.disabled = true; genBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> วิเคราะห์ Prompt...'; }

            prompt = await studioAnalyzeScenePrompt(sceneIdx);
            if (!prompt) {
                if (genBtn) { genBtn.disabled = false; genBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> สร้างภาพ'; }
                return;
            }
            studioState.generatedPrompts[slotKey] = prompt;
        }
    }

    // Step 2: Generate image using the prompt
    const dims = { '1:1': [1024, 1024], '9:16': [768, 1344], '16:9': [1344, 768] };
    const [w, h] = dims[aspect] || [1024, 1024];

    showToast(`🎨 กำลังสร้างภาพฉาก ${sceneIdx}...`, 'success');
    const area = document.getElementById(`studioSceneArea${slotKey}`);
    const genBtn = area?.querySelector('.studio-scene-actions button:first-child');
    if (genBtn) { genBtn.disabled = true; genBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังสร้างภาพ...'; }

    try {
        let imageUrl;

        if (model === 'flux' || model === 'phoenix') {
            const baseUrl = state.fluxBaseUrl;
            if (!baseUrl) { showToast('⚠️ กรุณาตั้งค่า Base URL ในหน้า Settings ก่อน', 'error'); return; }
            const cleanBase = baseUrl.replace(/\/+$/, '');
            const endpointUrl = model === 'phoenix' ? `${cleanBase}/api/phoenix` : `${cleanBase}/api/flux`;
            const body = { prompt, width: w, height: h, aspect_ratio: aspect };
            if (model === 'flux') { body.steps = 4; } else { body.guidance = 3; body.steps = 25; }
            console.log('[DEBUG Flux API] Endpoint:', endpointUrl, 'Body:', JSON.stringify(body, null, 2));
            const res = await fetch(endpointUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            if (!res.ok) throw new Error(`API Error: ${res.status}`);
            const blob = await res.blob();
            imageUrl = URL.createObjectURL(blob);

        } else if (model === 'nano-banana-2' || model === 'gpt-image') {
            const kieKey = state.kieApiKey;
            if (!kieKey) { showToast('⚠️ กรุณาใส่ Kie.ai API Key ในหน้า Settings ก่อน', 'error'); return; }
            const kieModel = model === 'nano-banana-2' ? 'nano-banana-2' : 'gpt-image/1.5-text-to-image';

            // Handle GPT Image specific aspect ratios mapping
            let finalAspect = aspect;
            if (model === 'gpt-image') {
                if (aspect === '9:16') finalAspect = '2:3';
                if (aspect === '16:9') finalAspect = '3:2';
            }

            const sizeMap = { '1:1': '1024x1024', '9:16': '768x1344', '16:9': '1344x768', '2:3': '1024x1536', '3:2': '1536x1024' };
            const size = sizeMap[finalAspect] || '1024x1024';
            const res = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${kieKey}` },
                body: JSON.stringify({
                    model: kieModel,
                    input: { prompt: prompt, aspect_ratio: finalAspect, quality: "medium" }
                })
            });
            const createText = await res.text();
            let createData = {};
            try { createData = JSON.parse(createText); } catch (e) { }
            console.log(`[DEBUG Kie.ai CreateTask Scene ${sceneIdx}]`, { status: res.status, ok: res.ok, rawText: createText, sentAspect: finalAspect });

            if (!res.ok) throw new Error(createData.error?.message || createData.message || createData.msg || `Kie.ai API Error: ${res.status}`);
            const taskId = createData.data?.taskId || createData.taskId || createData.id;
            if (!taskId) throw new Error("ไม่สามารถรับ Task ID จาก Kie.ai ได้: " + (createText.length > 100 ? createText.substring(0, 100) + '...' : createText));

            // Polling
            let taskStatus = "IN_PROGRESS";
            let pollAttempts = 0;
            while (taskStatus !== "SUCCESS" && taskStatus !== "FAIL" && taskStatus !== "FAILED" && pollAttempts < 30) {
                await new Promise(r => setTimeout(r, 3000));
                pollAttempts++;
                const pollRes = await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${taskId}`, {
                    headers: { 'Authorization': `Bearer ${kieKey}` }
                });
                if (!pollRes.ok) continue;
                const pollData = await pollRes.json();
                console.log('[DEBUG Kie.ai Poll]', pollData);

                // Parse lower/uppercase and 'state' vs 'status'
                const rawState = pollData.data?.state || pollData.data?.status || pollData.state || pollData.status || "IN_PROGRESS";
                taskStatus = rawState.toString().toUpperCase();

                if (taskStatus === 'SUCCESS') {
                    // Try parsing resultJson string if provided (from callback docs)
                    try {
                        if (pollData.data?.resultJson) {
                            const rj = typeof pollData.data.resultJson === 'string' ? JSON.parse(pollData.data.resultJson) : pollData.data.resultJson;
                            if (rj.resultUrls && rj.resultUrls.length > 0) imageUrl = rj.resultUrls[0];
                            else if (rj.images?.[0]?.url) imageUrl = rj.images[0].url;
                            else if (rj.url) imageUrl = rj.url;
                        }
                    } catch (e) { console.error("Error parsing Kie resultJson:", e); }

                    // Fallbacks
                    if (!imageUrl) {
                        const resData = pollData.data?.response?.data?.[0] || pollData.data?.result || pollData.data;
                        if (resData?.url) { imageUrl = resData.url; }
                        else if (resData?.images?.[0]?.url) { imageUrl = resData.images[0].url; }
                        else if (pollData.data?.imageUrl) { imageUrl = pollData.data.imageUrl; }
                        else if (pollData.data?.resultUrls?.[0]) { imageUrl = pollData.data.resultUrls[0]; }
                    }
                } else if (taskStatus === 'FAILED' || taskStatus === 'FAIL') {
                    throw new Error("Kie.ai ประมวลผลภาพล้มเหลว");
                }
            }
            if (!imageUrl) throw new Error("หมดเวลารอภาพจาก Kie.ai (Timeout)");

        } else if (model === 'gemini-3.1-flash-image-preview') {
            // Google AI Studio Image Generation (Nano Banana 2 / Imagen 4)
            const googleKey = state.apiKey;
            if (!googleKey) { showToast('⚠️ กรุณาใส่ Gemini API Key ในหน้า Settings ก่อน', 'error'); return; }

            // Nano Banana 2 (Gemini Flash Image) via generateContent
            {
                const geminiRes = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${googleKey}`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }] }],
                            generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
                        })
                    }
                );
                if (!geminiRes.ok) {
                    const errText = await geminiRes.text();
                    throw new Error(`Nano Banana 2 API Error ${geminiRes.status}: ${errText.substring(0, 200)}`);
                }
                const geminiData = await geminiRes.json();
                const part = geminiData.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
                if (!part?.inlineData) throw new Error('ไม่ได้รูปภาพจาก Nano Banana 2');
                imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            }
        } // end google else-if

        if (!imageUrl) throw new Error('ไม่สามารถสร้างรูปภาพได้');

        studioState.generatedImages[slotKey] = { url: imageUrl, prompt };
        studioUpdateSceneCard(slotKey, imageUrl, chunk.cue);
        showToast(`สร้างภาพฉาก ${sceneIdx} สำเร็จ!`, 'success');
    } catch (err) {
        showToast(`เกิดข้อผิดพลาด: ${err.message}`, 'error');
    } finally {
        if (genBtn) { genBtn.disabled = false; genBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> สร้างภาพ'; }
    }
}

// --- Helper: Update scene card with image ---
function studioUpdateSceneCard(slotKey, imageUrl, cue) {
    const area = document.getElementById(`studioSceneArea${slotKey}`);
    if (!area) return;
    const imgEl = area.querySelector('img');
    if (imgEl) {
        imgEl.src = imageUrl;
    } else {
        const span = area.querySelector('.studio-scene-placeholder');
        if (span) span.remove();
        const newImg = document.createElement('img');
        newImg.src = imageUrl;
        newImg.alt = `Slot ${slotKey}`;
        newImg.style.cursor = 'zoom-in';
        newImg.onclick = function () { openImagePreview(this.src, `จากฉาก ${String(slotKey).split('_')[0]}: ${cue}`); };

        const actionsDiv = area.querySelector('.studio-scene-actions');
        if (actionsDiv) {
            area.insertBefore(newImg, actionsDiv);
        } else {
            area.appendChild(newImg);
        }
    }
}

function studioRegenerateSceneImage(slotKey) {
    // Clear existing prompt to force re-analysis
    delete studioState.generatedPrompts[slotKey];
    studioGenerateSceneImage(slotKey);
}

// --- Generate All Selected Scenes ---
async function studioGenerateAllSelected() {
    const enabledSlots = [];
    for (let i = 0; i < studioState.parsedChunks.length; i++) {
        if (!studioState.disabledScenes[i]) {
            const chunk = studioState.parsedChunks[i];
            if (chunk.visualCues && chunk.visualCues.length > 0) {
                for (let cueIdx = 0; cueIdx < chunk.visualCues.length; cueIdx++) {
                    enabledSlots.push(`${i}_${cueIdx}`);
                }
            } else {
                enabledSlots.push(`${i}_default`);
            }
        }
    }

    if (enabledSlots.length === 0) {
        return showToast('⚠️ ไม่มีฉากที่เปิดใช้งานอยู่', 'error');
    }

    const progress = showStudioProgressPopup({
        icon: 'fa-solid fa-images',
        stepLabel: 'STEP 4 · สร้างภาพ',
        title: '🖼️ กำลังสร้างภาพทั้งหมด',
        description: `เตรียมสร้าง ${enabledSlots.length} ภาพ...`
    });

    let successCount = 0;
    let failCount = 0;

    for (let idx = 0; idx < enabledSlots.length; idx++) {
        const slotKey = enabledSlots[idx];
        const sceneIndex = parseInt(slotKey.split('_')[0]);
        const chunk = studioState.parsedChunks[sceneIndex];
        progress.update(`ภาพที่ ${idx + 1} / ${enabledSlots.length} (ฉาก ${sceneIndex})`);

        try {
            await studioGenerateSceneImage(slotKey);
            successCount++;
        } catch (err) {
            failCount++;
            console.error(`Failed slot ${slotKey}:`, err);
        }
    }

    progress.dismiss();
    showToast(`✅ สร้างภาพเสร็จ! สำเร็จ ${successCount} / ล้มเหลว ${failCount}`, successCount > 0 ? 'success' : 'error');
}

// --- Upload DNA Cover Image ---
function studioUploadDnaCover() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png, image/jpeg, image/jpg, image/webp';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const dataUrl = ev.target.result;
            const ext = file.name.split('.').pop().toLowerCase();
            const finalExt = (ext === 'jpg' || ext === 'jpeg') ? 'jpg' : 'png';
            studioState.dnaCoverImage = { url: dataUrl, filename: `cover_dna.${finalExt}`, originalName: file.name };
            // Update preview
            const preview = document.getElementById('dnaCoverPreview');
            const placeholder = document.getElementById('dnaCoverPlaceholder');
            const removeBtn = document.getElementById('dnaCoverRemoveBtn');
            if (preview) { preview.src = dataUrl; preview.style.display = 'block'; }
            if (placeholder) placeholder.style.display = 'none';
            if (removeBtn) removeBtn.style.display = 'inline-flex';
            renderExportSummary();
            showToast(`📤 อัพโหลดภาพปก DNA สำเร็จ (${file.name})`, 'success');
        };
        reader.readAsDataURL(file);
    };
    input.click();
}

function studioRemoveDnaCover() {
    studioState.dnaCoverImage = null;
    const preview = document.getElementById('dnaCoverPreview');
    const placeholder = document.getElementById('dnaCoverPlaceholder');
    const removeBtn = document.getElementById('dnaCoverRemoveBtn');
    if (preview) { preview.src = ''; preview.style.display = 'none'; }
    if (placeholder) placeholder.style.display = 'flex';
    if (removeBtn) removeBtn.style.display = 'none';
    renderExportSummary();
    showToast('🗑️ ลบภาพปก DNA แล้ว', 'success');
}

// --- Upload Image for Scene ---
function studioUploadSceneImage(slotKey) {
    const sceneIdx = parseInt(slotKey.toString().split('_')[0]);
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const imageUrl = ev.target.result;
            const chunk = studioState.parsedChunks[sceneIdx];
            studioState.generatedImages[slotKey] = { url: imageUrl, prompt: studioState.generatedPrompts[slotKey] || 'User uploaded' };
            studioUpdateSceneCard(slotKey, imageUrl, chunk?.cue || '');
            showToast(`📤 อัพโหลดภาพฉาก ${sceneIdx} สำเร็จ`, 'success');
        };
        reader.readAsDataURL(file);
    };
    input.click();
}

// --- Custom Image (Extra Scene) ---
function studioAddCustomImage() {
    const idx = studioState.extraImages.length;
    studioState.extraImages.push({ label: `รูปภาพพิเศษ #${idx + 1}`, prompt: '', url: '' });
    renderVisualScenes();
    showToast('➕ เพิ่มช่องรูปภาพพิเศษแล้ว', 'success');
}

function studioRemoveExtraImage(idx) {
    studioState.extraImages.splice(idx, 1);
    renderVisualScenes();
    showToast('🗑️ ลบรูปภาพพิเศษแล้ว', 'success');
}

async function studioGenerateExtraImage(idx) {
    const extra = studioState.extraImages[idx];
    if (!extra) return;
    const promptEl = document.getElementById(`studioExtraPrompt${idx}`);
    const prompt = promptEl?.value?.trim();
    if (!prompt) return showToast('⚠️ กรุณาพิมพ์ Prompt ก่อนสร้างภาพ', 'error');

    extra.prompt = prompt;
    const model = document.getElementById('studioImageModel')?.value || 'flux';
    const aspect = document.getElementById('studioAspectRatio')?.value || '9:16';
    const dims = { '1:1': [1024, 1024], '9:16': [768, 1344], '16:9': [1344, 768] };
    const [w, h] = dims[aspect] || [1024, 1024];

    showToast(`🎨 กำลังสร้างภาพพิเศษ #${idx + 1}...`, 'success');

    try {
        let imageUrl;
        if (model === 'flux' || model === 'phoenix') {
            const baseUrl = state.fluxBaseUrl;
            if (!baseUrl) { showToast('⚠️ กรุณาตั้งค่า Base URL ในหน้า Settings ก่อน', 'error'); return; }
            const cleanBase = baseUrl.replace(/\/+$/, '');
            const endpointUrl = model === 'phoenix' ? `${cleanBase}/api/phoenix` : `${cleanBase}/api/flux`;
            const body = { prompt, width: w, height: h, aspect_ratio: aspect };
            if (model === 'flux') { body.steps = 4; } else { body.guidance = 3; body.steps = 25; }
            const res = await fetch(endpointUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            if (!res.ok) throw new Error(`API Error: ${res.status}`);
            const blob = await res.blob();
            imageUrl = URL.createObjectURL(blob);
        } else if (model === 'nano-banana-2' || model === 'gpt-image') {
            const kieKey = state.kieApiKey;
            if (!kieKey) { showToast('⚠️ กรุณาใส่ Kie.ai API Key ในหน้า Settings ก่อน', 'error'); return; }
            const kieModel = model === 'nano-banana-2' ? 'nano-banana-2' : 'gpt-image/1.5-text-to-image';

            // Handle GPT Image specific aspect ratios mapping
            let finalAspect = aspect;
            if (model === 'gpt-image') {
                if (aspect === '9:16') finalAspect = '2:3';
                if (aspect === '16:9') finalAspect = '3:2';
            }

            const sizeMap = { '1:1': '1024x1024', '9:16': '768x1344', '16:9': '1344x768', '2:3': '1024x1536', '3:2': '1536x1024' };
            const size = sizeMap[finalAspect] || '1024x1024';
            const res = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${kieKey}` },
                body: JSON.stringify({
                    model: kieModel,
                    input: { prompt: prompt, aspect_ratio: finalAspect, quality: "medium" }
                })
            });
            const createText = await res.text();
            let createData = {};
            try { createData = JSON.parse(createText); } catch (e) { }
            console.log(`[DEBUG Kie.ai CreateTask Extra ${idx}]`, { status: res.status, ok: res.ok, rawText: createText, sentAspect: finalAspect });

            if (!res.ok) throw new Error(createData.error?.message || createData.message || createData.msg || `Kie.ai API Error: ${res.status}`);
            const taskId = createData.data?.taskId || createData.taskId || createData.id;
            if (!taskId) throw new Error("ไม่สามารถรับ Task ID จาก Kie.ai ได้: " + (createText.length > 100 ? createText.substring(0, 100) + '...' : createText));

            // Polling
            let taskStatus = "IN_PROGRESS";
            let pollAttempts = 0;
            while (taskStatus !== "SUCCESS" && taskStatus !== "FAIL" && taskStatus !== "FAILED" && pollAttempts < 30) {
                await new Promise(r => setTimeout(r, 3000));
                pollAttempts++;
                const pollRes = await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${taskId}`, {
                    headers: { 'Authorization': `Bearer ${kieKey}` }
                });
                if (!pollRes.ok) continue;
                const pollData = await pollRes.json();
                console.log('[DEBUG Kie.ai Poll Extra]', pollData);

                // Parse lower/uppercase and 'state' vs 'status'
                const rawState = pollData.data?.state || pollData.data?.status || pollData.state || pollData.status || "IN_PROGRESS";
                taskStatus = rawState.toString().toUpperCase();

                if (taskStatus === 'SUCCESS') {
                    // Try parsing resultJson string if provided (from callback docs)
                    try {
                        if (pollData.data?.resultJson) {
                            const rj = typeof pollData.data.resultJson === 'string' ? JSON.parse(pollData.data.resultJson) : pollData.data.resultJson;
                            if (rj.resultUrls && rj.resultUrls.length > 0) imageUrl = rj.resultUrls[0];
                            else if (rj.images?.[0]?.url) imageUrl = rj.images[0].url;
                            else if (rj.url) imageUrl = rj.url;
                        }
                    } catch (e) { console.error("Error parsing Kie resultJson:", e); }

                    // Fallbacks
                    if (!imageUrl) {
                        const resData = pollData.data?.response?.data?.[0] || pollData.data?.result || pollData.data;
                        if (resData?.url) { imageUrl = resData.url; }
                        else if (resData?.images?.[0]?.url) { imageUrl = resData.images[0].url; }
                        else if (pollData.data?.imageUrl) { imageUrl = pollData.data.imageUrl; }
                        else if (pollData.data?.resultUrls?.[0]) { imageUrl = pollData.data.resultUrls[0]; }
                    }
                } else if (taskStatus === 'FAILED' || taskStatus === 'FAIL') {
                    throw new Error("Kie.ai ประมวลผลภาพล้มเหลว");
                }
            }
            if (!imageUrl) throw new Error("หมดเวลารอภาพจาก Kie.ai (Timeout)");
        }
        if (!imageUrl) throw new Error('ไม่สามารถสร้างรูปภาพได้');
        extra.url = imageUrl;
        // Update card
        const area = document.getElementById(`studioSceneAreaExtra${idx}`);
        if (area) {
            const imgEl = area.querySelector('img');
            const span = area.querySelector('.studio-scene-placeholder');
            if (imgEl) { imgEl.src = imageUrl; }
            else {
                if (span) span.remove();
                const newImg = document.createElement('img');
                newImg.src = imageUrl;
                newImg.alt = `Custom ${idx}`;
                newImg.style.cursor = 'zoom-in';
                newImg.onclick = function () { openImagePreview(this.src, `Custom: ${extra.label}`); };
                area.insertBefore(newImg, area.firstChild);
            }
        }
        showToast(`สร้างภาพพิเศษ #${idx + 1} สำเร็จ!`, 'success');
    } catch (err) {
        showToast(`เกิดข้อผิดพลาด: ${err.message}`, 'error');
    }
}

function studioCopyExtraPrompt(idx) {
    const extra = studioState.extraImages[idx];
    const promptEl = document.getElementById(`studioExtraPrompt${idx}`);
    const prompt = promptEl?.value?.trim() || extra?.prompt || '';
    if (prompt) {
        navigator.clipboard.writeText(prompt).then(() => showToast('คัดลอก Prompt เรียบร้อย', 'success'));
    } else {
        showToast('ยังไม่มี Prompt', 'error');
    }
}

function studioUploadExtraImage(idx) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const imageUrl = ev.target.result;
            studioState.extraImages[idx].url = imageUrl;
            const area = document.getElementById(`studioSceneAreaExtra${idx}`);
            if (area) {
                const imgEl = area.querySelector('img');
                const span = area.querySelector('.studio-scene-placeholder');
                if (imgEl) { imgEl.src = imageUrl; }
                else {
                    if (span) span.remove();
                    const newImg = document.createElement('img');
                    newImg.src = imageUrl;
                    newImg.alt = `Custom ${idx}`;
                    newImg.style.cursor = 'zoom-in';
                    newImg.onclick = function () { openImagePreview(this.src, `Custom: ${studioState.extraImages[idx]?.label || ''}`); };
                    area.insertBefore(newImg, area.firstChild);
                }
            }
            showToast(`📤 อัพโหลดภาพพิเศษสำเร็จ`, 'success');
        };
        reader.readAsDataURL(file);
    };
    input.click();
}

// --- Image Preview / Lightbox ---
function openImagePreview(src, caption) {
    const modal = document.getElementById('imagePreviewModal');
    const img = document.getElementById('imagePreviewElement');
    const captionEl = document.getElementById('imagePreviewCaption');

    if (modal && img) {
        img.src = src;
        captionEl.textContent = caption || 'Image Preview';
        modal.style.display = 'flex';
        // Force reflow for transition
        void modal.offsetWidth;
        modal.classList.add('show');
    }
}

function closeImagePreview() {
    const modal = document.getElementById('imagePreviewModal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.style.display = 'none';
        }, 300); // Wait for transition
    }
}

function downloadPreviewImage() {
    const img = document.getElementById('imagePreviewElement');
    if (img && img.src) {
        const a = document.createElement('a');
        a.href = img.src;
        a.download = 'AI_Studio_Image.png'; // default filename
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
}

// Close image preview when clicking on the wrapper background
document.addEventListener('click', function (e) {
    const modal = document.getElementById('imagePreviewModal');
    if (modal && e.target === modal) {
        closeImagePreview();
    }
});

// Expose global functions
window.openImagePreview = openImagePreview;
window.closeImagePreview = closeImagePreview;
window.downloadPreviewImage = downloadPreviewImage;

// --- Expose global functions for inline onclick ---
window.studioGoToStep = studioGoToStep;
window.studioCopyScript = studioCopyScript;
window.studioCopyChunk = studioCopyChunk;
window.studioToggleScene = studioToggleScene;
window.studioCopyScenePrompt = studioCopyScenePrompt;
window.studioGenerateSceneImage = studioGenerateSceneImage;
window.studioRegenerateSceneImage = studioRegenerateSceneImage;
window.studioSelectIdea = studioSelectIdea;
window.studioSyncScriptEdits = studioSyncScriptEdits;
window.studioGenerateAllSelected = studioGenerateAllSelected;
window.studioUploadDnaCover = studioUploadDnaCover;
window.studioRemoveDnaCover = studioRemoveDnaCover;
window.studioUploadSceneImage = studioUploadSceneImage;
window.studioAddCustomImage = studioAddCustomImage;
window.studioRemoveExtraImage = studioRemoveExtraImage;
window.studioGenerateExtraImage = studioGenerateExtraImage;
window.studioCopyExtraPrompt = studioCopyExtraPrompt;
window.studioUploadExtraImage = studioUploadExtraImage;

// Voice / TTS
window.studioOnTonePresetChange = studioOnTonePresetChange;
window.studioSuggestTone = studioSuggestTone;
window.studioApplyRecommendedVoice = studioApplyRecommendedVoice;
window.studioGenerateChunkVoice = studioGenerateChunkVoice;
window.studioPlayChunkVoice = studioPlayChunkVoice;
window.studioDownloadChunkVoice = studioDownloadChunkVoice;
window.studioGenerateAllVoices = studioGenerateAllVoices;

// Initialize studio when DOM is ready
initStudio();
