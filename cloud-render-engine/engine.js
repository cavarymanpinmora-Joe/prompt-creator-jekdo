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

    /**
     * Normalize Thai combining marks for better libass rendering.
     * 1. Removes duplicate adjacent identical above-base marks.
     * 2. Ensures sara (vowel) marks appear before tone marks (canonical order).
     */
    _normalizeThai(text) {
        if (!text) return text;
        const sara = '\u0E31\u0E34\u0E35\u0E36\u0E37\u0E47';
        const tone = '\u0E48\u0E49\u0E4A\u0E4B';
        const above = sara + tone + '\u0E4C\u0E4D\u0E4E';
        const dupRe = new RegExp(`([${above}])\\1+`, 'g');
        const swapRe = new RegExp(`([${tone}])([${sara}])`, 'g');
        return text.replace(dupRe, '$1').replace(swapRe, '$2$1');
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
        const baseTag = `{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1${colorTag}\\bord2.5\\shad2\\4c&H000000&\\fad(${fadeDur},${fadeDur})}`;
        if (effect === 'none') {
            return [`Dialogue: 1,${startStr},${endStr},Title,,0,0,0,,${baseTag}${cleanTitle}\n`];
        }
        if (effect === 'glow') {
            const lines = [`Dialogue: 1,${startStr},${endStr},Title,,0,0,0,,${baseTag}${cleanTitle}\n`];

            // Simulate Breathing Glow (2s cycle like CSS: 1s fade in, 1s fade out)
            const cycleDuration = 2.0;

            let t = currentTime;
            while (t < currentTime + duration) {
                const segStart = t;
                // Cap segment end exactly at the duration boundary
                const segEnd = Math.min(t + cycleDuration, currentTime + duration);
                if (segEnd <= segStart) break;

                const segStartStr = this.formatAssTime(segStart);
                const segEndStr = this.formatAssTime(segEnd);

                // Time difference in ms for this segment
                const segMs = Math.round((segEnd - segStart) * 1000);

                // Standard breathing is 2000ms. Half is 1000 fade-in, 1000 fade-out
                // If segment is cut short, cap fades to half the actual segment length
                const halfCycleMs = 1000;
                const fadeInMs = Math.min(halfCycleMs, Math.round(segMs / 2));
                const fadeOutMs = Math.min(halfCycleMs, segMs - fadeInMs);

                // Add the pulsing glow layers for this chunk of time
                // \\fad MUST be inside the {...} override block
                lines.push(`Dialogue: 2,${segStartStr},${segEndStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1\\1a&HFF&\\3c&H80DBFF&\\3a&HA0&\\bord6\\blur6\\shad0\\fad(${fadeInMs},${fadeOutMs})}${cleanTitle}\n`);
                lines.push(`Dialogue: 3,${segStartStr},${segEndStr},Title,,0,0,0,,{\\pos(${posX},${posY})\\fn${fontFamily}\\fs${fontSize}\\b1\\1a&HFF&\\3c&H9BE8FF&\\3a&HB0&\\bord4\\blur3\\shad0\\fad(${fadeInMs},${fadeOutMs})}${cleanTitle}\n`);

                t += cycleDuration;
            }

            return lines;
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
     * Compute shared layout values for .ass files
     */
    _assLayout(renderConfig) {
        const isHorizontal = renderConfig.orientation === 'horizontal';
        const resHeight = renderConfig.resolutionHeight || 1080;
        const resWidth = isHorizontal
            ? Math.round((resHeight * 16) / 9)
            : Math.round((resHeight * 9) / 16);
        const canvasH = this.script.projectInfo?.canvasHeight || 640;
        const canvasW = this.script.projectInfo?.canvasWidth || 360;
        // CSS and ASS font renderers produce different visual sizes for the same px value.
        // This calibration factor corrects for the difference (especially for Thai text).
        const CSS_ASS_CORRECTION = 1.6;
        const rawScale = isHorizontal ? (resWidth / canvasW) : (resHeight / canvasH);
        const fontScale = rawScale * CSS_ASS_CORRECTION;
        console.log(`[_assLayout] orientation=${renderConfig.orientation} video=${resWidth}x${resHeight}`);
        console.log(`[_assLayout] canvasW=${canvasW} canvasH=${canvasH} rawScale=${rawScale.toFixed(4)} x correction=${CSS_ASS_CORRECTION} → fontScale=${fontScale.toFixed(4)}`);
        return { isHorizontal, resHeight, resWidth, canvasH, canvasW, fontScale };
    }

    /**
     * Generate an .ass file containing ONLY On-Screen Text (Title style).
     * This layer is burned BEFORE B-Roll so it only shows on the DNA Cover.
     */
    generateOstAssFile(outputPath, renderConfig, sceneGapSeconds = 0) {
        const { isHorizontal, resHeight, resWidth, canvasH, canvasW, fontScale } = this._assLayout(renderConfig);
        const titleFontSize = Math.round(48 * fontScale);

        let assContent = `[Script Info]
Title: VAS On-Screen Text
ScriptType: v4.00+
PlayResX: ${resWidth}
PlayResY: ${resHeight}
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Kanit,${titleFontSize},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,3,3,8,20,20,30,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

        let currentTime = 0;
        const voiceSpeed = renderConfig.voiceSpeed || 1.0;
        const totalScenes = this.script.scenes.length;
        this.script.scenes.forEach((scene, index) => {
            let duration = (scene.duration || 5) / voiceSpeed;  // scale to actual playback time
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

            // Collect all active OST items to compute bounding box for full-width strip
            const ostItems = [];
            ostLayers.forEach(ost => {
                if (ost && ost.text) {
                    const posX = Math.round((ost.x / 100) * resWidth);
                    const posY = Math.round((ost.y / 100) * resHeight);
                    const fontSize = Math.round((ost.fontSize || 48) * fontScale);
                    const fontFamily = ost.fontFamily || ost.font || 'Kanit';
                    const color = ost.color;
                    const cleanTitle = this._normalizeThai(ost.text).replace(/\r?\n/g, '\\N');
                    ostItems.push({ ost, posX, posY, fontSize, fontFamily, color, cleanTitle });
                }
            });

            // Draw full-width semi-transparent dark strip behind all OST lines
            const enableDarkStrip = renderConfig.enableDarkStrip !== undefined ? renderConfig.enableDarkStrip : (renderConfig.profile === 'shorts');
            console.log(`[DarkStrip DEBUG] enableDarkStrip=${enableDarkStrip} renderConfig.enableDarkStrip=${renderConfig.enableDarkStrip} profile=${renderConfig.profile} ostItems=${ostItems.length}`);
            if (ostItems.length > 0 && enableDarkStrip) {
                const fadeDur = Math.min(400, Math.round(duration * 1000 * 0.15));
                // ASS Alignment=8 (top-center): posY = TOP edge of text
                let minY = Infinity, maxY = -Infinity;
                ostItems.forEach(item => {
                    const numLines = (item.cleanTitle.match(/\\N/g) || []).length + 1;
                    const textTop = item.posY;                         // posY IS the top of text
                    const textBottom = item.posY + item.fontSize * numLines;  // bottom of text
                    minY = Math.min(minY, textTop);
                    maxY = Math.max(maxY, textBottom);
                });
                // Equal padding above & below → text centered in strip
                const padding = Math.round(ostItems[0].fontSize * 0.35);
                const stripTop = Math.max(0, Math.round(minY - padding));
                const stripHeight = Math.round(maxY - minY + padding * 2);
                // ASS drawing: full-width semi-transparent black rectangle (left edge → right edge)
                assContent += `Dialogue: 0,${startStr},${endStr},Title,,0,0,0,,{\\an7\\pos(0,${stripTop})\\p1\\1c&H000000&\\1a&H80&\\3a&HFF&\\4a&HFF&\\bord0\\shad0\\fad(${fadeDur},${fadeDur})}m 0 0 l ${resWidth} 0 ${resWidth} ${stripHeight} 0 ${stripHeight}\n`;
            }

            // Add text dialogue lines on top of the strip
            ostItems.forEach((item, itemIdx) => {
                if (index === 0 && itemIdx === 0) console.log(`[OST FontScale] canvas=${canvasW}x${canvasH} video=${resWidth}x${resHeight} scale=${fontScale.toFixed(2)} origSize=${item.ost.fontSize} -> ${item.fontSize}px`);
                const fadeDur = Math.min(400, Math.round(duration * 1000 * 0.15));
                const ostLines = this.buildOstDialogueLines({
                    effect: this.getOstEffect(item.ost), startStr, endStr,
                    currentTime: ostStart,
                    duration,
                    posX: item.posX, posY: item.posY, fontFamily: item.fontFamily,
                    fontSize: item.fontSize, color: item.color, cleanTitle: item.cleanTitle, fadeDur
                });
                assContent += ostLines.join('');
            });

            currentTime += duration;
            if (index < this.script.scenes.length - 1) {
                currentTime += sceneGapSeconds;
            }
        });

        fs.writeFileSync(outputPath, assContent, 'utf8');
        return outputPath;
    }

    /**
     * Generate an .ass file containing ONLY narration Subtitles (Default style).
     * This layer is burned AFTER B-Roll & Overlay so subtitles are always visible.
     */
    generateSubtitleAssFile(outputPath, renderConfig, subtitles = null, sceneGapSeconds = 0) {
        const { resHeight, resWidth, canvasH, canvasW, fontScale } = this._assLayout(renderConfig);
        const defaultFontSize = Math.round((renderConfig.subtitleFontSize || 36) * fontScale);
        const subtitleFont = renderConfig.subtitleFontFamily || 'Sarabun';
        const subtitleYPercent = renderConfig.subtitleY || 85;
        // Use Alignment=8 (top-center) so MarginV = distance from TOP — matches CSS top:Y%
        const marginV = Math.max(10, Math.round((subtitleYPercent / 100) * resHeight));
        console.log(`[SubtitleScale] video=${resWidth}x${resHeight} fontScale=${fontScale.toFixed(2)} subtitleSize=${defaultFontSize}px Y=${subtitleYPercent}% marginV=${marginV}px`);

        let assContent = `[Script Info]
Title: VAS Subtitles
ScriptType: v4.00+
PlayResX: ${resWidth}
PlayResY: ${resHeight}
ScaledBorderAndShadow: yes
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${subtitleFont},${defaultFontSize},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,2.5,2,8,80,80,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

        let currentTime = 0;
        const voiceSpeed = renderConfig.voiceSpeed || 1.0;
        // Use per-scene leadingSilence (measured by ffmpeg silencedetect in worker.js)
        const DEFAULT_PRE_ROLL = 0.35; // fallback if leadingSilence not available
        this.script.scenes.forEach((scene, index) => {
            const preRoll = scene.leadingSilence || DEFAULT_PRE_ROLL;
            let duration = (scene.duration || 5) / voiceSpeed;  // scale to actual playback time
            if (index === 0 && renderConfig.bgmIntroDelay) {
                currentTime += renderConfig.bgmIntroDelay;
            }
            const startStr = this.formatAssTime(currentTime);
            const endStr = this.formatAssTime(currentTime + duration);

            if (scene.text) {
                if (subtitles && subtitles[index] && Array.isArray(subtitles[index]) && subtitles[index].length > 0) {
                    // Path 1: Whisper timestamps available — render phrase by phrase (most accurate)
                    const phrases = subtitles[index];
                    phrases.forEach((phrase, pIdx) => {
                        // Subtitle timestamps from alignScriptWithWords are segment-anchored.
                        // Scale by voiceSpeed to match actual playback tempo.
                        const rawStart = (phrase.start / voiceSpeed);
                        let   rawEnd   = (phrase.end   / voiceSpeed);
                        // Safety net: if last phrase ends >1.5s before scene boundary, extend to fill gap
                        if (pIdx === phrases.length - 1 && (duration - rawEnd) > 1.5) {
                            rawEnd = duration;
                        }
                        // Clamp to scene boundary so subtitles never bleed into the next scene
                        const pStart = this.formatAssTime(currentTime + Math.max(0, Math.min(rawStart, duration)));
                        const pEnd   = this.formatAssTime(currentTime + Math.max(0.05, Math.min(rawEnd, duration)));
                        // Strip ALL dots/periods (single or multiple) from subtitle display
                        const cleanText = this._normalizeThai(phrase.text).replace(/\.+/g, '').trim().replace(/\r?\n/g, '\\N');
                        assContent += `Dialogue: 0,${pStart},${pEnd},Default,,0,0,0,,${cleanText}\n`;
                    });
                } else if (scene.subtitleLines && Array.isArray(scene.subtitleLines) && scene.subtitleLines.length > 0) {
                    // Path 2: [Short Mode V2] SUB lines available — distribute evenly across scene duration
                    // Each line gets equal share of the scene duration for clean 9:16 display
                    const lines = scene.subtitleLines;
                    const sceneDuration = (scene.duration || 5) / voiceSpeed;
                    const perLineDuration = sceneDuration / lines.length;
                    lines.forEach((lineText, lineIdx) => {
                        const lineStart = currentTime + lineIdx * perLineDuration;
                        const lineEnd   = currentTime + (lineIdx + 1) * perLineDuration;
                        const pStart = this.formatAssTime(Math.max(currentTime, lineStart));
                        const pEnd   = this.formatAssTime(Math.min(currentTime + sceneDuration, lineEnd));
                        const cleanText = this._normalizeThai(lineText).replace(/\.+/g, '').trim().replace(/\r?\n/g, '\\N');
                        if (cleanText) assContent += `Dialogue: 0,${pStart},${pEnd},Default,,0,0,0,,${cleanText}\n`;
                    });
                    console.log(`[SubtitleV2] Scene ${index}: distributed ${lines.length} SUB lines over ${sceneDuration.toFixed(2)}s`);
                } else if (subtitles && Array.isArray(subtitles[index])) {
                    // Path 3: Subtitles array exists but is empty — user cleared subtitles, skip rendering
                } else {
                    // Path 4: No subtitles data at all — fallback, show full scene.text for entire scene duration
                    const cleanText = this._normalizeThai(scene.text).replace(/\.+/g, '').trim().replace(/\r?\n/g, '\\N');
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

            const SCENE_GAP_SECONDS = config.profile === 'shorts' ? 0 : 1.5;
            const FADE_DURATION_SEC = config.fadeDuration !== undefined ? parseFloat(config.fadeDuration) : (config.profile === 'shorts' ? 0.4 : 0.8);

            const renderConfig = {
                resolutionHeight: config.resolutionHeight ? parseInt(config.resolutionHeight) : 1080,
                orientation: config.orientation || 'vertical',
                enableZoom: config.enableZoom !== undefined ? config.enableZoom : false,  // DEFAULT OFF — zoompan is CPU-heavy
                enableFade: config.enableFade !== undefined ? config.enableFade : true,
                enableBgm: config.enableBgm !== undefined ? config.enableBgm : true,
                customBgmPath: config.customBgmPath || null,
                customOverlayPath: config.customOverlayPath || null,
                customOverlayHasAlpha: !!config.customOverlayHasAlpha,
                overlayOpacity: config.overlayOpacity !== undefined ? parseFloat(config.overlayOpacity) : 0.5,
                bgmIntroDelay: config.bgmIntroDelay || 0,
                bgmOutroDelay: config.bgmOutroDelay || 0,
                bgmDuckingVolume: config.bgmDuckingVolume !== undefined ? config.bgmDuckingVolume : 0.15,
                enableSubs: config.enableSubs !== undefined ? config.enableSubs : true,
                subtitleFontSize: config.subtitleFontSize || 36,
                subtitleFontFamily: config.subtitleFontFamily || 'Inter',
                subtitleY: config.subtitleY !== undefined ? config.subtitleY : 85,
                voiceSpeed: config.voiceSpeed !== undefined ? parseFloat(config.voiceSpeed) : 1.0,
                voiceVolume: config.voiceVolume !== undefined ? parseFloat(config.voiceVolume) : 1.8,
                profile: config.profile || null,
                enableDarkStrip: config.enableDarkStrip,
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
            const isShortProfile = config.profile === 'shorts';

            // --- Cover DNA (Layer 0) ---
            let dnaPath = null;
            if (this.script.projectInfo && this.script.projectInfo.dnaCover) {
                const configuredDnaPath = path.join(this.workDir, this.script.projectInfo.dnaCover);
                if (fs.existsSync(configuredDnaPath)) {
                    dnaPath = configuredDnaPath;
                }
            }
            if (!dnaPath) {
                dnaPath = path.join(this.workDir, 'cover_dna.png');
                if (!fs.existsSync(dnaPath)) dnaPath = path.join(this.workDir, 'cover_dna.jpg');
            }
            
            // Fallback 1: scene-level imageFile
            if (!fs.existsSync(dnaPath) && this.script.scenes.length > 0 && this.script.scenes[0].imageFile) {
                dnaPath = path.join(this.workDir, this.script.scenes[0].imageFile);
            }
            // Fallback 2 (Short Mode): first visualCue imageFile of scene 0
            if (!fs.existsSync(dnaPath) && this.script.scenes.length > 0) {
                const firstCue = this.script.scenes[0].visualCues?.[0];
                if (firstCue?.imageFile) {
                    dnaPath = path.join(this.workDir, firstCue.imageFile);
                }
            }
            const hasDnaCover = fs.existsSync(dnaPath);
            console.log(`[Engine] DNA cover: ${hasDnaCover ? dnaPath : 'NOT FOUND — using black'}`);

            // Short Mode with no real DNA cover → start B-roll immediately (coverDuration = 0)
            // DNA Cover Loop always uses user-defined coverDuration
            const rawCoverDuration = config.coverDuration !== undefined ? parseFloat(config.coverDuration) : 4;
            const coverDuration = (isShortProfile && !hasDnaCover) ? 0 : rawCoverDuration;
            console.log(`[Config] bRollDuration=${bRollDuration}s coverDuration=${coverDuration}s (raw=${rawCoverDuration}) isShort=${isShortProfile} hasDNA=${hasDnaCover}`);

            const numGaps = Math.max(0, this.script.scenes.length - 1);
            const totalGapDuration = SCENE_GAP_SECONDS * numGaps;

            this.script.scenes.forEach((scene, index) => {
                const voiceSpeed = renderConfig.voiceSpeed || 1.0;
                let duration = (scene.duration || 5) / voiceSpeed;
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

            if (hasDnaCover) {
                command.input(dnaPath);
                command.inputOptions([`-loop 1`, `-t ${totalDuration}`]);
            } else {
                command.input('color=c=black:s=' + resStringFx + ':d=' + totalDuration).inputFormat('lavfi');
            }

            complexFilters.push(`[${currentInputIndex}:v]scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},setsar=1,format=rgba,fps=${fps}[baseVideo]`);
            let finalVideoMap = '[baseVideo]';
            currentInputIndex++;

            // Read visualFlowMode once (outside any loop)
            const visualFlowMode = this.script.projectInfo?.visualFlowMode || 'dna_cover_loop';
            console.log(`[Engine] visualFlowMode=${visualFlowMode}`);

            // ═══════════════════════════════════════════════════════════
            // STORY FLOW — Global B-Roll Timeline (cross-scene, no DNA return)
            // ═══════════════════════════════════════════════════════════
            if (visualFlowMode === 'story_flow') {

                // Phase 1: Collect ALL B-rolls across ALL scenes with absolute timestamps
                const sfAllBrolls = [];
                let sfVideoTime = 0;

                this.script.scenes.forEach((scene, sceneIdx) => {
                    const voiceSpeed = renderConfig.voiceSpeed || 1.0;
                    let actualDuration = (scene.duration || 5) / voiceSpeed;
                    if (sceneIdx === 0 && renderConfig.bgmIntroDelay) actualDuration += renderConfig.bgmIntroDelay;
                    if (sceneIdx === this.script.scenes.length - 1 && renderConfig.bgmOutroDelay) actualDuration += renderConfig.bgmOutroDelay;

                    const sceneSubs = (subtitles && subtitles[sceneIdx]) ? subtitles[sceneIdx] : [];

                    if (scene.visualCues && scene.visualCues.length > 0) {
                        scene.visualCues.forEach((cue, cueIdx) => {
                            if (cue.enabled === false || (!cue.imageFile && !scene.imageFile)) return;
                            const imgPath = path.join(this.workDir, cue.imageFile || scene.imageFile);
                            if (!fs.existsSync(imgPath)) return;

                            // TriggerText matching (same logic as DNA Cover Loop)
                            let bRollRelStart = coverDuration;
                            let matchFound = false;
                            const currentTriggerText = cue.triggerText || (cueIdx === 0 ? scene.triggerText : null);
                            if (sceneSubs.length > 0 && currentTriggerText) {
                                const cleanTrigger = currentTriggerText.replace(/[\s.,!?;:"'\[\]()\n]+/g, '');
                                if (cleanTrigger.length > 0) {
                                    let match = null;
                                    const maxLen = Math.min(cleanTrigger.length, 35);
                                    for (let offset = 0; offset <= 8 && !match; offset++) {
                                        for (let fragLen = maxLen; fragLen >= 3 && !match; fragLen -= 2) {
                                            const fragment = cleanTrigger.substring(offset, offset + fragLen);
                                            if (fragment.length >= 3) {
                                                match = sceneSubs.find(s => s.text && s.text.replace(/[\s.,!?;:"'\[\]()\n]+/g, '').includes(fragment));
                                            }
                                        }
                                    }
                                    if (match) {
                                        bRollRelStart = Math.max(match.start, coverDuration);
                                        matchFound = true;
                                    }
                                }
                            } else if (cueIdx > 0) {
                                bRollRelStart = coverDuration + (cueIdx * bRollDuration);
                            }

                            const absoluteStart = sfVideoTime + bRollRelStart;
                            sfAllBrolls.push({ imgPath, absoluteStart, id: `sf_${sceneIdx}_${cueIdx}` });
                            console.log(`[Story Flow] Collected: scene=${sceneIdx} cue=${cueIdx} absStart=${absoluteStart.toFixed(2)}s trigger="${(currentTriggerText || '').substring(0, 30)}" match=${matchFound}`);
                        });
                    } else if (scene.imageFile) {
                        const imgPath = path.join(this.workDir, scene.imageFile);
                        if (fs.existsSync(imgPath)) {
                            sfAllBrolls.push({
                                imgPath,
                                absoluteStart: sfVideoTime + Math.min(coverDuration, actualDuration),
                                id: `sf_${sceneIdx}_0`
                            });
                        }
                    }

                    sfVideoTime += actualDuration;
                    if (sceneIdx < this.script.scenes.length - 1) sfVideoTime += SCENE_GAP_SECONDS;
                });

                // Phase 2: Sort by absoluteStart → assign cross-scene durations
                sfAllBrolls.sort((a, b) => a.absoluteStart - b.absoluteStart);
                console.log(`[Story Flow] Total B-rolls collected: ${sfAllBrolls.length}`);

                // Phase 3: Build FFmpeg filters for each B-roll
                sfAllBrolls.forEach((broll, i) => {
                    const nextAbsStart = i < sfAllBrolls.length - 1 ? sfAllBrolls[i + 1].absoluteStart : totalDuration;
                    const displayDuration = Math.min(nextAbsStart - broll.absoluteStart, totalDuration - broll.absoluteStart);
                    if (displayDuration <= 0 || broll.absoluteStart >= totalDuration) return;

                    command.input(broll.imgPath);
                    let bRollFilter = `[${currentInputIndex}:v]`;

                    if (renderConfig.enableZoom) {
                        const zoomFactor = "min(zoom+0.0015,1.5)";
                        const totalFrames = Math.round(displayDuration * fps);
                        bRollFilter += `scale=8000:-1,zoompan=z='${zoomFactor}':d=${totalFrames}:s=${resStringFx}:fps=${fps},format=rgba`;
                    } else {
                        command.inputOptions([`-loop 1`, `-t ${displayDuration}`]);
                        bRollFilter += `scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},setsar=1,fps=${fps},format=rgba`;
                    }

                    if (renderConfig.enableFade) {
                        const isFirst = i === 0;
                        const isLast = i === sfAllBrolls.length - 1;
                        const fadeOutStart = Math.max(0, displayDuration - FADE_DURATION_SEC);
                        if (isFirst && isLast) {
                            bRollFilter += `,fade=t=in:st=0:d=${FADE_DURATION_SEC}:alpha=1,fade=t=out:st=${fadeOutStart}:d=${FADE_DURATION_SEC}:alpha=1`;
                        } else if (isFirst) {
                            bRollFilter += `,fade=t=in:st=0:d=${FADE_DURATION_SEC}:alpha=1`;
                        } else if (isLast) {
                            bRollFilter += `,fade=t=out:st=${fadeOutStart}:d=${FADE_DURATION_SEC}:alpha=1`;
                        } else {
                            bRollFilter += `,colorchannelmixer=aa=1`;
                        }
                    } else {
                        bRollFilter += `,colorchannelmixer=aa=1`;
                    }

                    bRollFilter += `[${broll.id}]`;
                    complexFilters.push(bRollFilter);
                    complexFilters.push(`[${broll.id}]setpts=PTS+${broll.absoluteStart}/TB[pts_${broll.id}]`);
                    complexFilters.push(`${finalVideoMap}[pts_${broll.id}]overlay=shortest=0:eval=frame:enable='between(t,${broll.absoluteStart},${broll.absoluteStart + displayDuration})'[vid_${broll.id}]`);
                    finalVideoMap = `[vid_${broll.id}]`;
                    currentInputIndex++;

                    console.log(`[Story Flow] B-roll ${i}: absStart=${broll.absoluteStart.toFixed(2)}s dur=${displayDuration.toFixed(2)}s → holds to ${(broll.absoluteStart + displayDuration).toFixed(2)}s`);
                });

                // --- Story Flow Layer 2: Overlay (Smoke/Dust) ---
                const sfOverlayPath = renderConfig.customOverlayPath;
                if (sfOverlayPath && fs.existsSync(sfOverlayPath)) {
                    command.input(sfOverlayPath).inputOptions(['-stream_loop', '-1']);
                    const overlayIndex = currentInputIndex++;
                    const opacity = renderConfig.overlayOpacity !== undefined ? renderConfig.overlayOpacity : 0.5;
                    const sfOverlayHasAlpha = !!renderConfig.customOverlayHasAlpha;
                    const sfOverlayFilter = sfOverlayHasAlpha
                        ? `[${overlayIndex}:v]scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},format=rgba[sfScaledOverlay]`
                        : `[${overlayIndex}:v]colorkey=black:0.1:0.2,scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},format=rgba[sfScaledOverlay]`;
                    complexFilters.push(sfOverlayFilter);
                    complexFilters.push(`[sfScaledOverlay]colorchannelmixer=aa=${opacity}[sfFadedOverlay]`);
                    complexFilters.push(`${finalVideoMap}[sfFadedOverlay]overlay=shortest=1[sfAfterOverlay]`);
                    finalVideoMap = '[sfAfterOverlay]';
                }

                // --- Story Flow Layer 3a: OST (always rendered — independent of subtitles) ---
                {
                    const tempOstPath = path.join(this.workDir, 'temp_ost_sf.ass');
                    try {
                        this.generateOstAssFile(tempOstPath, renderConfig, SCENE_GAP_SECONDS);
                        const escapedOst = tempOstPath.replace(/\\/g, '/').replace(/:/g, '\\:');
                        const fontsDir = path.join(__dirname, 'fonts').replace(/\\/g, '/').replace(/:/g, '\\:');
                        complexFilters.push(`${finalVideoMap}ass='${escapedOst}':fontsdir='${fontsDir}':shaping=complex[sfWithOst]`);
                        finalVideoMap = '[sfWithOst]';
                    } catch (err) {
                        console.error('[Story Flow] OST generation failed:', err);
                    }
                }

                // --- Story Flow Layer 3b: Subtitles (only if enableSubs) ---
                if (renderConfig.enableSubs) {
                    const tempSubPath = path.join(this.workDir, 'temp_subs_sf.ass');
                    try {
                        this.generateSubtitleAssFile(tempSubPath, renderConfig, subtitles, SCENE_GAP_SECONDS);
                        const escapedSub = tempSubPath.replace(/\\/g, '/').replace(/:/g, '\\:');
                        const fontsDir = path.join(__dirname, 'fonts').replace(/\\/g, '/').replace(/:/g, '\\:');
                        complexFilters.push(`${finalVideoMap}ass='${escapedSub}':fontsdir='${fontsDir}':shaping=complex[sfWithSubs]`);
                        finalVideoMap = '[sfWithSubs]';
                    } catch (err) {
                        console.error('[Story Flow] Subtitle generation failed:', err);
                    }
                }

            } else {
            // ═══════════════════════════════════════════════════════════
            // DNA COVER LOOP — Original logic (UNTOUCHED)
            // ═══════════════════════════════════════════════════════════

                // --- On-Screen Text (always rendered — independent of subtitles) ---
                {
                    const tempOstPath = path.join(this.workDir, 'temp_ost.ass');
                    try {
                        this.generateOstAssFile(tempOstPath, renderConfig, SCENE_GAP_SECONDS);
                        const escapedOst = tempOstPath.replace(/\\/g, '/').replace(/:/g, '\\:');
                        const fontsDir = path.join(__dirname, 'fonts').replace(/\\/g, '/').replace(/:/g, '\\:');
                        complexFilters.push(`${finalVideoMap}ass='${escapedOst}':fontsdir='${fontsDir}':shaping=complex[videoWithOst]`);
                        finalVideoMap = '[videoWithOst]';
                    } catch (err) {
                        console.error('OST generation failed:', err);
                    }
                }

                // --- B-Rolls / Scene Images (overlaid ON TOP of DNA Cover + OST) ---
                let videoTime = 0;
                this.script.scenes.forEach((scene, index) => {
                    const voiceSpeed = renderConfig.voiceSpeed || 1.0;
                    let actualDuration = (scene.duration || 5) / voiceSpeed;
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
                            if (cue.enabled === false) return;
                            if (!cue.imageFile) return;
                            const imgPath = path.join(this.workDir, cue.imageFile);
                            if (!fs.existsSync(imgPath)) return;

                            let bRollStart = coverDuration;
                            let matchFound = false;
                            if (sceneSubs.length > 0 && cue.triggerText) {
                                const cleanTrigger = cue.triggerText.replace(/[\s.,!?;:"'\[\]()\n]+/g, '');
                                if (cleanTrigger.length > 0) {
                                    let match = null;
                                    const maxLen = Math.min(cleanTrigger.length, 35);
                                    for (let offset = 0; offset <= 8 && !match; offset++) {
                                        for (let fragLen = maxLen; fragLen >= 3 && !match; fragLen -= 2) {
                                            const fragment = cleanTrigger.substring(offset, offset + fragLen);
                                            if (fragment.length >= 3) {
                                                match = sceneSubs.find(s => s.text && s.text.replace(/[\s.,!?;:"'\[\]()\n]+/g, '').includes(fragment));
                                            }
                                        }
                                    }
                                    if (match) {
                                        bRollStart = Math.max(match.start, coverDuration);
                                        matchFound = true;
                                    }
                                }
                            }
                            // Fallback: estimate timing from triggerText position in narration text
                            if (!matchFound && cue.triggerText && scene.text) {
                                const cleanNarration = scene.text.replace(/[\s.,!?;:"'\[\]()\n]+/g, '');
                                const cleanTrigger = cue.triggerText.replace(/[\s.,!?;:"'\[\]()\n]+/g, '');
                                if (cleanNarration.length > 0 && cleanTrigger.length >= 3) {
                                    const fragment = cleanTrigger.substring(0, Math.min(cleanTrigger.length, 30));
                                    const pos = cleanNarration.indexOf(fragment);
                                    if (pos >= 0) {
                                        const ratio = pos / cleanNarration.length;
                                        bRollStart = Math.max(coverDuration, ratio * actualDuration);
                                        matchFound = true;
                                        console.log(`[B-Roll] Scene ${index} Cue ${cueIdx}: TEXT-POSITION fallback ratio=${ratio.toFixed(2)} → ${bRollStart.toFixed(1)}s`);
                                    }
                                }
                            }
                            if (!matchFound && cueIdx > 0) {
                                bRollStart = coverDuration + (cueIdx * bRollDuration);
                            }
                            console.log(`[B-Roll] Scene ${index} Cue ${cueIdx}: triggerText="${(cue.triggerText || '').substring(0, 30)}" → ${matchFound ? `MATCHED at ${bRollStart.toFixed(1)}s` : `FALLBACK at ${bRollStart.toFixed(1)}s`}`);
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
                        let displayDuration;

                        if (j < overlays.length - 1) {
                            // Intermediate B-roll: hold until next B-roll's triggerText
                            displayDuration = overlays[j + 1].bRollStart - overlay.bRollStart;
                        } else {
                            // Last (or only) B-roll: use bRollDuration, then return to DNA Cover
                            displayDuration = Math.min(bRollDuration, remainingAfterStart);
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
                                const isFirst = (j === 0);
                                const isLast = (j === overlays.length - 1);
                                const fadeOutStart = Math.max(0, displayDuration - FADE_DURATION_SEC);
                                if (isFirst && isLast) {
                                    bRollFilter += `,fade=t=in:st=0:d=${FADE_DURATION_SEC}:alpha=1,fade=t=out:st=${fadeOutStart}:d=${FADE_DURATION_SEC}:alpha=1`;
                                } else if (isFirst) {
                                    bRollFilter += `,fade=t=in:st=0:d=${FADE_DURATION_SEC}:alpha=1`;
                                } else if (isLast) {
                                    bRollFilter += `,fade=t=out:st=${fadeOutStart}:d=${FADE_DURATION_SEC}:alpha=1`;
                                }
                                if (!isFirst && !isLast) {
                                    bRollFilter += `,colorchannelmixer=aa=1`;
                                }
                            } else {
                                bRollFilter += `,colorchannelmixer=aa=1`;
                            }

                            bRollFilter += `[${overlay.id}]`;
                            complexFilters.push(bRollFilter);

                            const bRollAbsoluteStart = videoTime + overlay.bRollStart;
                            complexFilters.push(`[${overlay.id}]setpts=PTS+${bRollAbsoluteStart}/TB[pts_${overlay.id}]`);
                            complexFilters.push(`${finalVideoMap}[pts_${overlay.id}]overlay=shortest=0:eval=frame:enable='between(t,${bRollAbsoluteStart},${bRollAbsoluteStart + displayDuration})'[vid_${overlay.id}]`);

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
                    const overlayHasAlpha = !!renderConfig.customOverlayHasAlpha;
                    const overlayFilter = overlayHasAlpha
                        ? `[${overlayIndex}:v]scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},format=rgba[scaledOverlay]`
                        : `[${overlayIndex}:v]colorkey=black:0.1:0.2,scale=${resString}:force_original_aspect_ratio=increase,crop=${resString},format=rgba[scaledOverlay]`;
                    complexFilters.push(overlayFilter);
                    complexFilters.push(`[scaledOverlay]colorchannelmixer=aa=${opacity}[fadedOverlay]`);
                    complexFilters.push(`${finalVideoMap}[fadedOverlay]overlay=shortest=1[finalVideo]`);
                    finalVideoMap = '[finalVideo]';
                }

                // --- Subtitles (TOPMOST LAYER — always visible over B-Roll & Overlay) ---
                if (renderConfig.enableSubs) {
                    const tempSubPath = path.join(this.workDir, 'temp_subs.ass');
                    try {
                        this.generateSubtitleAssFile(tempSubPath, renderConfig, subtitles, SCENE_GAP_SECONDS);
                        const escapedSub = tempSubPath.replace(/\\/g, '/').replace(/:/g, '\\:');
                        const fontsDir = path.join(__dirname, 'fonts').replace(/\\/g, '/').replace(/:/g, '\\:');
                        complexFilters.push(`${finalVideoMap}ass='${escapedSub}':fontsdir='${fontsDir}':shaping=complex[videoWithSubs]`);
                        finalVideoMap = '[videoWithSubs]';
                    } catch (err) {
                        console.error('Subtitle generation failed:', err);
                    }
                }

            } // end DNA Cover Loop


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
                // Short Mode: no audio fade (seamless concat), DNA Cover Loop: 0.4s fade
                const AUDIO_FADE = isShortProfile ? 0 : 0.4;

                if (audioInputsCount > 1) {
                    if (SCENE_GAP_SECONDS > 0) {
                        const paddedStreams = [];
                        const voiceSpeed = renderConfig.voiceSpeed || 1.0;
                        const atempoFilter = voiceSpeed !== 1.0 ? `,atempo=${voiceSpeed}` : '';
                        for (let i = 0; i < audioInputsCount; i++) {
                            const sceneDur = (this.script.scenes[i]?.duration || 5) / voiceSpeed;
                            const fadeOutStart = Math.max(0, sceneDur - AUDIO_FADE);
                            if (i < audioInputsCount - 1) {
                                const padDuration = sceneDur + SCENE_GAP_SECONDS;
                                if (AUDIO_FADE > 0) {
                                    complexFilters.push(`[${audioStartIdx + i}:a]afade=t=in:d=${AUDIO_FADE}${atempoFilter},afade=t=out:st=${fadeOutStart}:d=${AUDIO_FADE},apad,atrim=0:${padDuration}[aPad_${i}]`);
                                } else {
                                    complexFilters.push(`[${audioStartIdx + i}:a]${atempoFilter ? atempoFilter.slice(1) + ',' : ''}apad,atrim=0:${padDuration}[aPad_${i}]`);
                                }
                                paddedStreams.push(`[aPad_${i}]`);
                            } else {
                                if (AUDIO_FADE > 0) {
                                    complexFilters.push(`[${audioStartIdx + i}:a]afade=t=in:d=${AUDIO_FADE}${atempoFilter},afade=t=out:st=${fadeOutStart}:d=${AUDIO_FADE}[aFaded_${i}]`);
                                } else {
                                    complexFilters.push(`[${audioStartIdx + i}:a]${atempoFilter ? atempoFilter.slice(1) : 'anull'}[aFaded_${i}]`);
                                }
                                paddedStreams.push(`[aFaded_${i}]`);
                            }
                        }
                        complexFilters.push(`${paddedStreams.join('')}concat=n=${audioInputsCount}:v=0:a=1,asetpts=N/SR/TB[baseAudioRaw]`);
                    } else {
                        const voiceSpeed = renderConfig.voiceSpeed || 1.0;
                        const atempoFilter = voiceSpeed !== 1.0 ? `,atempo=${voiceSpeed}` : '';
                        const audioStreams = [];
                        for (let i = 0; i < audioInputsCount; i++) {
                            const sceneDur = (this.script.scenes[i]?.duration || 5) / voiceSpeed;
                            const fadeOutStart = Math.max(0, sceneDur - AUDIO_FADE);
                            if (AUDIO_FADE > 0) {
                                complexFilters.push(`[${audioStartIdx + i}:a]afade=t=in:d=${AUDIO_FADE}${atempoFilter},afade=t=out:st=${fadeOutStart}:d=${AUDIO_FADE}[aFaded_${i}]`);
                            } else {
                                complexFilters.push(`[${audioStartIdx + i}:a]${atempoFilter ? atempoFilter.slice(1) : 'anull'}[aFaded_${i}]`);
                            }
                            audioStreams.push(`[aFaded_${i}]`);
                        }
                        complexFilters.push(`${audioStreams.join('')}concat=n=${audioInputsCount}:v=0:a=1,asetpts=N/SR/TB[baseAudioRaw]`);
                    }
                } else {
                    const voiceSpeed = renderConfig.voiceSpeed || 1.0;
                    const atempoFilter = voiceSpeed !== 1.0 ? `,atempo=${voiceSpeed}` : '';
                    const sceneDur = (this.script.scenes[0]?.duration || 5) / voiceSpeed;
                    const fadeOutStart = Math.max(0, sceneDur - AUDIO_FADE);
                    if (AUDIO_FADE > 0) {
                        complexFilters.push(`[${audioStartIdx}:a]afade=t=in:d=${AUDIO_FADE}${atempoFilter},afade=t=out:st=${fadeOutStart}:d=${AUDIO_FADE}[baseAudioRaw]`);
                    } else {
                        complexFilters.push(`[${audioStartIdx}:a]${atempoFilter ? atempoFilter.slice(1) : 'anull'}[baseAudioRaw]`);
                    }
                }

                // Voice volume boost (default 1.0 = no change)
                const voiceVol = renderConfig.voiceVolume || 1.0;
                const voiceVolFilter = voiceVol !== 1.0 ? `volume=${voiceVol},` : '';

                if (renderConfig.bgmIntroDelay > 0) {
                    const delayMs = renderConfig.bgmIntroDelay * 1000;
                    complexFilters.push(`[baseAudioRaw]${voiceVolFilter}adelay=${delayMs}|${delayMs},asetpts=N/SR/TB[baseAudio]`);
                } else {
                    complexFilters.push(`[baseAudioRaw]${voiceVolFilter}asetpts=N/SR/TB[baseAudio]`);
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
                    // Include scene gap durations so BGM doesn't ramp up before speech ends
                    const voiceEnd = voiceStart + originalVideoDuration + totalGapDuration;

                    complexFilters.push(`[baseAudio]apad,atrim=0:${totalDuration}[paddedVoice]`);

                    const fd = 1.5;
                    const duckExpr =
                        `if(lt(t,${voiceStart - fd}),1,` +
                        `if(lt(t,${voiceStart}),1-(${1 - duckVol})*(t-(${voiceStart - fd}))/${fd},` +
                        `if(lt(t,${voiceEnd}),${duckVol},` +
                        `if(lt(t,${voiceEnd + fd}),${duckVol}+(${1 - duckVol})*(t-${voiceEnd})/${fd},1))))`;

                    complexFilters.push(`[${bgmIndex}:a]atrim=0:${totalDuration},volume=eval=frame:volume='${duckExpr}',afade=t=in:st=0:d=2,afade=t=out:st=${Math.max(0, totalDuration - 2)}:d=2[duckedBgm]`);
                    complexFilters.push(`[paddedVoice][duckedBgm]amix=inputs=2:duration=first:dropout_transition=2:normalize=0,asetpts=N/SR/TB[finalAudio]`);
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

            const useGpu = config.useGpu !== undefined ? config.useGpu : false; // Default to false — CPU server (no NVIDIA GPU)

            if (useGpu) {
                command
                    .videoCodec('h264_nvenc')
                    .outputOptions([
                        '-pix_fmt yuv420p',
                        '-preset p2', // Balanced preset for L4/T4
                        '-rc vbr',
                        '-cq 24',
                        '-max_muxing_queue_size 1024'
                    ]);
            } else {
                command
                    .videoCodec('libx264')
                    .outputOptions([
                        '-pix_fmt yuv420p',
                        '-preset medium',
                        '-crf 23',
                        '-max_muxing_queue_size 1024'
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

            // Start a polling interval to listen for the cancel flag file
            const cancelFlagPath = path.join(this.workDir, '.cancel');
            const cancelInterval = setInterval(() => {
                if (fs.existsSync(cancelFlagPath)) {
                    console.log(`[_runRenderCommand] Detected cancel flag for job. Killing ffmpeg...`);
                    clearInterval(cancelInterval);
                    if (this.currentProcess) {
                        try {
                            this.currentProcess.kill('SIGKILL');
                        } catch (e) { }
                    }
                }
            }, 2000);

            // Clear interval on process end or error
            command.on('end', () => clearInterval(cancelInterval));
            command.on('error', () => clearInterval(cancelInterval));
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
