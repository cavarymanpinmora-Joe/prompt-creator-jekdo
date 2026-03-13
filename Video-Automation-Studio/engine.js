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
    generateAssFile(outputPath, renderConfig) {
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
    async render(outputPath, onProgressCallback, config = {}) {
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

            // 1. Process Scenes (Images)
            this.script.scenes.forEach((scene, index) => {
                const imgPath = path.join(this.workDir, scene.imageFile);
                if (!fs.existsSync(imgPath)) {
                    console.error(`Missing image: ${imgPath}`);
                }

                let duration = scene.duration || 5;
                originalVideoDuration += duration;

                // --- Padding Logic ---
                if (index === 0 && renderConfig.bgmIntroDelay) {
                    duration += renderConfig.bgmIntroDelay;
                }
                if (index === this.script.scenes.length - 1 && renderConfig.bgmOutroDelay) {
                    duration += renderConfig.bgmOutroDelay;
                }

                totalDuration += duration;

                // Input config for image
                command.input(imgPath);

                const fps = 30; // standard fps

                let filterStr = `[${currentInputIndex}:v]`;

                if (renderConfig.enableZoom) {
                    // Zoompan takes a SINGLE image and creates d frames from it.
                    // Do NOT use -loop 1 -t here, as that creates a video stream
                    // and zoompan would process every frame, inflating the output.
                    const zoomFactor = "min(zoom+0.0015,1.5)"; // Slowly zoom in
                    const totalFrames = duration * fps;
                    filterStr += `scale=8000:-1,zoompan=z='${zoomFactor}':d=${totalFrames}:s=${resStringFx}:fps=${fps}`;
                } else {
                    // Without zoompan, we need -loop to hold the image for the duration
                    command.inputOptions([`-loop 1`, `-t ${duration}`]);
                    filterStr += `scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},setsar=1,fps=${fps}`;
                }

                if (renderConfig.enableFade) {
                    const fadeDurationSec = 0.5;
                    const fadeOutStart = duration - fadeDurationSec;
                    filterStr += `,fade=t=in:st=0:d=${fadeDurationSec},fade=t=out:st=${fadeOutStart}:d=${fadeDurationSec}`;
                }

                filterStr += `[v${index}]`;
                complexFilters.push(filterStr);

                currentInputIndex++;
            });

            // Concat video streams
            const videoStreamsNameList = this.script.scenes.map((_, i) => `[v${i}]`).join('');
            complexFilters.push(`${videoStreamsNameList}concat=n=${this.script.scenes.length}:v=1:a=0[baseVideo]`);

            let finalVideoMap = '[baseVideo]';

            // 1.5 Add Custom Video Overlay (e.g. Smoke/Dust)
            const overlayPath = renderConfig.customOverlayPath;
            if (overlayPath && fs.existsSync(overlayPath)) {
                console.log("Overlay video exists, adding to ffmpeg inputs...");
                command.input(overlayPath).inputOptions(['-stream_loop', '-1']);
                const overlayIndex = currentInputIndex;
                currentInputIndex++;

                // default to 50% opacity
                const opacity = renderConfig.overlayOpacity !== undefined ? renderConfig.overlayOpacity : 0.5;

                // 1. Scale overlay to match output resolution
                // 2. Use 'colorkey' to key out the black background (0x000000) with a tolerance of 0.1 and blend of 0.2
                // 3. Format to rgba to preserve the new alpha channel
                complexFilters.push(`[${overlayIndex}:v]scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},colorkey=black:0.1:0.2,format=rgba[scaledOverlay]`);

                // Composite the new alpha-overlay on top of the base video using the 'overlay' filter
                // We also adjust the overlay opacity using the colorchannelmixer
                complexFilters.push(`[scaledOverlay]colorchannelmixer=aa=${opacity}[fadedOverlay]`);
                complexFilters.push(`[baseVideo][fadedOverlay]overlay=shortest=1[finalVideo]`);

                finalVideoMap = '[finalVideo]';
            }

            // 1.6 Add Subtitles if requested
            if (renderConfig.enableSubs) {
                const tempAssPath = path.join(this.workDir, 'temp_subs.ass');
                try {
                    this.generateAssFile(tempAssPath, renderConfig);

                    // Add subtitles filter to the current final video stream
                    // Note: On Windows, FFmpeg subtitles filter needs escaped paths with backslashes
                    // e.g. subtitles='C\\:\\path\\to\\subs.ass'
                    const escapedPath = tempAssPath.replace(/\\/g, '/').replace(/:/g, '\\:');
                    complexFilters.push(`${finalVideoMap}subtitles='${escapedPath}'[videoWithSubs]`);
                    finalVideoMap = '[videoWithSubs]';
                } catch (err) {
                    console.error("Subtitle generation failed:", err);
                }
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
