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

    /**
     * Generate an .ass subtitle file from the script scenes.
     * Supports dual-layer: Title (on-screen text) + Default (narration subtitle)
     */
    generateAssFile(outputPath, renderConfig, subtitles = null) {
        // Get video resolution for positioning calculations
        const isHorizontal = renderConfig.orientation === 'horizontal';
        const resHeight = renderConfig.resolutionHeight || 1080;
        const resWidth = isHorizontal
            ? Math.round((resHeight * 16) / 9)
            : Math.round((resHeight * 9) / 16);

        // Scale font sizes relative to 1080p baseline
        // At 480p: scale = 0.44, at 720p: scale = 0.67, at 1080p: scale = 1.0
        const resScale = resHeight / 1080;
        const defaultFontSize = Math.round(36 * resScale);
        const titleFontSize = Math.round(48 * resScale);

        let assContent = `[Script Info]
Title: Video Automation Studio Subtitles
ScriptType: v4.00+
PlayResX: ${resWidth}
PlayResY: ${resHeight}
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Inter,${defaultFontSize},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,2,2,2,20,20,40,1
Style: Title,Kanit,${titleFontSize},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,3,7,20,20,30,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

        let currentTime = 0;
        this.script.scenes.forEach((scene, index) => {
            let duration = scene.duration || 5;

            // Apply padding logic to match render timeline
            if (index === 0 && renderConfig.bgmIntroDelay) {
                currentTime += renderConfig.bgmIntroDelay;
            }

            const startStr = this.formatAssTime(currentTime);
            const endStr = this.formatAssTime(currentTime + duration);

            // Layer 1: On-Screen Title (if present and has text)
            if (scene.onScreenText && scene.onScreenText.text) {
                const ost = scene.onScreenText;
                const posX = Math.round((ost.x / 100) * resWidth);
                const posY = Math.round((ost.y / 100) * resHeight);
                const fontSize = Math.round((ost.fontSize || 48) * resScale);
                const fontFamily = ost.fontFamily || 'Kanit';
                const cleanTitle = ost.text.replace(/\r?\n/g, '\\N');
                const baseStyle = `{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}}`;

                if (ost.glowEffect) {
                    // Breathing Glow using dual-layer fad approach:
                    // Layer A: Base text always visible (thin border)
                    // Layer B: Glow text fades in/out with \fad (thick border)
                    const cycleDuration = 3; // seconds per glow cycle
                    const fadeMs = Math.round((cycleDuration / 2) * 1000); // fade duration in ms

                    // Base layer - always visible, thin border
                    assContent += `Dialogue: 1,${startStr},${endStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\bord2\\shad1}${cleanTitle}\n`;

                    // Glow layers - staggered fade-in/fade-out cycles
                    let t = currentTime;
                    while (t < currentTime + duration) {
                        const segEnd = Math.min(t + cycleDuration, currentTime + duration);
                        const segStartStr = this.formatAssTime(t);
                        const segEndStr = this.formatAssTime(segEnd);
                        // Thick glowing border that fades in then fades out
                        assContent += `Dialogue: 2,${segStartStr},${segEndStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\bord6\\shad3\\3c&HFFFFFF&\\fad(${fadeMs},${fadeMs})}${cleanTitle}\n`;
                        t += cycleDuration;
                    }
                } else {
                    // Static title (no animation)
                    assContent += `Dialogue: 1,${startStr},${endStr},Title,,0,0,0,,${baseStyle}${cleanTitle}\n`;
                }
            }

            // Layer 0: Narration Subtitle (bottom-center, default style)
            if (scene.text) {
                // If we have precise Whisper+Gemini subtitles for this scene
                if (subtitles && subtitles[index] && Array.isArray(subtitles[index])) {
                    subtitles[index].forEach(phrase => {
                        // Offset by the scene's current time start
                        const pStart = this.formatAssTime(currentTime + phrase.start);
                        const pEnd = this.formatAssTime(currentTime + phrase.end);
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
                enableSubs: config.enableSubs !== undefined ? config.enableSubs : true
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
            const bRollDuration = renderConfig.bRollDuration !== undefined ? parseInt(renderConfig.bRollDuration) : 30;

            // 1. Calculate durations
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
                    this.generateAssFile(tempAssPath, renderConfig, subtitles);
                    const escapedPath = tempAssPath.replace(/\\/g, '/').replace(/:/g, '\\:');
                    complexFilters.push(`${finalVideoMap}subtitles='${escapedPath}'[videoWithSubs]`);
                    finalVideoMap = '[videoWithSubs]';
                } catch (err) {
                    console.error("Subtitle generation failed:", err);
                }
            }

            // 3. Process Scenes (B-Roll Overlays)
            let videoTime = 0;
            this.script.scenes.forEach((scene, index) => {
                let actualDuration = scene.duration || 5;
                if (index === 0 && renderConfig.bgmIntroDelay) {
                    actualDuration += renderConfig.bgmIntroDelay;
                }
                if (index === this.script.scenes.length - 1 && renderConfig.bgmOutroDelay) {
                    actualDuration += renderConfig.bgmOutroDelay;
                }

                const imgPath = path.join(this.workDir, scene.imageFile);
                if (fs.existsSync(imgPath)) {
                    // Check if the image is the DNA cover - skip overlaying if it's the exact same file
                    // But usually scene.imageFile will be the B-roll generated by AI.
                    command.input(imgPath);

                    const displayDuration = Math.min(actualDuration, bRollDuration);
                    const fadeDurationSec = 0.5;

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
                        const fadeOutStart = displayDuration - fadeDurationSec;
                        bRollFilter += `,fade=t=in:st=0:d=${fadeDurationSec}:alpha=1,fade=t=out:st=${fadeOutStart}:d=${fadeDurationSec}:alpha=1`;
                    } else {
                        bRollFilter += `,colorchannelmixer=aa=1`;
                    }

                    bRollFilter += `[bRoll_${index}]`;
                    complexFilters.push(bRollFilter);

                    // Offset the PTS of the B-roll and overlay it
                    // overlay=eval=init is much faster, but requires streams to properly start at 0
                    complexFilters.push(`[bRoll_${index}]setpts=PTS+${videoTime}/TB[bRollPts_${index}]`);
                    complexFilters.push(`${finalVideoMap}[bRollPts_${index}]overlay=shortest=0:eval=init:enable='between(t,${videoTime},${videoTime + displayDuration})'[vid_${index}]`);

                    finalVideoMap = `[vid_${index}]`;
                    currentInputIndex++;
                }

                videoTime += actualDuration;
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
                // If there are multiple audios, concat them sequentially
                if (audioInputsCount > 1) {
                    const audioStreams = [];
                    for (let i = 0; i < audioInputsCount; i++) {
                        audioStreams.push(`[${audioStartIdx + i}:a]`);
                    }
                    complexFilters.push(`${audioStreams.join('')}concat=n=${audioInputsCount}:v=0:a=1[baseAudioRaw]`);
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
