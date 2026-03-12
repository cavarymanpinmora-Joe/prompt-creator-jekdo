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

    function showRenderControls() {
        // Find or create 'Start Render' button inside the dropzone
        let renderBtn = document.getElementById('btn-start-render');
        if (!renderBtn) {
            renderBtn = document.createElement('button');
            renderBtn.id = 'btn-start-render';
            renderBtn.className = 'btn btn-primary';
            renderBtn.style.marginTop = '15px';
            renderBtn.style.backgroundColor = '#34C759'; // Green implies action ready
            renderBtn.textContent = 'Start Render & Export';

            document.querySelector('.drop-content').appendChild(renderBtn);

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
});
