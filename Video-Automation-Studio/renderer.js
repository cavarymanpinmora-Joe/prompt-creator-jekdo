document.addEventListener('DOMContentLoaded', () => {
    // Navigation Logic
    const navLinks = document.querySelectorAll('.nav-links li');
    const views = document.querySelectorAll('.view');

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            // Update active state on nav
            navLinks.forEach(nav => nav.classList.remove('active'));
            link.classList.add('active');

            // Show corresponding view
            const targetId = link.getAttribute('data-target');
            views.forEach(view => {
                if (view.id === targetId) {
                    view.classList.add('active');
                    view.classList.remove('hidden');
                } else {
                    view.classList.remove('active');
                    view.classList.add('hidden');
                }
            });
        });
    });

    // Settings Logic
    const groqKeyInput = document.getElementById('api-groq');
    const geminiKeyInput = document.getElementById('api-gemini');

    // Load saved settings
    const savedGroq = localStorage.getItem('api_groq');
    const savedGemini = localStorage.getItem('api_gemini');

    if (savedGroq) groqKeyInput.value = savedGroq;
    if (savedGemini) geminiKeyInput.value = savedGemini;

    // Send initial keys to main process
    if (window.electronAPI && (savedGroq || savedGemini)) {
        window.electronAPI.updateApiKeys({ groq: savedGroq, gemini: savedGemini });
    }

    document.getElementById('btn-save-settings').addEventListener('click', () => {
        const groqKey = groqKeyInput.value;
        const geminiKey = geminiKeyInput.value;

        localStorage.setItem('api_groq', groqKey);
        localStorage.setItem('api_gemini', geminiKey);

        if (window.electronAPI) {
            window.electronAPI.updateApiKeys({ groq: groqKey, gemini: geminiKey });
        }

        appendLog('Settings saved successfully and sent to backend.', 'success');
    });

    document.getElementById('btn-clear-settings').addEventListener('click', () => {
        localStorage.removeItem('api_groq');
        localStorage.removeItem('api_gemini');
        groqKeyInput.value = '';
        geminiKeyInput.value = '';
        appendLog('Settings cleared.', 'system');
    });

    // Logging Utility
    const logOutput = document.getElementById('log-output');

    // --- Output Folder Selection State ---
    let selectedOutputFolder = null;
    function appendLog(message, type = 'process') {
        const p = document.createElement('p');
        p.className = `log-entry ${type}`;
        const time = new Date().toLocaleTimeString();
        p.textContent = `[${time}] ${message}`;
        logOutput.appendChild(p);
        logOutput.scrollTop = logOutput.scrollHeight;
    }

    // Browse Button
    const browseBtn = document.getElementById('btn-browse-zip');
    browseBtn.addEventListener('click', async () => {
        if (window.electronAPI) {
            const filePath = await window.electronAPI.openFile();
            if (filePath) {
                appendLog(`Selected file: ${filePath}`);
                handleZipFile(filePath);
            }
        } else {
            appendLog('Electron API not available (browser fallback).', 'error');
        }
    });

    // Drag and Drop (Visuals only for now)
    const dropZone = document.getElementById('zip-drop-zone');
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            // Electron v32+ removed file.path; use webUtils.getPathForFile() via preload
            let filePath = '';
            try {
                filePath = window.electronAPI.getFilePath(file);
            } catch (err) {
                // Fallback for older Electron versions
                filePath = file.path || '';
            }

            if (filePath && filePath.toLowerCase().endsWith('.zip')) {
                appendLog(`Dropped file: ${filePath}`);
                handleZipFile(filePath);
            } else {
                appendLog('Please drop a valid .zip file.', 'error');
            }
        }
    });

    async function handleZipFile(filePath) {
        appendLog(`Extracting and analyzing ZIP...`, 'system');
        const result = await window.electronAPI.processZip(filePath);
        if (result.success) {
            appendLog(`Success: Found script "${result.script.projectInfo?.title || 'Untitled'}"`, 'success');
            appendLog(`Data extracted to: ${result.extractPath}`, 'system');

            // Advance to the director/processing state
            // Keep script globally for next steps
            window.currentProject = result;

            // Populate Director Mode
            populateDirectorMode(result);

            // Reset custom assets whenever a new project is loaded
            resetGlobalAssets();

            // Show configuration panels
            document.getElementById('global-assets-panel').classList.remove('hidden');
            document.getElementById('render-config-panel').classList.remove('hidden');

            // Show start render button 
            showRenderControls();
        } else {
            appendLog(`Failed to process ZIP: ${result.error}`, 'error');
        }
    }

    // --- Output Folder Handlers ---
    document.getElementById('btn-select-output-folder').addEventListener('click', async () => {
        if (window.electronAPI) {
            const folderPath = await window.electronAPI.selectFolder();
            if (folderPath) {
                selectedOutputFolder = folderPath;
                document.getElementById('label-output-folder').textContent = folderPath;
                document.getElementById('btn-clear-output-folder').classList.remove('hidden');
                appendLog(`Output folder set: ${folderPath}`, 'success');
            }
        }
    });

    document.getElementById('btn-clear-output-folder').addEventListener('click', () => {
        selectedOutputFolder = null;
        document.getElementById('label-output-folder').textContent = 'No folder selected (will ask on render)';
        document.getElementById('btn-clear-output-folder').classList.add('hidden');
        appendLog('Output folder cleared.', 'system');
    });

    function clearCurrentProject() {
        window.currentProject = null;
        document.getElementById('upload-prompt').classList.remove('hidden');
        document.getElementById('action-prompt').classList.add('hidden');
        document.getElementById('global-assets-panel').classList.add('hidden');
        document.getElementById('render-config-panel').classList.add('hidden');

        // Reset Director Mode Editor view and return to Process Pipeline
        document.getElementById('director-editor').classList.add('hidden');
        document.getElementById('director-empty-state').classList.remove('hidden');
        document.getElementById('director-editor').innerHTML = ''; // Clear scenes
        document.getElementById('btn-save-director').disabled = true;

        // Switch back to "view-process" tab if currently in Director Mode
        document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
        document.querySelector('.nav-links li[data-target="view-process"]').classList.add('active');
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById('view-process').classList.add('active');

        resetGlobalAssets();
        appendLog('Project cleared. Ready for new ZIP.', 'system');
    }

    function showRenderControls() {
        // Toggle UI prompts
        document.getElementById('upload-prompt').classList.add('hidden');
        const actionPrompt = document.getElementById('action-prompt');
        actionPrompt.classList.remove('hidden');

        // Set loaded filename label
        const title = window.currentProject?.script?.projectInfo?.title || 'Loaded Project';
        document.getElementById('loaded-zip-name').textContent = `📁 ${title}`;

        // Find or create 'Start Render' button
        let renderBtn = document.getElementById('btn-start-render');
        if (!renderBtn) {
            renderBtn = document.createElement('button');
            renderBtn.id = 'btn-start-render';
            renderBtn.className = 'btn btn-primary';
            renderBtn.style.backgroundColor = '#34C759'; // Green implies action ready
            renderBtn.textContent = 'Start Render & Export';
            actionPrompt.appendChild(renderBtn);

            // Find or create 'Clear Project' button
            let clearBtn = document.createElement('button');
            clearBtn.id = 'btn-clear-project';
            clearBtn.className = 'btn btn-danger';
            clearBtn.textContent = 'Clear Project';
            clearBtn.addEventListener('click', clearCurrentProject);
            actionPrompt.appendChild(clearBtn);

            // Set up Global Assets Listeners (only once)
            setupGlobalAssetsHandlers();

            // Add progress listener once
            if (window.electronAPI && !window._progressListenerAdded) {
                window._lastLoggedPct = -1;
                window.electronAPI.onRenderProgress((progress) => {
                    const pct = Math.round(progress);
                    renderBtn.textContent = `Rendering... ${pct}%`;

                    // Throttle logs so we don't spam lines for every frame
                    if ((pct % 25 === 0 || pct === 0) && pct !== window._lastLoggedPct) {
                        if (pct === 100) {
                            appendLog(`FFmpeg Progress: 100% (Finalizing file, please wait...)`, 'process');
                        } else {
                            appendLog(`FFmpeg Progress: ${pct}%`, 'process');
                        }
                        window._lastLoggedPct = pct;
                    }
                });
                window._progressListenerAdded = true;
            }

            renderBtn.addEventListener('click', async () => {
                if (!window.currentProject) return;

                // Part 1: If no output folder selected, prompt now
                let outputPath = null;
                if (selectedOutputFolder) {
                    const safeTitle = (window.currentProject.script.projectInfo?.title || 'Video')
                        .replace(/[\\/:*?"<>|']/g, '').replace(/\s+/g, '_').substring(0, 80) || 'Video';
                    outputPath = selectedOutputFolder.replace(/\\/g, '/') + '/' + safeTitle + '_output.mp4';
                } else {
                    // Ask user to select folder first
                    const folderPath = await window.electronAPI.selectFolder();
                    if (!folderPath) {
                        appendLog('Render canceled: No output folder selected.', 'system');
                        return;
                    }
                    selectedOutputFolder = folderPath;
                    document.getElementById('label-output-folder').textContent = folderPath;
                    document.getElementById('btn-clear-output-folder').classList.remove('hidden');
                    const safeTitle = (window.currentProject.script.projectInfo?.title || 'Video')
                        .replace(/[\\/:*?"<>|']/g, '').replace(/\s+/g, '_').substring(0, 80) || 'Video';
                    outputPath = folderPath.replace(/\\/g, '/') + '/' + safeTitle + '_output.mp4';
                }

                renderBtn.disabled = true;
                renderBtn.textContent = 'Rendering... 0%';
                window._lastLoggedPct = -1;

                try {
                    // Optional: Run transcription if user has Groq/Gemini keys
                    let subtitles = {}; // Map scene index to subtitle array
                    const hasAudio = window.currentProject.script.scenes.some(s => s.audioFile);

                    if (hasAudio && localStorage.getItem('api_groq') && localStorage.getItem('api_gemini')) {
                        appendLog(`Preparing Whisper + Gemini Transcription...`, 'system');

                        for (let i = 0; i < window.currentProject.script.scenes.length; i++) {
                            const scene = window.currentProject.script.scenes[i];
                            if (scene.audioFile && scene.text) {
                                appendLog(`Transcribing Scene ${i + 1}...`, 'process');

                                // Resolve absolute path for the audio file inside the temp extracted folder
                                const absoluteAudioPath = `${window.currentProject.extractPath}/${scene.audioFile}`.replace(/\\/g, '/');

                                const resT = await window.electronAPI.runTranscription({
                                    audioPath: absoluteAudioPath,
                                    originalScript: scene.text
                                });

                                if (resT.success) {
                                    appendLog(`Scene ${i + 1} Transcription Complete.`, 'success');
                                    subtitles[i] = resT.refined; // Store the array of objects {text, start, end}
                                } else {
                                    appendLog(`Transcription Error Scene ${i + 1}: ${resT.error}`, 'error');
                                    // Fallback to null (engine.js will handle null by using standard full-duration subtitle)
                                    subtitles[i] = null;
                                }
                            }
                        }
                    } else if (hasAudio) {
                        appendLog(`Skipping Whisper Transcription (API keys not found). Using standard subtitles.`, 'system');
                    }

                    appendLog(`Starting Video Render Pipeline (FFmpeg)...`, 'system');

                    const renderConfig = {
                        resolutionHeight: document.getElementById('render-resolution').value,
                        orientation: document.getElementById('render-orientation').value,
                        enableZoom: document.getElementById('toggle-zoom').checked,
                        enableFade: document.getElementById('toggle-fade').checked,
                        enableBgm: document.getElementById('toggle-bgm').checked,
                        customBgmPath: currentCustomBgm,
                        customOverlayPath: currentCustomOverlay,
                        bgmIntroDelay: parseInt(document.getElementById('bgm-intro-delay').value) || 0,
                        bgmOutroDelay: parseInt(document.getElementById('bgm-outro-delay').value) || 0,
                        bgmDuckingVolume: parseInt(document.getElementById('bgm-ducking-volume').value) / 100,
                        overlayOpacity: parseInt(document.getElementById('overlay-opacity').value) / 100,
                        enableSubs: document.getElementById('toggle-subs').checked,
                        bRollDuration: parseInt(document.getElementById('broll-duration').value) || 30,
                        coverDuration: parseFloat(document.getElementById('cover-duration').value) || 4,
                        subtitleFontSize: parseInt(document.getElementById('subtitle-size-slider').value) || 36,
                        subtitleFontFamily: document.getElementById('subtitle-font-select').value || 'Inter'
                    }

                    const res = await window.electronAPI.generateVideo({
                        script: window.currentProject.script,
                        extractPath: window.currentProject.extractPath,
                        subtitles: subtitles,
                        config: renderConfig,
                        outputPath: outputPath
                    });

                    if (res.success) {
                        appendLog(`Render Complete! Saved to: ${res.outputPath}`, 'success');
                    } else if (res.error === 'User canceled the save dialog.') {
                        appendLog(`Render canceled by user.`, 'system');
                    } else {
                        appendLog(`Render failed: ${res.error}`, 'error');
                    }
                } catch (e) {
                    appendLog(`Unexpected error: ${e.message}`, 'error');
                } finally {
                    renderBtn.disabled = false;
                    renderBtn.textContent = 'Start Render & Export';
                }
            });
        }
    }

    // --- Global Media Assets Handling ---
    let currentCustomBgm = null;
    let currentCustomOverlay = null;

    function resetGlobalAssets() {
        currentCustomBgm = null;
        currentCustomOverlay = null;
        document.getElementById('label-bgm-file').textContent = 'None selected';
        document.getElementById('label-overlay-file').textContent = 'None selected';
        document.getElementById('btn-clear-bgm').classList.add('hidden');
        document.getElementById('btn-clear-overlay').classList.add('hidden');
        document.getElementById('overlay-opacity-container').classList.add('hidden');
    }

    function setupGlobalAssetsHandlers() {
        if (window._globalAssetsHandlersAdded) return;

        // BGM Volume Slider live label update
        document.getElementById('bgm-ducking-volume').addEventListener('input', (e) => {
            document.getElementById('bgm-ducking-label').textContent = e.target.value + '%';
        });

        // Overlay Opacity Slider live label update
        document.getElementById('overlay-opacity').addEventListener('input', (e) => {
            document.getElementById('overlay-opacity-label').textContent = e.target.value + '%';
        });

        // BGM Browse
        document.getElementById('btn-browse-bgm').addEventListener('click', async () => {
            const filePath = await window.electronAPI.openAudio();
            if (filePath) {
                currentCustomBgm = filePath;
                const fileName = filePath.split('\\').pop().split('/').pop();
                document.getElementById('label-bgm-file').textContent = fileName;
                document.getElementById('btn-clear-bgm').classList.remove('hidden');
                appendLog(`Selected custom BGM: ${fileName}`);
            }
        });

        // BGM Clear
        document.getElementById('btn-clear-bgm').addEventListener('click', () => {
            currentCustomBgm = null;
            document.getElementById('label-bgm-file').textContent = 'None selected';
            document.getElementById('btn-clear-bgm').classList.add('hidden');
            appendLog(`Cleared custom BGM.`);
        });

        // Overlay Browse
        document.getElementById('btn-browse-overlay').addEventListener('click', async () => {
            const filePath = await window.electronAPI.openVideo();
            if (filePath) {
                currentCustomOverlay = filePath;
                const fileName = filePath.split('\\').pop().split('/').pop();
                document.getElementById('label-overlay-file').textContent = fileName;
                document.getElementById('btn-clear-overlay').classList.remove('hidden');
                document.getElementById('overlay-opacity-container').classList.remove('hidden');
                appendLog(`Selected custom Overlay: ${fileName}`);
            }
        });

        // Overlay Clear
        document.getElementById('btn-clear-overlay').addEventListener('click', () => {
            currentCustomOverlay = null;
            document.getElementById('label-overlay-file').textContent = 'None selected';
            document.getElementById('btn-clear-overlay').classList.add('hidden');
            document.getElementById('overlay-opacity-container').classList.add('hidden');
            appendLog(`Cleared custom Overlay.`);
        });

        // Subtitle Size Slider — live label + preview update
        document.getElementById('subtitle-size-slider').addEventListener('input', (e) => {
            const size = parseInt(e.target.value);
            document.getElementById('subtitle-size-label').textContent = size + 'px';
            // Update all subtitle preview elements in Director Mode
            const ASS_FACTOR = 0.75;
            document.querySelectorAll('.subtitle-preview').forEach(el => {
                const wrapper = el.closest('.scene-preview-wrapper');
                if (wrapper) {
                    const orientation = document.getElementById('render-orientation')?.value || 'vertical';
                    const resHeight = parseInt(document.getElementById('render-resolution')?.value) || 1080;
                    const isHorizontal = orientation === 'horizontal';
                    const videoWidth = isHorizontal ? Math.round((resHeight * 16) / 9) : Math.round((resHeight * 9) / 16);
                    const thumbWidth = wrapper.offsetWidth || 700;
                    const scale = (thumbWidth / videoWidth) * ASS_FACTOR;
                    el.style.fontSize = Math.max(8, Math.round(size * scale)) + 'px';
                }
            });
        });

        // Subtitle Font Select — live preview update
        document.getElementById('subtitle-font-select').addEventListener('change', (e) => {
            document.querySelectorAll('.subtitle-preview').forEach(el => {
                el.style.fontFamily = `'${e.target.value}', sans-serif`;
            });
        });

        // Aspect Ratio & Scale live refresh
        document.getElementById('render-orientation').addEventListener('change', (e) => {
            const currentOrientation = e.target.value || 'vertical';
            const aspectRatio = currentOrientation === 'horizontal' ? '16/9' : '9/16';
            document.querySelectorAll('.scene-preview-wrapper').forEach(w => {
                w.style.aspectRatio = aspectRatio;
            });
            // After changing orientation, recalculate widths and update scales
            requestAnimationFrame(() => {
                const scenes = window.currentProject?.script?.scenes || [];
                scenes.forEach((_, idx) => updatePreviewScale(idx));
            });
        });

        document.getElementById('render-resolution').addEventListener('change', () => {
            const scenes = window.currentProject?.script?.scenes || [];
            scenes.forEach((_, idx) => updatePreviewScale(idx)); // Recalculate if needed
        });

        window._globalAssetsHandlersAdded = true;
    }

    // --- Director Mode Logic ---
    function normalizeOstEffect(ost) {
        const effect = typeof ost?.effect === 'string' ? ost.effect.toLowerCase() : '';
        if (effect === 'glow' || effect === 'shimmer') {
            return effect;
        }
        return ost?.glowEffect ? 'glow' : 'none';
    }

    function syncOstEffectState(ost, effect) {
        const nextEffect = effect === 'glow' || effect === 'shimmer' ? effect : 'none';
        ost.effect = nextEffect;
        ost.glowEffect = nextEffect === 'glow';
    }

    function applyOstPreviewEffect(preview, ost) {
        if (!preview) return;
        const effect = normalizeOstEffect(ost);
        const previewText = String(ost?.text || preview.textContent || 'On-Screen Title').trim();
        preview.dataset.effect = effect;
        preview.classList.toggle('ost-effect-glow', effect === 'glow');
        preview.classList.toggle('ost-effect-shimmer', effect === 'shimmer');
        preview.setAttribute('data-text', previewText);
    }

    function populateDirectorMode(projectResult) {
        const script = projectResult.script;
        const extractPath = projectResult.extractPath;
        const editorContainer = document.getElementById('director-editor');
        const emptyState = document.getElementById('director-empty-state');
        const saveBtn = document.getElementById('btn-save-director');

        editorContainer.innerHTML = ''; // Clear previous scenes

        if (!script || !script.scenes || script.scenes.length === 0) {
            emptyState.classList.remove('hidden');
            editorContainer.classList.add('hidden');
            saveBtn.disabled = true;
            return;
        }

        emptyState.classList.add('hidden');
        editorContainer.classList.remove('hidden');
        saveBtn.disabled = false;

        script.scenes.forEach((scene, index) => {
            const sceneCard = document.createElement('div');
            sceneCard.className = 'scene-card';

            // Part 2.1: Use DNA cover image as main preview (instead of B-roll)
            let dnaCoverPath = '';
            let dnaCoverFallback = '';
            if (extractPath) {
                // Normalize path: replace all backslashes with forward slashes
                const normPath = extractPath.replace(/\\/g, '/');
                dnaCoverPath = `file:///${normPath}/cover_dna.png`;
                dnaCoverFallback = `file:///${normPath}/cover_dna.jpg`;
            }

            // Part 2.2: B-roll image path for gallery
            const brollImgPath = scene.imageFile ?
                `file:///${extractPath.replace(/\\/g, '/')}/${scene.imageFile}` : '';

            // Collect all visual cue images for gallery
            let brollGalleryHtml = '';
            if (scene.visualCues && scene.visualCues.length > 0) {
                const cueImgs = scene.visualCues
                    .filter(vc => vc.imageFile)
                    .map(vc => `file:///${extractPath.replace(/\\/g, '/')}/${vc.imageFile}`);
                if (cueImgs.length > 0) {
                    brollGalleryHtml = `
                    <div class="broll-gallery" data-index="${index}">
                        <span class="broll-gallery-label">🖼️ B-Roll:</span>
                        ${cueImgs.map((src, ci) => `<img src="${src}" alt="B-Roll ${ci + 1}" class="broll-thumb" onerror="this.style.display='none';">`).join('')}
                    </div>`;
                }
            } else if (brollImgPath) {
                brollGalleryHtml = `
                <div class="broll-gallery" data-index="${index}">
                    <span class="broll-gallery-label">🖼️ B-Roll:</span>
                    <img src="${brollImgPath}" alt="B-Roll ${index + 1}" class="broll-thumb" 
                         onerror="this.closest('.broll-gallery').style.display='none';">
                </div>`;
            }

            const hasAudio = !!scene.audioFile;

            // Initialize onScreenText if not present
            if (!scene.onScreenText) {
                scene.onScreenText = { text: '', x: 5, y: 8, fontSize: 48, fontFamily: 'Kanit', effect: 'none', glowEffect: false };
            }
            const ost = scene.onScreenText;
            syncOstEffectState(ost, normalizeOstEffect(ost));
            const ostEffect = normalizeOstEffect(ost);

            // Apply correct aspect ratio to wrapper based on render orientation
            const currentOrientation = document.getElementById('render-orientation')?.value || 'vertical';
            const aspectRatio = currentOrientation === 'horizontal' ? '16/9' : '9/16';

            sceneCard.innerHTML = `
                <div class="scene-details">
                    <div class="scene-header">
                        <span>Scene ${index + 1}</span>
                    </div>
                    <div class="ost-controls">
                        <label>📌 On-Screen Title</label>
                        <input type="text" class="ost-text-input form-control" data-index="${index}" 
                               placeholder="ข้อความหัวข้อ (เช่น ยินดีต้อนรับ)" value="${ost.text || ''}">
                        <div class="ost-options">
                            <select class="ost-font-select form-select" data-index="${index}">
                                <option value="Kanit" ${ost.fontFamily === 'Kanit' ? 'selected' : ''}>Kanit</option>
                                <option value="Prompt" ${ost.fontFamily === 'Prompt' ? 'selected' : ''}>Prompt</option>
                                <option value="Inter" ${ost.fontFamily === 'Inter' ? 'selected' : ''}>Inter</option>
                            </select>
                            <label class="ost-size-label">
                                Size: <input type="range" class="ost-size-slider" data-index="${index}" 
                                       min="24" max="96" value="${ost.fontSize}">
                                <span class="ost-size-value">${ost.fontSize}px</span>
                            </label>
                            <label class="ost-effect-label">
                                Effect:
                                <select class="ost-effect-select form-select" data-index="${index}">
                                    <option value="none" ${ostEffect === 'none' ? 'selected' : ''}>None</option>
                                    <option value="glow" ${ostEffect === 'glow' ? 'selected' : ''}>Soft Glow</option>
                                    <option value="shimmer" ${ostEffect === 'shimmer' ? 'selected' : ''}>Shimmer</option>
                                </select>
                            </label>
                        </div>
                    </div>
                </div>
                <div class="scene-preview-wrapper" data-index="${index}" style="aspect-ratio: ${aspectRatio};">
                    <img src="${dnaCoverPath}" alt="DNA Cover" class="scene-thumbnail" 
                         onerror="this.src='${dnaCoverFallback}'; this.onerror=function(){ this.src='${brollImgPath}'; this.onerror=function(){ this.src=''; this.style.backgroundColor='#333'; }; };">
                    <div class="ost-draggable ost-effect-${ostEffect}" data-index="${index}" data-effect="${ostEffect}"
                         style="left:${ost.x}%; top:${ost.y}%; font-family:'${ost.fontFamily}',sans-serif;">
                        ${ost.text || 'On-Screen Title'}
                    </div>
                    <div class="subtitle-preview" data-index="${index}">ซับไตเติล ตัวอย่าง / Subtitle Preview</div>
                </div>
                ${brollGalleryHtml}
                <div class="scene-details">
                    <label>📝 Subtitle / Narration</label>
                    <textarea class="scene-text-input" data-index="${index}">${scene.text || ''}</textarea>
                    <div class="scene-meta">
                        <span>Duration: <input type="number" class="duration-input" data-index="${index}" value="${scene.duration || 5}" step="0.5" min="0.5"> s</span>
                        <span>${hasAudio ? '🔊 Has Voiceover' : '🔇 No Audio'}</span>
                    </div>
                </div>
            `;
            editorContainer.appendChild(sceneCard);
        });

        // Apply selected subtitle font to all preview elements on initial load
        const selectedSubFont = document.getElementById('subtitle-font-select')?.value || 'Inter';
        editorContainer.querySelectorAll('.subtitle-preview').forEach(el => {
            el.style.fontFamily = `'${selectedSubFont}', sans-serif`;
        });
        editorContainer.querySelectorAll('.ost-draggable').forEach(preview => {
            const idx = parseInt(preview.dataset.index);
            const scene = window.currentProject?.script?.scenes?.[idx];
            applyOstPreviewEffect(preview, scene?.onScreenText || {});
        });

        // --- Helper: Calculate preview scale ---
        // The video is rendered at a specific resolution (e.g. 1920x1080).
        // The preview thumbnail is much smaller. We need to scale the font size
        // so that the text LOOKS the same proportion in both.
        //
        // IMPORTANT: ASS subtitle font sizes are NOT equivalent to CSS px.
        // ASS uses a point-like unit relative to PlayRes. Empirically, ASS fonts
        // appear ~75% the size of CSS px at the same numeric value. We apply
        // a correction factor (ASS_TO_CSS_FACTOR) to compensate.
        const ASS_TO_CSS_FACTOR = 0.75;

        function getPreviewScale(wrapper) {
            const orientation = document.getElementById('render-orientation')?.value || 'vertical';
            const resHeight = parseInt(document.getElementById('render-resolution')?.value) || 1080;
            const isHorizontal = orientation === 'horizontal';
            const videoWidth = isHorizontal
                ? Math.round((resHeight * 16) / 9)
                : Math.round((resHeight * 9) / 16);
            const thumbWidth = wrapper.offsetWidth || 700;
            return (thumbWidth / videoWidth) * ASS_TO_CSS_FACTOR;
        }

        // Apply correct scale to all existing previews after images load
        function updatePreviewScale(idx) {
            const wrapper = editorContainer.querySelector(`.scene-preview-wrapper[data-index="${idx}"]`);
            if (!wrapper) return;
            const scale = getPreviewScale(wrapper);
            const scene = window.currentProject.script.scenes[idx];

            // 1. Update On-Screen Title (OST)
            const ostPreview = wrapper.querySelector('.ost-draggable');
            if (ostPreview && scene.onScreenText) {
                ostPreview.style.fontSize = Math.max(8, Math.round(scene.onScreenText.fontSize * scale)) + 'px';
            }

            // 2. Update Narration Subtitle
            const subPreview = wrapper.querySelector('.subtitle-preview');
            if (subPreview) {
                const subSize = parseInt(document.getElementById('subtitle-size-slider')?.value) || 36;
                subPreview.style.fontSize = Math.max(8, Math.round(subSize * scale)) + 'px';
            }
        }

        // Trigger scale update after each thumbnail image loads
        // Use requestAnimationFrame to ensure layout is settled before reading dimensions
        editorContainer.querySelectorAll('.scene-thumbnail').forEach(img => {
            const wrapper = img.closest('.scene-preview-wrapper');
            const idx = parseInt(wrapper.dataset.index);
            const doScale = () => requestAnimationFrame(() => updatePreviewScale(idx));
            if (img.complete) {
                doScale();
            } else {
                img.addEventListener('load', doScale);
            }
        });

        // Auto-resize preview text when window is resized or goes fullscreen
        window.addEventListener('resize', () => {
            const scenes = window.currentProject?.script?.scenes || [];
            scenes.forEach((_, idx) => updatePreviewScale(idx));
        });

        // --- Event Listeners ---

        // Subtitle text edits
        editorContainer.querySelectorAll('.scene-text-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                window.currentProject.script.scenes[idx].text = e.target.value;
            });
        });

        // Duration edits
        editorContainer.querySelectorAll('.duration-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                window.currentProject.script.scenes[idx].duration = parseFloat(e.target.value) || 5;
            });
        });

        // On-Screen Title text edits
        editorContainer.querySelectorAll('.ost-text-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                const scene = window.currentProject.script.scenes[idx];
                scene.onScreenText.text = e.target.value;
                const preview = editorContainer.querySelector(`.ost-draggable[data-index="${idx}"]`);
                if (preview) {
                    preview.textContent = e.target.value || 'On-Screen Title';
                    applyOstPreviewEffect(preview, scene.onScreenText);
                }
            });
        });

        // Font selection
        editorContainer.querySelectorAll('.ost-font-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const idx = parseInt(e.target.dataset.index);
                const scene = window.currentProject.script.scenes[idx];
                scene.onScreenText.fontFamily = e.target.value;
                const preview = editorContainer.querySelector(`.ost-draggable[data-index="${idx}"]`);
                if (preview) preview.style.fontFamily = `'${e.target.value}', sans-serif`;
            });
        });

        // Font size slider — uses dynamic scale
        editorContainer.querySelectorAll('.ost-size-slider').forEach(slider => {
            slider.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                const size = parseInt(e.target.value);
                const scene = window.currentProject.script.scenes[idx];
                scene.onScreenText.fontSize = size;
                e.target.parentElement.querySelector('.ost-size-value').textContent = size + 'px';
                updatePreviewScale(idx);
            });
        });

        // Glow effect toggle
        editorContainer.querySelectorAll('.ost-effect-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const idx = parseInt(e.target.dataset.index);
                const scene = window.currentProject.script.scenes[idx];
                syncOstEffectState(scene.onScreenText, e.target.value);
                const preview = editorContainer.querySelector(`.ost-draggable[data-index="${idx}"]`);
                if (preview) {
                    applyOstPreviewEffect(preview, scene.onScreenText);
                }
            });
            const idx = parseInt(select.dataset.index);
            const scene = window.currentProject.script.scenes[idx];
            const preview = editorContainer.querySelector(`.ost-draggable[data-index="${idx}"]`);
            if (preview) {
                applyOstPreviewEffect(preview, scene.onScreenText);
            }
        });

        // --- Drag-to-Position Logic ---
        editorContainer.querySelectorAll('.ost-draggable').forEach(draggable => {
            let isDragging = false;
            let offsetX, offsetY;

            draggable.addEventListener('mousedown', (e) => {
                isDragging = true;
                const rect = draggable.getBoundingClientRect();
                offsetX = e.clientX - rect.left;
                offsetY = e.clientY - rect.top;
                draggable.style.cursor = 'grabbing';
                e.preventDefault();
            });

            document.addEventListener('mousemove', (e) => {
                if (!isDragging) return;
                const wrapper = draggable.closest('.scene-preview-wrapper');
                const wrapperRect = wrapper.getBoundingClientRect();

                let newX = e.clientX - wrapperRect.left - offsetX;
                let newY = e.clientY - wrapperRect.top - offsetY;

                // Clamp within wrapper bounds
                newX = Math.max(0, Math.min(newX, wrapperRect.width - draggable.offsetWidth));
                newY = Math.max(0, Math.min(newY, wrapperRect.height - draggable.offsetHeight));

                // Convert to percentage
                const pctX = (newX / wrapperRect.width) * 100;
                const pctY = (newY / wrapperRect.height) * 100;

                draggable.style.left = pctX + '%';
                draggable.style.top = pctY + '%';

                // Save to scene data
                const idx = parseInt(draggable.dataset.index);
                window.currentProject.script.scenes[idx].onScreenText.x = parseFloat(pctX.toFixed(1));
                window.currentProject.script.scenes[idx].onScreenText.y = parseFloat(pctY.toFixed(1));
            });

            document.addEventListener('mouseup', () => {
                if (isDragging) {
                    isDragging = false;
                    draggable.style.cursor = 'grab';
                }
            });
        });
    }

    // Save Director changes and switch back to Render View
    document.getElementById('btn-save-director').addEventListener('click', () => {
        // Find Process Pipeline Tab and trigger it
        const processTab = document.querySelector('.nav-links li[data-target="view-process"]');
        if (processTab) {
            processTab.click();
            appendLog('Saved Director Mode changes.', 'success');
        }
    });

    // --- Sync OST Logic ---
    const btnSyncOst = document.getElementById('btn-sync-ost');
    if (btnSyncOst) {
        // Remove existing listener to avoid duplicates if re-populating
        const newBtnSync = btnSyncOst.cloneNode(true);
        btnSyncOst.parentNode.replaceChild(newBtnSync, btnSyncOst);

        newBtnSync.addEventListener('click', () => {
            const scenes = window.currentProject?.script?.scenes;
            if (!scenes || scenes.length < 2) {
                appendLog('Need at least 2 scenes to sync.', 'warning');
                return;
            }

            const template = scenes[0].onScreenText || { text: '', x: 5, y: 8, fontSize: 48, fontFamily: 'Kanit', effect: 'none', glowEffect: false };

            // Apply template to all other scenes (except text content itself)
            for (let i = 1; i < scenes.length; i++) {
                if (!scenes[i].onScreenText) {
                    scenes[i].onScreenText = { text: '' };
                }
                const ost = scenes[i].onScreenText;
                ost.x = template.x;
                ost.y = template.y;
                ost.fontSize = template.fontSize;
                ost.fontFamily = template.fontFamily;
                syncOstEffectState(ost, normalizeOstEffect(template));
            }

            // Re-populate the whole view to reflect changes across all cards
            populateDirectorMode(window.currentProject);
            appendLog('Synchronized all On-Screen Titles to match Scene 1.', 'success');
        });
    }

    // Export DNA Template
    document.getElementById('btn-export-dna').addEventListener('click', async () => {
        if (!window.currentProject || !window.currentProject.script) return;
        const res = await window.electronAPI.exportDnaTemplate(window.currentProject.script);
        if (res.success) {
            appendLog(`DNA Template exported to: ${res.filePath}`, 'success');
        } else if (res.error === 'User canceled the export dialog.') {
            appendLog(`DNA Template export canceled.`, 'system');
        } else {
            appendLog(`DNA Template export failed: ${res.error}`, 'error');
        }
    });

    // Fix CSS so active tab looks right on start
    document.querySelector('.nav-links li[data-target="view-process"]').click();
});
