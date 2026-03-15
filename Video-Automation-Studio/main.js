const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');

const fs = require('fs');
const os = require('os');
const { exec } = require('child_process');
const AdmZip = require('adm-zip');
const api = require('./api');
const VideoEngine = require('./engine');

// Track active engine for cleanup
let activeEngine = null;

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
// if (require('electron-squirrel-startup')) {
//     app.quit();
// }

const createWindow = () => {
    // Create the browser window.
    const mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 900,
        minHeight: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
        },
    });

    // and load the index.html of the app.
    mainWindow.loadFile('index.html');

    // Open the DevTools automatically for development
    // mainWindow.webContents.openDevTools();
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// Quit when all windows are closed, except on macOS.
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Cleanup FFmpeg processes before quitting
app.on('before-quit', () => {
    if (activeEngine) {
        activeEngine.kill();
    }
    // Safety net: force kill any lingering ffmpeg.exe on Windows
    if (process.platform === 'win32') {
        exec('taskkill /F /IM ffmpeg.exe', () => { });
    }
});

// IPC Communication Example
ipcMain.handle('dialog:openFile', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
        filters: [{ name: 'ZIP Archives', extensions: ['zip'] }]
    });
    if (!canceled) {
        return filePaths[0];
    }
});

ipcMain.handle('dialog:openAudio', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
        filters: [{ name: 'Audio Files', extensions: ['mp3', 'wav', 'm4a'] }]
    });
    if (!canceled) {
        return filePaths[0];
    }
});

ipcMain.handle('dialog:openVideo', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
        filters: [{ name: 'Video Files', extensions: ['mp4', 'mov'] }]
    });
    if (!canceled) {
        return filePaths[0];
    }
});

ipcMain.handle('dialog:selectFolder', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
        title: 'Select Output Folder',
        properties: ['openDirectory']
    });
    if (!canceled) {
        return filePaths[0];
    }
    return null;
});

ipcMain.handle('processZip', async (event, filePath) => {
    try {
        const tempDir = path.join(os.tmpdir(), 'video-automation-' + Date.now());
        fs.mkdirSync(tempDir, { recursive: true });

        // Extract ZIP
        const zip = new AdmZip(filePath);
        zip.extractAllTo(tempDir, true);

        // Check for script.json
        const scriptPath = path.join(tempDir, 'script.json');
        if (!fs.existsSync(scriptPath)) {
            throw new Error('script.json not found in the ZIP file.');
        }

        const scriptData = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
        return { success: true, script: scriptData, extractPath: tempDir };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Update API Keys
ipcMain.handle('updateApiKeys', async (event, keys) => {
    api.setKeys(keys.groq, keys.gemini);
    return true;
});

// Test Transcription (For integration testing)
ipcMain.handle('runTranscription', async (event, payload) => {
    try {
        const { audioPath, originalScript } = payload;

        // 1. Get raw word-level timestamps from Whisper
        const whisperSegments = await api.transcribeAudio(audioPath);

        // 2. Refine and align with Ground-Truth Script using Gemini
        const refinedSubtitles = await api.refineSubtitles(originalScript, whisperSegments);

        return { success: true, segments: whisperSegments, refined: refinedSubtitles };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Require dialog from electron at the top (destructuring into app, BrowserWindow, ipcMain, dialog)
// Assuming app, BrowserWindow, ipcMain are already destructured.

// Export DNA Template
ipcMain.handle('exportDnaTemplate', async (event, scriptData) => {
    try {
        const safeTitle = (scriptData.projectInfo?.title || 'DNA_Template').replace(/[\\/:*?"<>|']/g, '').replace(/\s+/g, '_').substring(0, 80) || 'DNA_Template';

        const { canceled, filePath } = await dialog.showSaveDialog({
            title: 'Export DNA Template',
            defaultPath: safeTitle + '_dna.json',
            filters: [
                { name: 'JSON Template', extensions: ['json'] }
            ]
        });

        if (canceled || !filePath) {
            return { success: false, error: 'User canceled the export dialog.' };
        }

        fs.writeFileSync(filePath, JSON.stringify(scriptData, null, 2), 'utf8');
        return { success: true, filePath };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Run Video Generation
ipcMain.handle('generateVideo', async (event, projectData) => {
    try {
        const { script, extractPath, config, subtitles, outputPath: preSelectedPath } = projectData;

        let filePath = preSelectedPath;

        // If no pre-selected path, fallback to save dialog
        if (!filePath) {
            const safeTitle = (script.projectInfo?.title || 'Video').replace(/[\\/:*?"<>|']/g, '').replace(/\s+/g, '_').substring(0, 80) || 'Video';
            const result = await dialog.showSaveDialog({
                title: 'Save Rendered Video',
                defaultPath: safeTitle + '_output.mp4',
                filters: [{ name: 'MP4 Video', extensions: ['mp4'] }]
            });
            if (result.canceled || !result.filePath) {
                return { success: false, error: 'User canceled the save dialog.' };
            }
            filePath = result.filePath;
        }

        const engine = new VideoEngine(extractPath);
        engine.loadScript(script);
        activeEngine = engine; // Track for cleanup

        // Run the engine with config from UI
        await engine.render(filePath, (progress) => {
            // Send progress back to frontend
            event.sender.send('render-progress', progress);
        }, config || {}, subtitles || null);

        activeEngine = null; // Clear after completion

        return { success: true, outputPath: filePath };
    } catch (error) {
        return { success: false, error: error.message };
    }
});
