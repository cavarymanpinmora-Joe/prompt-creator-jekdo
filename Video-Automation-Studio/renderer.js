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

                renderBtn.disabled = true;
                renderBtn.textContent = 'Rendering... 0%';
                window._lastLoggedPct = -1;

                try {
                    // Optional: Run transcription if user has Groq/Gemini keys
                    // Note: For Phase 1 we will auto-detect but in production we might want a checkbox
                    let subtitles = null;
                    const hasAudio = window.currentProject.script.scenes.some(s => s.audioFile);
                    if (hasAudio && localStorage.getItem('api_groq')) {
                        appendLog(`Transcribing Audio via Groq/Gemini...`, 'system');
                        const firstAudio = window.currentProject.script.scenes.find(s => s.audioFile).audioFile;

                        // we need absolute path
                        /*
                        const resT = await window.electronAPI.runTranscription(firstAudio);
                        if(resT.success) {
                             appendLog(`Transcription Complete. Found ${resT.segments.length} segments.`, 'success');
                             subtitles = resT.refined;
                        } else {
                             appendLog(`Transcription Error: ${resT.error}`, 'error');
                        }
                        */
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
                        overlayOpacity: parseInt(document.getElementById('overlay-opacity').value) / 100
                    }

                    const res = await window.electronAPI.generateVideo({
                        script: window.currentProject.script,
                        extractPath: window.currentProject.extractPath,
                        subtitles: subtitles,
                        config: renderConfig
                    });

                    if (res.success) {
                        appendLog(`Render Complete! Saved to Desktop.`, 'success');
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

        window._globalAssetsHandlersAdded = true;
    }

    // --- Director Mode Logic ---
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

            // Convert local file path to URL for img tag display
            // In Electron, we might need a custom protocol or file:// for absolute paths
            // Wait, we can use file:// + absolute path (extractPath + filename)
            const absoluteImgPath = window.electronAPI ?
                `file:///${extractPath}/${scene.imageFile}`.replace(/\\/g, '/') :
                ''; // Fallback if no window.electronAPI

            const hasAudio = !!scene.audioFile;

            sceneCard.innerHTML = `
                <img src="${absoluteImgPath}" alt="Scene ${index + 1}" class="scene-thumbnail" onerror="this.src=''; this.style.backgroundColor='#333';">
                <div class="scene-details">
                    <div class="scene-header">
                        <span>Scene ${index + 1}</span>
                    </div>
                    <textarea class="scene-text-input" data-index="${index}">${scene.text || ''}</textarea>
                    <div class="scene-meta">
                        <span>Duration: <input type="number" class="duration-input" data-index="${index}" value="${scene.duration || 5}" step="0.5" min="0.5"> s</span>
                        <span>${hasAudio ? '🔊 Has Voiceover' : '🔇 No Audio'}</span>
                    </div>
                </div>
            `;
            editorContainer.appendChild(sceneCard);
        });

        // Add event listeners for direct edits
        const textInputs = editorContainer.querySelectorAll('.scene-text-input');
        textInputs.forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                window.currentProject.script.scenes[idx].text = e.target.value;
            });
        });

        const durationInputs = editorContainer.querySelectorAll('.duration-input');
        durationInputs.forEach(input => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                window.currentProject.script.scenes[idx].duration = parseFloat(e.target.value) || 5;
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

    // Fix CSS so active tab looks right on start
    document.querySelector('.nav-links li[data-target="view-process"]').click();
});
