const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
const path = require('path');
const fs = require('fs');

// Set the path to the statically linked ffmpeg binary
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

class VideoEngine {
    constructor(workDir) {
        this.workDir = workDir;
        this.script = null;
        this.currentProcess = null; // Track FFmpeg process for cleanup
    }

    loadScript(scriptData) {
        this.script = scriptData;
    }

    getOstEffect(ost) {
        const effect = typeof ost?.effect === 'string' ? ost.effect.toLowerCase() : '';
        if (effect === 'glow' || effect === 'shimmer') {
            return effect;
        }
        return ost?.glowEffect ? 'glow' : 'none';
    }

    estimateOstBounds(text, fontSize) {
        const lines = String(text || '').split('\\N');
        const longestLine = lines.reduce((max, line) => Math.max(max, line.length), 0) || 1;
        return {
            width: Math.max(Math.round(fontSize * 3.2), Math.round(longestLine * fontSize * 0.7)),
            height: Math.max(fontSize, Math.round(lines.length * fontSize * 1.35))
        };
    }

    hexColorToAss(hex) {
        if (!hex) return '';
        hex = hex.replace('#', '');
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        if (hex.length !== 6) return '';
        const r = hex.substring(0, 2).toUpperCase();
        const g = hex.substring(2, 4).toUpperCase();
        const b = hex.substring(4, 6).toUpperCase();
        return `\\1c&H${b}${g}${r}&`;
    }

    buildOstDialogueLines({ effect, startStr, endStr, currentTime, duration, posX, posY, fontFamily, fontSize, color, cleanTitle, fadeDur }) {
        const colorTag = this.hexColorToAss(color);
        const baseTag = `{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}${colorTag}\\b1\\bord1.2\\shad2\\4c&H000000&\\fad(${fadeDur},${fadeDur})}`;
        if (effect === 'none') {
            return [`Dialogue: 1,${startStr},${endStr},Title,,0,0,0,,${baseTag}${cleanTitle}\n`];

        }
        if (effect === 'glow') {
            return [
                `Dialogue: 1,${startStr},${endStr},Title,,0,0,0,,${baseTag}${cleanTitle}\n`,
                `Dialogue: 2,${startStr},${endStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1\\1a&HFF&\\3c&H80DBFF&\\3a&HDB&\\bord4\\blur4.6\\shad0\\fad(${fadeDur},${fadeDur})}${cleanTitle}\n`,
                `Dialogue: 3,${startStr},${endStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1\\1a&HFF&\\3c&H9BE8FF&\\3a&HE9&\\bord2.2\\blur1.6\\shad0\\fad(${fadeDur},${fadeDur})}${cleanTitle}\n`
            ];
        }
        const bounds = this.estimateOstBounds(cleanTitle, fontSize);
        const bandWidth = Math.max(Math.round(fontSize * 1.1), Math.round(bounds.width * 0.18));
        const sweepSpan = bounds.width + bandWidth * 2;
        const top = Math.max(0, posY - Math.round(fontSize * 0.18));
        const bottom = posY + bounds.height + Math.round(fontSize * 0.12);
        const cycleDuration = 2.8;
        const stepCount = 4;
        const lines = [`Dialogue: 1,${startStr},${endStr},Title,,0,0,0,,${baseTag}${cleanTitle}\n`];
        let t = currentTime;
        while (t < currentTime + duration) {
            const cycleEnd = Math.min(t + cycleDuration, currentTime + duration);
            const activeDuration = cycleEnd - t;
            const stepDuration = activeDuration / stepCount;
            for (let step = 0; step < stepCount; step++) {
                const segStart = t + step * stepDuration;
                const segEnd = Math.min(segStart + stepDuration * 0.88, currentTime + duration);
                if (segEnd <= segStart) {
                    continue;
                }
                const progress = stepCount === 1 ? 0.5 : step / (stepCount - 1);
                const bandLeft = Math.round(posX - bandWidth + progress * sweepSpan);
                const bandRight = bandLeft + bandWidth;
                const segStartStr = this.formatAssTime(segStart);
                const segEndStr = this.formatAssTime(segEnd);
                const segmentMs = Math.max(120, Math.round((segEnd - segStart) * 1000));
                const segFadeIn = Math.min(160, Math.round(segmentMs * 0.35));
                const segFadeOut = Math.min(220, Math.round(segmentMs * 0.45));
                lines.push(`Dialogue: 2,${segStartStr},${segEndStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1\\clip(${bandLeft},${top},${bandRight},${bottom})\\1c&HEDF8FF&\\1a&H54&\\bord0\\blur0.8\\shad0\\fad(${segFadeIn},${segFadeOut})}${cleanTitle}\n`);
            }
            t += cycleDuration;
        }
        return lines;
    }

    /**
     * Generate an .ass subtitle file from the script scenes.
     * Supports dual-layer: Title (on-screen text) + Default (narration subtitle)
     */
    generateAssFile(outputPath, renderConfig, subtitles = null, sceneGapSeconds = 0) {
        // Get video resolution for positioning calculations
        const isHorizontal = renderConfig.orientation === 'horizontal';
        const resHeight = renderConfig.resolutionHeight || 1080;
        const resWidth = isHorizontal
            ? Math.round((resHeight * 16) / 9)
            : Math.round((resHeight * 9) / 16);

        // Scale font sizes relative to 1080p baseline
        // At 480p: scale = 0.44, at 720p: scale = 0.67, at 1080p: scale = 1.0
        const resScale = resHeight / 1080;
        const defaultFontSize = Math.round((renderConfig.subtitleFontSize || 36) * resScale);
        const titleFontSize = Math.round(48 * resScale);
        const subtitleFont = renderConfig.subtitleFontFamily || 'Inter';

        let assContent = `[Script Info]
Title: Video Automation Studio Subtitles
ScriptType: v4.00+
PlayResX: ${resWidth}
PlayResY: ${resHeight}
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${subtitleFont},${defaultFontSize},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,2,2,2,20,20,40,1
Style: Title,Kanit,${titleFontSize},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,3,7,20,20,30,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

        let currentTime = 0;
        const totalScenes = this.script.scenes.length;
        this.script.scenes.forEach((scene, index) => {
            let duration = scene.duration || 5;

            // Apply padding logic to match render timeline
            if (index === 0 && renderConfig.bgmIntroDelay) {
                currentTime += renderConfig.bgmIntroDelay;
            }

            // OST timing: Hook (scene 1) starts at 0s with BGM, last scene extends by outroDelay
            const ostStart = (index === 0 && renderConfig.bgmIntroDelay) ? 0 : currentTime;
            const ostEndExtra = (index === totalScenes - 1 && renderConfig.bgmOutroDelay) ? renderConfig.bgmOutroDelay : 0;
            const startStr = this.formatAssTime(ostStart);
            const endStr = this.formatAssTime(currentTime + duration + ostEndExtra);

            // Layer 1-3: On-Screen Titles (Hook support for 3 lines)
            const ostLayers = [
                scene.onScreenText,
                scene.onScreenText2,
                scene.onScreenText3
            ];

            ostLayers.forEach(ost => {
                if (ost && ost.text) {
                    const posX = Math.round((ost.x / 100) * resWidth);
                    const posY = Math.round((ost.y / 100) * resHeight);
                    const fontSize = Math.round((ost.fontSize || 48) * resScale);
                    const fontFamily = ost.fontFamily || ost.font || 'Kanit';
                    const color = ost.color;
                    const cleanTitle = ost.text.replace(/\r?\n/g, '\\N');
                    const fadeDur = Math.min(400, Math.round(duration * 1000 * 0.15));
                    const ostLines = this.buildOstDialogueLines({
                        effect: this.getOstEffect(ost),
                        startStr,
                        endStr,
                        currentTime,
                        duration,
                        posX,
                        posY,
                        fontFamily,
                        fontSize,
                        color,
                        cleanTitle,
                        fadeDur
                    });
                    assContent += ostLines.join('');
                }
            });

            // Layer 0: Narration Subtitle (bottom-center, default style)
            if (scene.text) {
                // If we have precise Whisper+Gemini subtitles for this scene
                if (subtitles && subtitles[index] && Array.isArray(subtitles[index])) {
                    subtitles[index].forEach(phrase => {
                        // Offset by the scene's current time start, clamp to scene boundary
                        const pStart = this.formatAssTime(currentTime + Math.max(0, Math.min(phrase.start, duration)));
                        const pEnd = this.formatAssTime(currentTime + Math.max(0.05, Math.min(phrase.end, duration)));
                        const cleanText = phrase.text.replace(/\r?\n/g, '\\N');
                        assContent += `Dialogue: 0,${pStart},${pEnd},Default,,0,0,0,,${cleanText}\n`;
                    });
                } else {
                    // Fallback to static text block for the entire scene duration
                    const cleanText = scene.text.replace(/\r?\n/g, '\\N');
                    assContent += `Dialogue: 0,${startStr},${endStr},Default,,0,0,0,,${cleanText}\n`;
                }
            }

            currentTime += duration;

            // Add scene gap offset for subtitle timing (except last scene)
            if (index < this.script.scenes.length - 1) {
                currentTime += sceneGapSeconds;
            }
        });

        fs.writeFileSync(outputPath, assContent, 'utf8');
        return outputPath;
    }

    formatAssTime(seconds) {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        const cs = Math.floor((seconds % 1) * 100);
        return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`;
    }

    /**
     * Build the complex FFmpeg command based on the loaded JSON script.
     * @param {string} outputPath Where to save the final MP4.
     * @param {function} onProgress Callback for rendering progress.
     */
    async render(outputPath, onProgressCallback, config = {}, subtitles = null) {
        return new Promise((resolve, reject) => {
            if (!this.script) {
                return reject(new Error('No script data loaded'));
            }

            // ──────────────────────────────────────────
            // CONFIGURABLE: Scene Breathing Gap (seconds)
            // Adds silence gap between scene transitions
            // Change this value to adjust the "breathing room"
            // Default: 1.5 = natural pause, 0 = no gap
            // ──────────────────────────────────────────
            const SCENE_GAP_SECONDS = 1.5;

            // ──────────────────────────────────────────
            // CONFIGURABLE: Fade transition duration (seconds)
            // Change this value to adjust how fast/slow images fade in/out
            // Default: 1.0 = smooth and cinematic, 0.5 = snappy
            // ──────────────────────────────────────────
            const FADE_DURATION_SEC = 1.0;

            // Apply defaults for config
            const renderConfig = {
                resolutionHeight: config.resolutionHeight ? parseInt(config.resolutionHeight) : 1920,
                orientation: config.orientation || 'vertical',
                enableZoom: config.enableZoom !== undefined ? config.enableZoom : true,
                enableFade: config.enableFade !== undefined ? config.enableFade : true,
                enableBgm: config.enableBgm !== undefined ? config.enableBgm : true,
                customBgmPath: config.customBgmPath || null,
                customOverlayPath: config.customOverlayPath || null,
                bgmIntroDelay: config.bgmIntroDelay || 0,
                bgmOutroDelay: config.bgmOutroDelay || 0,
                bgmDuckingVolume: config.bgmDuckingVolume !== undefined ? config.bgmDuckingVolume : 0.15,
                enableSubs: config.enableSubs !== undefined ? config.enableSubs : true,
                subtitleFontSize: config.subtitleFontSize || 36,
                subtitleFontFamily: config.subtitleFontFamily || 'Inter'
            };

            // Calculate width based on orientation aspect ratio
            const isHorizontal = renderConfig.orientation === 'horizontal';
            const width = isHorizontal
                ? Math.round((renderConfig.resolutionHeight * 16) / 9)
                : Math.round((renderConfig.resolutionHeight * 9) / 16);

            // Ensure width is even number for FFmpeg mp4 encoder
            const finalWidth = width % 2 === 0 ? width : width + 1;
            const resString = `${finalWidth}:${renderConfig.resolutionHeight}`;
            const resStringFx = `${finalWidth}x${renderConfig.resolutionHeight}`;

            const command = ffmpeg();
            const inputs = [];
            const complexFilters = [];

            let totalDuration = 0;
            let originalVideoDuration = 0;
            let currentInputIndex = 0;

            const fps = 30;
            const bRollDuration = config.bRollDuration !== undefined ? parseInt(config.bRollDuration) : 30;
            const coverDuration = config.coverDuration !== undefined ? parseFloat(config.coverDuration) : 4;

            // 1. Calculate durations (including scene gaps)
            const numGaps = Math.max(0, this.script.scenes.length - 1);
            const totalGapDuration = SCENE_GAP_SECONDS * numGaps;

            this.script.scenes.forEach((scene, index) => {
                let duration = scene.duration || 5;
                originalVideoDuration += duration;

                if (index === 0 && renderConfig.bgmIntroDelay) {
                    duration += renderConfig.bgmIntroDelay;
                }
                if (index === this.script.scenes.length - 1 && renderConfig.bgmOutroDelay) {
                    duration += renderConfig.bgmOutroDelay;
                }

                totalDuration += duration;
            });

            // Add gap durations to total
            totalDuration += totalGapDuration;

            // 2. Base DNA Image Stream
            let dnaPath = path.join(this.workDir, 'cover_dna.png');
            if (!fs.existsSync(dnaPath)) {
                dnaPath = path.join(this.workDir, 'cover_dna.jpg');
            }
            if (!fs.existsSync(dnaPath)) {
                // Fallback to first scene image if no cover_dna is found
                if (this.script.scenes.length > 0 && this.script.scenes[0].imageFile) {
                    dnaPath = path.join(this.workDir, this.script.scenes[0].imageFile);
                }
            }

            if (fs.existsSync(dnaPath)) {
                command.input(dnaPath);
                command.inputOptions([`-loop 1`, `-t ${totalDuration}`]);
            } else {
                // Fallback to absolute black screen if literally no images exist
                command.input('color=c=black:s=' + resStringFx + ':d=' + totalDuration).inputFormat('lavfi');
            }

            complexFilters.push(`[${currentInputIndex}:v]scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},setsar=1,format=rgba,fps=${fps}[baseVideo]`);
            let finalVideoMap = '[baseVideo]';
            currentInputIndex++;

            // 2.5 Add Subtitles BEFORE B-Rolls (so B-Rolls cover them)
            if (renderConfig.enableSubs) {
                const tempAssPath = path.join(this.workDir, 'temp_subs.ass');
                try {
                    this.generateAssFile(tempAssPath, renderConfig, subtitles, SCENE_GAP_SECONDS);
                    const escapedPath = tempAssPath.replace(/\\/g, '/').replace(/:/g, '\\:');
                    // Point FFmpeg to bundled fonts so Kanit/Inter/Prompt render correctly
                    const fontsDir = path.join(__dirname, 'fonts').replace(/\\/g, '/').replace(/:/g, '\\:');
                    complexFilters.push(`${finalVideoMap}subtitles='${escapedPath}':fontsdir='${fontsDir}'[videoWithSubs]`);
                    finalVideoMap = '[videoWithSubs]';
                } catch (err) {
                    console.error("Subtitle generation failed:", err);
                }
            }

            // 3. Process Scenes (Smart DNA → B-Roll → DNA Timeline)
            // Each scene timeline:
            // |--- Cover Duration ---|--- B-Roll Duration ---|--- DNA until scene ends ---|
            //      DNA + OST             B-roll images            DNA + OST
            let videoTime = 0;
            this.script.scenes.forEach((scene, index) => {
                let actualDuration = scene.duration || 5;
                if (index === 0 && renderConfig.bgmIntroDelay) {
                    actualDuration += renderConfig.bgmIntroDelay;
                }
                if (index === this.script.scenes.length - 1 && renderConfig.bgmOutroDelay) {
                    actualDuration += renderConfig.bgmOutroDelay;
                }

                let overlays = [];
                const sceneSubs = (subtitles && subtitles[index]) ? subtitles[index] : [];

                if (scene.visualCues && scene.visualCues.length > 0) {
                    scene.visualCues.forEach((cue, cueIdx) => {
                        if (!cue.imageFile) return;
                        const imgPath = path.join(this.workDir, cue.imageFile);
                        if (!fs.existsSync(imgPath)) return;

                        let bRollStart = coverDuration; // fallback
                        if (sceneSubs.length > 0 && cue.triggerText) {
                            const cleanTrigger = cue.triggerText.replace(/[\s.,!?;:"'\[\]()]+/g, '').substring(0, 8);
                            if (cleanTrigger.length > 0) {
                                const match = sceneSubs.find(s => s.text && s.text.replace(/[\s.,!?;:"'\[\]()]+/g, '').includes(cleanTrigger));
                                if (match) {
                                    // Enforce Strict Safe Zone: wait at least coverDuration seconds
                                    bRollStart = Math.max(match.start, coverDuration);
                                }
                            }
                        } else if (cueIdx > 0) {
                            bRollStart = coverDuration + (cueIdx * bRollDuration);
                        }
                        overlays.push({ imgPath, bRollStart, id: `bRoll_${index}_${cueIdx}` });
                    });
                } else if (scene.imageFile) {
                    // Fallback to legacy single image logic
                    const imgPath = path.join(this.workDir, scene.imageFile);
                    if (fs.existsSync(imgPath)) {
                        overlays.push({ imgPath, bRollStart: Math.min(coverDuration, actualDuration), id: `bRoll_${index}` });
                    }
                }

                // Ensure chronological order
                overlays.sort((a, b) => a.bRollStart - b.bRollStart);

                for (let j = 0; j < overlays.length; j++) {
                    const overlay = overlays[j];

                    const remainingAfterStart = actualDuration - overlay.bRollStart;
                    let displayDuration = Math.min(remainingAfterStart, bRollDuration);

                    if (j < overlays.length - 1) {
                        const timeToNext = overlays[j + 1].bRollStart - overlay.bRollStart;
                        if (timeToNext > 0) displayDuration = Math.min(displayDuration, timeToNext);
                    }

                    if (displayDuration > 0 && overlay.bRollStart < actualDuration) {
                        // Only add input when we will actually use it
                        command.input(overlay.imgPath);
                        let bRollFilter = `[${currentInputIndex}:v]`;

                        if (renderConfig.enableZoom) {
                            const zoomFactor = "min(zoom+0.0015,1.5)";
                            const totalFrames = displayDuration * fps;
                            bRollFilter += `scale=8000:-1,zoompan=z='${zoomFactor}':d=${totalFrames}:s=${resStringFx}:fps=${fps},format=rgba`;
                        } else {
                            command.inputOptions([`-loop 1`, `-t ${displayDuration}`]);
                            bRollFilter += `scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},setsar=1,fps=${fps},format=rgba`;
                        }

                        if (renderConfig.enableFade) {
                            const fadeOutStart = Math.max(0, displayDuration - FADE_DURATION_SEC);
                            bRollFilter += `,fade=t=in:st=0:d=${FADE_DURATION_SEC}:alpha=1,fade=t=out:st=${fadeOutStart}:d=${FADE_DURATION_SEC}:alpha=1`;
                        } else {
                            bRollFilter += `,colorchannelmixer=aa=1`;
                        }

                        bRollFilter += `[${overlay.id}]`;
                        complexFilters.push(bRollFilter);

                        const bRollAbsoluteStart = videoTime + overlay.bRollStart;
                        complexFilters.push(`[${overlay.id}]setpts=PTS+${bRollAbsoluteStart}/TB[pts_${overlay.id}]`);
                        complexFilters.push(`${finalVideoMap}[pts_${overlay.id}]overlay=shortest=0:eval=init:enable='between(t,${bRollAbsoluteStart},${bRollAbsoluteStart + displayDuration})'[vid_${overlay.id}]`);

                        finalVideoMap = `[vid_${overlay.id}]`;
                        currentInputIndex++;
                    }
                }

                videoTime += actualDuration;

                // Add scene gap (breathing room) after each scene except the last
                if (index < this.script.scenes.length - 1) {
                    videoTime += SCENE_GAP_SECONDS;
                }
            });

            // 3.5 Add Custom Video Overlay (e.g. Smoke/Dust)
            const overlayPath = renderConfig.customOverlayPath;
            if (overlayPath && fs.existsSync(overlayPath)) {
                console.log("Overlay video exists, adding to ffmpeg inputs...");
                command.input(overlayPath).inputOptions(['-stream_loop', '-1']);
                const overlayIndex = currentInputIndex;
                currentInputIndex++;

                const opacity = renderConfig.overlayOpacity !== undefined ? renderConfig.overlayOpacity : 0.5;

                complexFilters.push(`[${overlayIndex}:v]scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},colorkey=black:0.1:0.2,format=rgba[scaledOverlay]`);
                complexFilters.push(`[scaledOverlay]colorchannelmixer=aa=${opacity}[fadedOverlay]`);
                complexFilters.push(`${finalVideoMap}[fadedOverlay]overlay=shortest=1[finalVideo]`);

                finalVideoMap = '[finalVideo]';
            }

            // 2. Add Audio
            let hasAudio = false;
            let audioInputsCount = 0;
            let audioStartIdx = currentInputIndex; // Correctly track where audio inputs begin

            this.script.scenes.forEach((scene, index) => {
                if (scene.audioFile) {
                    const audioPath = path.join(this.workDir, scene.audioFile);
                    if (fs.existsSync(audioPath)) {
                        command.input(audioPath);
                        hasAudio = true;
                        audioInputsCount++;
                        currentInputIndex++;
                    }
                }
            });

            if (hasAudio) {
                // If there are multiple audios, concat them with silence gaps between
                if (audioInputsCount > 1) {
                    if (SCENE_GAP_SECONDS > 0) {
                        // Pad each audio track (except the last) with silence gap using apad+atrim
                        const paddedStreams = [];
                        for (let i = 0; i < audioInputsCount; i++) {
                            if (i < audioInputsCount - 1) {
                                // Get the scene duration for this audio to calculate pad length
                                const sceneDur = this.script.scenes[i]?.duration || 5;
                                const padDuration = sceneDur + SCENE_GAP_SECONDS;
                                complexFilters.push(`[${audioStartIdx + i}:a]apad,atrim=0:${padDuration}[aPad_${i}]`);
                                paddedStreams.push(`[aPad_${i}]`);
                            } else {
                                paddedStreams.push(`[${audioStartIdx + i}:a]`);
                            }
                        }
                        complexFilters.push(`${paddedStreams.join('')}concat=n=${audioInputsCount}:v=0:a=1[baseAudioRaw]`);
                    } else {
                        const audioStreams = [];
                        for (let i = 0; i < audioInputsCount; i++) {
                            audioStreams.push(`[${audioStartIdx + i}:a]`);
                        }
                        complexFilters.push(`${audioStreams.join('')}concat=n=${audioInputsCount}:v=0:a=1[baseAudioRaw]`);
                    }
                } else {
                    // Only one audio track, format to a generic name
                    complexFilters.push(`[${audioStartIdx}:a]anull[baseAudioRaw]`);
                }

                // Apply intro delay padding to the voiceover track if requested
                if (renderConfig.bgmIntroDelay > 0) {
                    const delayMs = renderConfig.bgmIntroDelay * 1000;
                    complexFilters.push(`[baseAudioRaw]adelay=${delayMs}|${delayMs}[baseAudio]`);
                } else {
                    complexFilters.push(`[baseAudioRaw]anull[baseAudio]`);
                }
            }

            // 3. Add Background Music & Ducking
            let bgmPath = renderConfig.customBgmPath || null;
            if (!bgmPath && this.script.projectInfo && this.script.projectInfo.bgMusic) {
                bgmPath = path.join(this.workDir, this.script.projectInfo.bgMusic);
            }

            let finalAudioMap = '';

            console.log("DEBUG: enableBgm:", renderConfig.enableBgm, "bgmPath:", bgmPath, "totalDuration:", totalDuration);

            if (renderConfig.enableBgm && bgmPath) {
                if (fs.existsSync(bgmPath)) {
                    console.log("BGM file exists, adding to ffmpeg inputs...");
                    // fluent-ffmpeg: inputOptions apply to the most recently added input
                    command.input(bgmPath)
                        .inputOptions(['-stream_loop', '-1']);

                    const bgmIndex = currentInputIndex;
                    currentInputIndex++;

                    // User-controlled BGM volume during speech (0.0 to 1.0)
                    const duckVol = renderConfig.bgmDuckingVolume !== undefined ? renderConfig.bgmDuckingVolume : 0.15;

                    if (hasAudio) {
                        const voiceStart = renderConfig.bgmIntroDelay || 0;
                        const voiceEnd = voiceStart + originalVideoDuration;

                        // Step 1: Pad the voice track with silence to fill the entire video duration
                        // apad adds infinite silence, then atrim clips to exact duration
                        complexFilters.push(`[baseAudio]apad,atrim=0:${totalDuration}[paddedVoice]`);

                        // Step 2: Trim BGM to exact video duration and apply smooth ducking + start/end fades
                        // Mathematical expression for smooth ducking transition (1.5 seconds)
                        const fd = 1.5;
                        const duckExpr =
                            `if(lt(t,${voiceStart - fd}),1,` +
                            `if(lt(t,${voiceStart}),1-(${1 - duckVol})*(t-(${voiceStart - fd}))/${fd},` +
                            `if(lt(t,${voiceEnd}),${duckVol},` +
                            `if(lt(t,${voiceEnd + fd}),${duckVol}+(${1 - duckVol})*(t-${voiceEnd})/${fd},1))))`;

                        complexFilters.push(`[${bgmIndex}:a]atrim=0:${totalDuration},volume=eval=frame:volume='${duckExpr}',afade=t=in:st=0:d=2,afade=t=out:st=${Math.max(0, totalDuration - 2)}:d=2[duckedBgm]`);

                        // Step 3: Mix padded voice + ducked BGM together (duration=first = padded voice length)
                        complexFilters.push(`[paddedVoice][duckedBgm]amix=inputs=2:duration=first:dropout_transition=2[finalAudio]`);
                        finalAudioMap = '[finalAudio]';
                    } else {
                        // No voice: use BGM as the only audio, trimmed to video length
                        complexFilters.push(`[${bgmIndex}:a]atrim=0:${totalDuration}[bgmTrimmed]`);
                        finalAudioMap = '[bgmTrimmed]';
                    }
                } else {
                    console.error(`Missing BGM file: ${bgmPath}`);
                    finalAudioMap = hasAudio ? '[baseAudio]' : '';
                }
            } else {
                finalAudioMap = hasAudio ? '[baseAudio]' : '';
            }

            if (finalAudioMap) {
                command.outputOptions([`-map ${finalVideoMap}`, `-map ${finalAudioMap}`]);
            } else {
                command.outputOptions([`-map ${finalVideoMap}`]);
            }

            command.complexFilter(complexFilters);


            // Setup Encoding Options
            command
                .videoCodec('libx264')
                .outputOptions('-pix_fmt yuv420p')
                .fps(30)
                .on('start', (commandLine) => {
                    console.log('Spawned FFmpeg with command: ' + commandLine);
                })
                .on('progress', (progress) => {
                    if (onProgressCallback && progress.timemark) {
                        try {
                            const timeParts = progress.timemark.split(':');
                            if (timeParts.length === 3) {
                                const hours = parseFloat(timeParts[0]);
                                const mins = parseFloat(timeParts[1]);
                                const secs = parseFloat(timeParts[2]);
                                const currentSecs = (hours * 3600) + (mins * 60) + secs;

                                let calculatedPercent = (currentSecs / totalDuration) * 100;
                                const clamped = Math.min(Math.max(calculatedPercent, 0), 100);
                                onProgressCallback(clamped);
                            }
                        } catch (e) {
                            // Suppress parse errors
                        }
                    }
                })
                .on('error', (err, stdout, stderr) => {
                    console.error('FFmpeg Error:', err.message);
                    console.error('FFmpeg Stderr:', stderr);
                    this.currentProcess = null;
                    reject(err);
                })
                .on('end', () => {
                    this.currentProcess = null;
                    resolve(outputPath);
                })
                .save(outputPath);

            // Store process reference for cleanup
            this.currentProcess = command;
        });
    }

    /**
     * Kill the current FFmpeg process if running.
     */
    kill() {
        if (this.currentProcess) {
            try {
                this.currentProcess.kill('SIGKILL');
                console.log('FFmpeg process killed.');
            } catch (e) {
                console.error('Error killing FFmpeg:', e.message);
            }
            this.currentProcess = null;
        }
    }
}

module.exports = VideoEngine;
