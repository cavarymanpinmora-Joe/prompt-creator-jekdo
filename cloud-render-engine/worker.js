// ============================================================
// worker.js — BullMQ Worker: Processes video render jobs
// ============================================================
require('dotenv').config();
const { Worker } = require('bullmq');
const path = require('path');
const fs = require('fs');
const AdmZip = require('adm-zip');
const fse = require('fs-extra');
const VideoEngine = require('./engine');

// ─────────────────────────────────────────────────────────────────────────────
// Helper: Parse short_script.txt → build script.json format for VideoEngine
// Expected assets: line_001.mp3 / line_001.wav and broll_001.jpg / broll_001.png
// ─────────────────────────────────────────────────────────────────────────────
function getAudioDuration(filePath) {
    try {
        const { execSync } = require('child_process');
        const out = execSync(
            `ffprobe -i "${filePath}" -show_entries format=duration -v quiet -of csv=p=0`,
            { timeout: 10000 }
        ).toString().trim();
        const dur = parseFloat(out);
        return isNaN(dur) ? 5 : dur;
    } catch (_) {
        return 5;
    }
}

/**
 * Detect leading silence duration using ffmpeg silencedetect.
 * Returns the duration (in seconds) of silence at the start of the audio file.
 * Falls back to 0.35s if detection fails.
 */
function getLeadingSilence(filePath) {
    try {
        const { execSync } = require('child_process');
        // silencedetect: noise threshold -30dB, minimum duration 0.02s
        const out = execSync(
            `ffmpeg -i "${filePath}" -af silencedetect=noise=-30dB:d=0.02 -f null - 2>&1`,
            { timeout: 10000 }
        ).toString();
        // Parse first silence_end value (= leading silence duration)
        const match = out.match(/silence_end:\s*([\d.]+)/);
        if (match) {
            const silenceEnd = parseFloat(match[1]);
            // Cap at 1.5s to avoid outliers (e.g., intentional pauses)
            return Math.min(silenceEnd, 1.5);
        }
        return 0.35; // fallback
    } catch (_) {
        return 0.35;
    }
}

function buildShortsScriptJson(workDir) {
    const scriptPath = path.join(workDir, 'short_script.txt');
    if (!fs.existsSync(scriptPath)) return null;

    const content = fs.readFileSync(scriptPath, 'utf8');
    const lines = content.split('\n');

    // [Short Mode V2] Auto-detect format
    const isV2Format = content.includes('[VOICE]');

    // Read subtitles.json if present (from Main Studio Short Mode Whisper generation)
    let subtitlesMap = [];
    const subsPath = path.join(workDir, 'subtitles.json');
    if (fs.existsSync(subsPath)) {
        try {
            subtitlesMap = JSON.parse(fs.readFileSync(subsPath, 'utf8'));
            console.log(`[buildShortsScriptJson] Loaded subtitles for ${subtitlesMap.length} scenes`);
        } catch (_) {}
    }

    let scenes;

    if (isV2Format) {
        // ── V2 Parser: VOICE / SUB / BROLL / TEXT ──────────────────────────────
        console.log('[buildShortsScriptJson] V2 format detected — parsing VOICE/SUB/BROLL/TEXT');
        const blocks = [];
        let current = null;

        for (const raw of lines) {
            const line = raw.trim();
            if (line.startsWith('[VOICE]')) {
                if (current && current.voice) blocks.push(current);
                current = { voice: line.replace(/^\[VOICE\]\s*/, ''), subs: [], broll: '', text: '' };
            } else if (line.startsWith('[SUB]') && current) {
                current.subs.push(line.replace(/^\[SUB\]\s*/, ''));
            } else if (line.startsWith('[BROLL]') && current) {
                current.broll = line.replace(/^\[BROLL\]\s*/, '');
            } else if (line.startsWith('[TEXT]') && current) {
                current.text = line.replace(/^\[TEXT\]\s*/, '');
            }
        }
        if (current && current.voice) blocks.push(current);
        if (blocks.length === 0) return null;

        scenes = blocks.map((b, idx) => {
            const num = String(idx + 1).padStart(3, '0');
            const tryFiles = (base, exts) => exts.map(e => `${base}.${e}`).find(f => fs.existsSync(path.join(workDir, f))) || null;

            const audioFile = tryFiles(`line_${num}`, ['mp3', 'wav']);
            const imageFile = tryFiles(`broll_${num}`, ['jpg', 'jpeg', 'png']);
            const duration = audioFile ? getAudioDuration(path.join(workDir, audioFile)) : 5;
            const triggerText = b.text || '';

            return {
                id: idx + 1,
                text: b.voice,                     // VOICE → narration/TTS (ลื่นหู)
                subtitleLines: b.subs,             // SUB[] → subtitle lines (สั้น อ่านง่าย)
                duration,
                audioFile,
                imageFile,
                triggerText,                       // TEXT → B-roll trigger
                visualCues: imageFile ? [{ imageFile, triggerText, enabled: true }] : [],
                subtitles: subtitlesMap[idx] || [],
                onScreenText: {
                    text: triggerText,
                    x: 50, y: 30,
                    fontSize: 48,
                    font: 'Kanit',
                    glowEffect: false,
                    color: '#ffcc00'
                }
            };
        });

        console.log(`[buildShortsScriptJson] V2: Parsed ${blocks.length} blocks → ${scenes.length} scenes`);

    } else {
        // ── V1 Legacy Parser: LINE / BROLL / TEXT (backward compat) ───────────
        console.log('[buildShortsScriptJson] V1 (legacy) format detected — parsing LINE/BROLL/TEXT');
        const triplets = [];
        let current = null;

        for (const raw of lines) {
            const line = raw.trim();
            if (line.startsWith('[LINE]')) {
                if (current && current.line) triplets.push(current);
                current = { line: line.replace(/^\[LINE\]\s*/, ''), broll: '', text: '' };
            } else if (line.startsWith('[BROLL]') && current) {
                current.broll = line.replace(/^\[BROLL\]\s*/, '');
            } else if (line.startsWith('[TEXT]') && current) {
                current.text = line.replace(/^\[TEXT\]\s*/, '');
            }
        }
        if (current && current.line) triplets.push(current);
        if (triplets.length === 0) return null;

        scenes = triplets.map((t, idx) => {
            const num = String(idx + 1).padStart(3, '0');
            const tryFiles = (base, exts) => exts.map(e => `${base}.${e}`).find(f => fs.existsSync(path.join(workDir, f))) || null;

            const audioFile = tryFiles(`line_${num}`, ['mp3', 'wav']);
            const imageFile = tryFiles(`broll_${num}`, ['jpg', 'jpeg', 'png']);
            const duration = audioFile ? getAudioDuration(path.join(workDir, audioFile)) : 5;
            const triggerText = t.text || '';

            return {
                id: idx + 1,
                text: t.line,
                duration,
                audioFile,
                imageFile,
                triggerText, // [Story Flow]
                visualCues: imageFile ? [{ imageFile, triggerText, enabled: true }] : [], // [Story Flow]
                subtitles: subtitlesMap[idx] || [],
                onScreenText: {
                    text: triggerText,
                    x: 50, y: 30,
                    fontSize: 48,
                    font: 'Kanit',
                    glowEffect: false,
                    color: '#ffcc00'
                }
            };
        });

        console.log(`[buildShortsScriptJson] V1: Parsed ${triplets.length} triplets → ${scenes.length} scenes`);
    }

    return {
        projectInfo: { title: 'Short', canvasWidth: 360, canvasHeight: 640 },
        scenes
    };
}

const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');
const OUTPUT_DIR = process.env.OUTPUT_DIR || path.join(__dirname, 'outputs');
const WORK_DIR_BASE = process.env.WORK_DIR || path.join(__dirname, 'workdirs');

// Ensure output and workdir directories exist
fse.ensureDirSync(OUTPUT_DIR);
fse.ensureDirSync(WORK_DIR_BASE);

const worker = new Worker(
    'video-render',
    async (job) => {
        const { jobId, zipPath, renderConfig = {} } = job.data;

        const workDir = path.join(WORK_DIR_BASE, jobId);

        console.log(`\n[Worker] Starting job: ${jobId}`);
        console.log(`[Worker] ZIP path: ${zipPath}`);

        try {
            // --- Step 1: Extract ZIP ---
            console.log(`[Worker] Extracting ZIP...`);
            fse.ensureDirSync(workDir);
            const zip = new AdmZip(zipPath);
            zip.extractAllTo(workDir, true);
            console.log(`[Worker] Extracted to: ${workDir}`);

            // --- Step 2: Read script data ---
            // Auto-detect: if short_script.txt exists and script.json does NOT → Shorts Queue format
            // Otherwise → Main Studio format (script.json)
            let scriptData;
            const shortScriptPath = path.join(workDir, 'short_script.txt');
            const scriptJsonPath = path.join(workDir, 'script.json');
            if (fs.existsSync(shortScriptPath) && !fs.existsSync(scriptJsonPath)) {
                console.log(`[Worker] Shorts Queue format detected — building script from short_script.txt`);
                scriptData = buildShortsScriptJson(workDir);
                if (!scriptData) throw new Error('short_script.txt not found or has no valid [LINE] entries');
                console.log(`[Worker] Built ${scriptData.scenes.length} scenes from short_script.txt`);
            } else {
                if (!fs.existsSync(scriptJsonPath)) throw new Error('script.json not found in ZIP');
                console.log(`[Worker] Main Studio format detected — reading script.json`);
                scriptData = JSON.parse(fs.readFileSync(scriptJsonPath, 'utf8'));
            }

            // --- Step 3: Merge render config (job data takes priority, render_config.json as fallback) ---
            let fileRenderConfig = {};
            const configPath = path.join(workDir, 'render_config.json');
            if (fs.existsSync(configPath)) {
                fileRenderConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                console.log('[Worker] Found render_config.json fallback:', fileRenderConfig);
            }
            // Job renderConfig from UI overrides file config
            // Also merge projectInfo from script.json (contains bRollDuration, coverDuration, etc.)
            const projectConfig = scriptData.projectInfo || {};
            const mergedRenderConfig = { ...projectConfig, ...fileRenderConfig, ...renderConfig };
            console.log('[Worker] Final render config:', mergedRenderConfig);

            // --- Step 4: Initialize Engine & Render ---
            const engine = new VideoEngine(workDir);

            // Re-measure actual audio durations via ffprobe to prevent subtitle drift.
            // Frontend-stored scene.duration may differ slightly from actual file length
            // (ElevenLabs silence padding variation). Accumulates across scenes → subtitle delay.
            scriptData.scenes.forEach((scene, idx) => {
                if (scene.audioFile) {
                    const audioPath = path.join(workDir, scene.audioFile);
                    if (fs.existsSync(audioPath)) {
                        const measured = getAudioDuration(audioPath);
                        if (scene.duration && Math.abs(measured - scene.duration) > 0.05) {
                            console.log(`[Worker] Scene ${idx} duration corrected: ${scene.duration.toFixed(2)}s → ${measured.toFixed(2)}s (Δ${(measured - scene.duration).toFixed(3)}s)`);
                        }
                        scene.duration = measured;

                        // Detect leading silence per audio file for accurate subtitle pre-roll
                        const silence = getLeadingSilence(audioPath);
                        scene.leadingSilence = silence;
                        console.log(`[Worker] Scene ${idx} leadingSilence: ${silence.toFixed(3)}s`);
                    }
                }
            });

            engine.loadScript(scriptData);

            console.log('[Worker] Scene 1 data:', JSON.stringify(scriptData.scenes[0], null, 2));

            // [Bug #5] Detect overlay asset from extracted ZIP and set path in renderConfig
            const overlayCandidates = ['overlay.webm', 'overlay.mov', 'overlay.mp4'];
            const overlayFilename = overlayCandidates.find(filename => fs.existsSync(path.join(workDir, filename)));
            if (overlayFilename) {
                const overlayPath = path.join(workDir, overlayFilename);
                mergedRenderConfig.customOverlayPath = overlayPath;
                mergedRenderConfig.customOverlayHasAlpha = overlayFilename.endsWith('.webm') || overlayFilename.endsWith('.mov');
                console.log(`[Worker] Found overlay: ${overlayPath} (alpha=${mergedRenderConfig.customOverlayHasAlpha})`);
            }
            const bgmFilename = scriptData.projectInfo?.bgMusic;
            if (bgmFilename) {
                const bgmPath = path.join(workDir, bgmFilename);
                if (fs.existsSync(bgmPath)) {
                    mergedRenderConfig.customBgmPath = bgmPath;
                    console.log(`[Worker] Found BGM: ${bgmPath}`);
                }
            }

            // [Bug #2] Extract per-scene subtitles and pass to engine.render()
            const subtitlesData = scriptData.scenes.map(scene => scene.subtitles || []);

            const outputPath = path.join(OUTPUT_DIR, `${jobId}.mp4`);

            console.log(`[Worker] Rendering to: ${outputPath}`);

            await engine.render(
                outputPath,
                (pct) => {
                    job.updateProgress(Math.round(pct));
                },
                mergedRenderConfig,
                subtitlesData  // [Bug #2] pass subtitles so engine can split them per phrase
            );


            // --- Step 5: Upload to Google Drive (Optional) ---
            let gdriveUrl = null;
            const skipGdrive = renderConfig.skipGdriveUpload === true || process.env.DISABLE_GDRIVE_UPLOAD === 'true';
            if (!skipGdrive) {
                const { uploadToDrive } = require('./gdrive');
                const projectTitle = scriptData.projectInfo?.title || 'Video';
                try {
                    // Upload MP4 and ZIP into a subfolder named after the project title
                    const safeTitle = projectTitle.replace(/[\/\\:*?"<>|]/g, '-').trim().substring(0, 100);
                    gdriveUrl = await uploadToDrive(outputPath, 'video/mp4', `${safeTitle}.mp4`, projectTitle);
                    await uploadToDrive(zipPath, 'application/zip', `${safeTitle}.zip`, projectTitle);
                } catch (e) {
                    console.error(`[Worker] GDrive upload failed:`, e.message);
                }
            } else {
                console.log(`[Worker] GDrive upload skipped (skipGdriveUpload=${renderConfig.skipGdriveUpload}, env=${process.env.DISABLE_GDRIVE_UPLOAD})`);
            }

            // --- Step 6: Cleanup work directory ---
            fse.removeSync(workDir);

            // Optionally, we could remove zipPath and outputPath if gdriveUrl exists to save space, 
            // but we leave them for frontend direct download fallback for now.
            // fse.removeSync(zipPath); 
            // if (gdriveUrl) fse.removeSync(outputPath);

            console.log(`[Worker] Cleanup done. Output: ${outputPath}`);

            return { outputPath, jobId, gdriveUrl };

        } catch (err) {
            // Cleanup on error too
            fse.removeSync(workDir);
            console.error(`[Worker] Job ${jobId} FAILED:`, err.message);
            throw err;
        }
    },
    {
        connection: {
            host: REDIS_HOST,
            port: REDIS_PORT,
        },
        concurrency: 2, // Process 2 render jobs at a time
    }
);

worker.on('completed', (job, result) => {
    console.log(`[Worker] ✅ Job ${job.id} completed. Output: ${result.outputPath}`);
});

worker.on('failed', (job, err) => {
    console.error(`[Worker] ❌ Job ${job.id} failed: ${err.message}`);
});

console.log('🎬 Cloud Render Worker started. Waiting for jobs...');
