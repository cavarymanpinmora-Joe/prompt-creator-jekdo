// ============================================================
// engine.js — Cloud Rendering Engine (Ported from Desktop v1)
// Differences from Desktop:
//   - ffmpeg path now uses system ffmpeg (installed via apt)
//   - fontsDir is relative to this file instead of app __dirname
// ============================================================
const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');

// On Linux server, FFmpeg is installed via `apt install ffmpeg`
// No need for @ffmpeg-installer. Just point to system binary.
ffmpeg.setFfmpegPath('/usr/bin/ffmpeg');

class VideoEngine {
    constructor(workDir) {
        this.workDir = workDir;
        this.script = null;
        this.currentProcess = null;
    }

    loadScript(scriptData) {
        this.script = scriptData;
    }

    /**
     * Generate an .ass subtitle file from the script scenes.
     * Supports dual-layer: Title (on-screen text) + Default (narration subtitle)
     */
    generateAssFile(outputPath, renderConfig, subtitles = null, sceneGapSeconds = 0) {
        const isHorizontal = renderConfig.orientation === 'horizontal';
        const resHeight = renderConfig.resolutionHeight || 1080;
        const resWidth = isHorizontal
            ? Math.round((resHeight * 16) / 9)
            : Math.round((resHeight * 9) / 16);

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
        this.script.scenes.forEach((scene, index) => {
            let duration = scene.duration || 5;

            if (index === 0 && renderConfig.bgmIntroDelay) {
                currentTime += renderConfig.bgmIntroDelay;
            }

            const startStr = this.formatAssTime(currentTime);
            const endStr = this.formatAssTime(currentTime + duration);

            if (scene.onScreenText && scene.onScreenText.text) {
                const ost = scene.onScreenText;
                const posX = Math.round((ost.x / 100) * resWidth);
                const posY = Math.round((ost.y / 100) * resHeight);
                // [Bug #3] Scale font size from canvas px to video px
                const canvasH = this.script.projectInfo?.canvasHeight || 640;
                const canvasW = this.script.projectInfo?.canvasWidth || 360;
                const scaleFont = isHorizontal ? (resWidth / canvasW) : (resHeight / canvasH);
                const fontSize = Math.round((ost.fontSize || 48) * scaleFont);
                const fontFamily = ost.fontFamily || ost.font || 'Kanit';
                const cleanTitle = ost.text.replace(/\r?\n/g, '\\N');
                // Debug font scale
                if (index === 0) console.log(`[FontScale] canvas=${canvasW}x${canvasH} video=${resWidth}x${resHeight} scale=${scaleFont.toFixed(2)} origSize=${ost.fontSize} -> ${fontSize}px`);
                // Fade duration: 400ms in, 400ms out
                const fadeDur = Math.min(400, Math.round(duration * 1000 * 0.15));
                // All OST text uses bold (\b1) to match preview CSS font-bold
                const baseStyle = `{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1\\fad(${fadeDur},${fadeDur})}`;

                if (ost.glowEffect) {
                    // Match Preview CSS: breathingGlow 2s ease-in-out
                    // Base: text-shadow: 0 0 8px rgba(255,255,255,0.5), 0 2px 8px rgba(0,0,0,0.9)
                    // Peak: text-shadow: 0 0 20px rgba(255,200,50,0.8), 0 2px 8px rgba(0,0,0,0.9)
                    const cycleDuration = 2; // Match CSS 2s
                    const fadeMs = Math.round((cycleDuration / 2) * 1000);

                    // Layer 1 (bottom): Main crisp text with dark drop shadow
                    assContent += `Dialogue: 1,${startStr},${endStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1\\bord1\\shad3\\4c&H000000&\\fad(${fadeDur},${fadeDur})}${cleanTitle}\n`;

                    // Layer 2 (middle): Soft white base glow (always visible)
                    assContent += `Dialogue: 2,${startStr},${endStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1\\bord4\\blur4\\3c&HFFFFFF&\\1a&H80&\\fad(${fadeDur},${fadeDur})}${cleanTitle}\n`;

                    // Layer 3 (top): Golden breathing glow — CSS rgba(255,200,50) = ASS BGR &H0032C8FF&
                    let t = currentTime;
                    while (t < currentTime + duration) {
                        const segEnd = Math.min(t + cycleDuration, currentTime + duration);
                        const segStartStr = this.formatAssTime(t);
                        const segEndStr = this.formatAssTime(segEnd);
                        assContent += `Dialogue: 3,${segStartStr},${segEndStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1\\bord6\\blur6\\3c&H0032C8FF&\\1a&H40&\\fad(${fadeMs},${fadeMs})}${cleanTitle}\n`;
                        t += cycleDuration;
                    }
                } else {
                    assContent += `Dialogue: 1,${startStr},${endStr},Title,,0,0,0,,${baseStyle}${cleanTitle}\n`;
                }

            }

            if (scene.text) {
                if (subtitles && subtitles[index] && Array.isArray(subtitles[index])) {
                    subtitles[index].forEach(phrase => {
                        const pStart = this.formatAssTime(currentTime + phrase.start);
                        const pEnd = this.formatAssTime(currentTime + phrase.end);
                        const cleanText = phrase.text.replace(/\r?\n/g, '\\N');
                        assContent += `Dialogue: 0,${pStart},${pEnd},Default,,0,0,0,,${cleanText}\n`;
                    });
                } else {
                    const cleanText = scene.text.replace(/\r?\n/g, '\\N');
                    assContent += `Dialogue: 0,${startStr},${endStr},Default,,0,0,0,,${cleanText}\n`;
                }
            }

            currentTime += duration;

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
     */
    async render(outputPath, onProgressCallback, config = {}, subtitles = null) {
        return new Promise((resolve, reject) => {
            if (!this.script) {
                return reject(new Error('No script data loaded'));
            }

            const SCENE_GAP_SECONDS = 1.5;
            const FADE_DURATION_SEC = config.fadeDuration !== undefined ? parseFloat(config.fadeDuration) : 0.8;

            const renderConfig = {
                resolutionHeight: config.resolutionHeight ? parseInt(config.resolutionHeight) : 1080,
                orientation: config.orientation || 'vertical',
                enableZoom: config.enableZoom !== undefined ? config.enableZoom : false,  // DEFAULT OFF — zoompan is CPU-heavy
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

            const isHorizontal = renderConfig.orientation === 'horizontal';
            const width = isHorizontal
                ? Math.round((renderConfig.resolutionHeight * 16) / 9)
                : Math.round((renderConfig.resolutionHeight * 9) / 16);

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

            totalDuration += totalGapDuration;

            // --- Cover DNA (Layer 0) ---
            let dnaPath = path.join(this.workDir, 'cover_dna.png');
            if (!fs.existsSync(dnaPath)) {
                dnaPath = path.join(this.workDir, 'cover_dna.jpg');
            }
            if (!fs.existsSync(dnaPath)) {
                if (this.script.scenes.length > 0 && this.script.scenes[0].imageFile) {
                    dnaPath = path.join(this.workDir, this.script.scenes[0].imageFile);
                }
            }

            if (fs.existsSync(dnaPath)) {
                command.input(dnaPath);
                command.inputOptions([`-loop 1`, `-t ${totalDuration}`]);
            } else {
                command.input('color=c=black:s=' + resStringFx + ':d=' + totalDuration).inputFormat('lavfi');
            }

            complexFilters.push(`[${currentInputIndex}:v]scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},setsar=1,format=rgba,fps=${fps}[baseVideo]`);
            let finalVideoMap = '[baseVideo]';
            currentInputIndex++;

            // --- Subtitles ---
            if (renderConfig.enableSubs) {
                const tempAssPath = path.join(this.workDir, 'temp_subs.ass');
                try {
                    this.generateAssFile(tempAssPath, renderConfig, subtitles, SCENE_GAP_SECONDS);
                    const escapedPath = tempAssPath.replace(/\\/g, '/').replace(/:/g, '\\:');
                    // Cloud: fonts are in a `fonts/` dir next to engine.js
                    const fontsDir = path.join(__dirname, 'fonts').replace(/\\/g, '/').replace(/:/g, '\\:');
                    complexFilters.push(`${finalVideoMap}subtitles='${escapedPath}':fontsdir='${fontsDir}'[videoWithSubs]`);
                    finalVideoMap = '[videoWithSubs]';
                } catch (err) {
                    console.error("Subtitle generation failed:", err);
                }
            }

            // --- B-Rolls / Scene Images ---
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
                        if (cue.enabled === false) return; // [B-Roll Toggle] use DNA Cover for disabled B-Rolls
                        if (!cue.imageFile) return;
                        const imgPath = path.join(this.workDir, cue.imageFile);
                        if (!fs.existsSync(imgPath)) return;

                        let bRollStart = coverDuration;
                        if (sceneSubs.length > 0 && cue.triggerText) {
                            const cleanTrigger = cue.triggerText.replace(/[\s.,!?;:"'\[\]()]+/g, '').substring(0, 8);
                            if (cleanTrigger.length > 0) {
                                const match = sceneSubs.find(s => s.text && s.text.replace(/[\s.,!?;:"'\[\]()]+/g, '').includes(cleanTrigger));
                                if (match) {
                                    bRollStart = Math.max(match.start, coverDuration);
                                }
                            }
                        } else if (cueIdx > 0) {
                            bRollStart = coverDuration + (cueIdx * bRollDuration);
                        }
                        overlays.push({ imgPath, bRollStart, id: `bRoll_${index}_${cueIdx}` });
                    });
                } else if (scene.imageFile) {
                    const imgPath = path.join(this.workDir, scene.imageFile);
                    if (fs.existsSync(imgPath)) {
                        overlays.push({ imgPath, bRollStart: Math.min(coverDuration, actualDuration), id: `bRoll_${index}` });
                    }
                }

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
                if (index < this.script.scenes.length - 1) {
                    videoTime += SCENE_GAP_SECONDS;
                }
            });

            // --- Video Overlay (Smoke/Dust/etc.) ---
            const overlayPath = renderConfig.customOverlayPath;
            if (overlayPath && fs.existsSync(overlayPath)) {
                command.input(overlayPath).inputOptions(['-stream_loop', '-1']);
                const overlayIndex = currentInputIndex;
                currentInputIndex++;
                const opacity = renderConfig.overlayOpacity !== undefined ? renderConfig.overlayOpacity : 0.5;
                complexFilters.push(`[${overlayIndex}:v]scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},colorkey=black:0.1:0.2,format=rgba[scaledOverlay]`);
                complexFilters.push(`[scaledOverlay]colorchannelmixer=aa=${opacity}[fadedOverlay]`);
                complexFilters.push(`${finalVideoMap}[fadedOverlay]overlay=shortest=1[finalVideo]`);
                finalVideoMap = '[finalVideo]';
            }

            // --- Audio: Voiceover ---
            let hasAudio = false;
            let audioInputsCount = 0;
            let audioStartIdx = currentInputIndex;

            this.script.scenes.forEach((scene) => {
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
                if (audioInputsCount > 1) {
                    if (SCENE_GAP_SECONDS > 0) {
                        const paddedStreams = [];
                        for (let i = 0; i < audioInputsCount; i++) {
                            const sceneDur = this.script.scenes[i]?.duration || 5;
                            // [Audio Fade] Fade in 0.4s at start, fade out 0.4s before end of each scene
                            const AUDIO_FADE = 0.4;
                            const fadeOutStart = Math.max(0, sceneDur - AUDIO_FADE);
                            if (i < audioInputsCount - 1) {
                                const padDuration = sceneDur + SCENE_GAP_SECONDS;
                                complexFilters.push(`[${audioStartIdx + i}:a]afade=t=in:d=${AUDIO_FADE},afade=t=out:st=${fadeOutStart}:d=${AUDIO_FADE},apad,atrim=0:${padDuration}[aPad_${i}]`);
                                paddedStreams.push(`[aPad_${i}]`);
                            } else {
                                complexFilters.push(`[${audioStartIdx + i}:a]afade=t=in:d=${AUDIO_FADE},afade=t=out:st=${fadeOutStart}:d=${AUDIO_FADE}[aFaded_${i}]`);
                                paddedStreams.push(`[aFaded_${i}]`);
                            }
                        }
                        complexFilters.push(`${paddedStreams.join('')}concat=n=${audioInputsCount}:v=0:a=1[baseAudioRaw]`);
                    } else {
                        const audioStreams = [];
                        for (let i = 0; i < audioInputsCount; i++) {
                            const sceneDur = this.script.scenes[i]?.duration || 5;
                            const AUDIO_FADE = 0.4;
                            const fadeOutStart = Math.max(0, sceneDur - AUDIO_FADE);
                            complexFilters.push(`[${audioStartIdx + i}:a]afade=t=in:d=${AUDIO_FADE},afade=t=out:st=${fadeOutStart}:d=${AUDIO_FADE}[aFaded_${i}]`);
                            audioStreams.push(`[aFaded_${i}]`);
                        }
                        complexFilters.push(`${audioStreams.join('')}concat=n=${audioInputsCount}:v=0:a=1[baseAudioRaw]`);
                    }
                } else {
                    const sceneDur = this.script.scenes[0]?.duration || 5;
                    const AUDIO_FADE = 0.4;
                    const fadeOutStart = Math.max(0, sceneDur - AUDIO_FADE);
                    complexFilters.push(`[${audioStartIdx}:a]afade=t=in:d=${AUDIO_FADE},afade=t=out:st=${fadeOutStart}:d=${AUDIO_FADE}[baseAudioRaw]`);
                }

                if (renderConfig.bgmIntroDelay > 0) {
                    const delayMs = renderConfig.bgmIntroDelay * 1000;
                    complexFilters.push(`[baseAudioRaw]adelay=${delayMs}|${delayMs}[baseAudio]`);
                } else {
                    complexFilters.push(`[baseAudioRaw]anull[baseAudio]`);
                }
            }


            // --- Audio: Background Music + Ducking ---
            let bgmPath = renderConfig.customBgmPath || null;
            if (!bgmPath && this.script.projectInfo && this.script.projectInfo.bgMusic) {
                bgmPath = path.join(this.workDir, this.script.projectInfo.bgMusic);
            }

            let finalAudioMap = '';

            if (renderConfig.enableBgm && bgmPath && fs.existsSync(bgmPath)) {
                command.input(bgmPath).inputOptions(['-stream_loop', '-1']);
                const bgmIndex = currentInputIndex;
                currentInputIndex++;

                const duckVol = renderConfig.bgmDuckingVolume !== undefined ? renderConfig.bgmDuckingVolume : 0.15;

                if (hasAudio) {
                    const voiceStart = renderConfig.bgmIntroDelay || 0;
                    const voiceEnd = voiceStart + originalVideoDuration;

                    complexFilters.push(`[baseAudio]apad,atrim=0:${totalDuration}[paddedVoice]`);

                    const fd = 1.5;
                    const duckExpr =
                        `if(lt(t,${voiceStart - fd}),1,` +
                        `if(lt(t,${voiceStart}),1-(${1 - duckVol})*(t-(${voiceStart - fd}))/${fd},` +
                        `if(lt(t,${voiceEnd}),${duckVol},` +
                        `if(lt(t,${voiceEnd + fd}),${duckVol}+(${1 - duckVol})*(t-${voiceEnd})/${fd},1))))`;

                    complexFilters.push(`[${bgmIndex}:a]atrim=0:${totalDuration},volume=eval=frame:volume='${duckExpr}',afade=t=in:st=0:d=2,afade=t=out:st=${Math.max(0, totalDuration - 2)}:d=2[duckedBgm]`);
                    complexFilters.push(`[paddedVoice][duckedBgm]amix=inputs=2:duration=first:dropout_transition=2[finalAudio]`);
                    finalAudioMap = '[finalAudio]';
                } else {
                    complexFilters.push(`[${bgmIndex}:a]atrim=0:${totalDuration}[bgmTrimmed]`);
                    finalAudioMap = '[bgmTrimmed]';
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

            const useGpu = config.useGpu !== undefined ? config.useGpu : true; // Default to true if user wants to upgrade

            if (useGpu) {
                command
                    .videoCodec('h264_nvenc')
                    .outputOptions([
                        '-pix_fmt yuv420p',
                        '-preset p4', // Balanced preset for L4/T4
                        '-rc vbr',
                        '-cq 24'
                    ]);
            } else {
                command
                    .videoCodec('libx264')
                    .outputOptions([
                        '-pix_fmt yuv420p',
                        '-preset medium',
                        '-crf 23'
                    ]);
            }

            command
                .fps(30)
                .on('start', (cmd) => console.log('Spawned FFmpeg:', cmd))
                .on('progress', (progress) => {
                    if (onProgressCallback && progress.timemark) {
                        try {
                            const timeParts = progress.timemark.split(':');
                            if (timeParts.length === 3) {
                                const currentSecs = (parseFloat(timeParts[0]) * 3600) + (parseFloat(timeParts[1]) * 60) + parseFloat(timeParts[2]);
                                const pct = Math.min(Math.max((currentSecs / totalDuration) * 100, 0), 100);
                                onProgressCallback(pct);
                            }
                        } catch (e) { /* suppress */ }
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

            this.currentProcess = command;
        });
    }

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
