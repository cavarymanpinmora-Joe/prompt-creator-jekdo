const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    openFile: () => ipcRenderer.invoke('dialog:openFile'),
    openAudio: () => ipcRenderer.invoke('dialog:openAudio'),
    openVideo: () => ipcRenderer.invoke('dialog:openVideo'),
    processZip: (filePath) => ipcRenderer.invoke('processZip', filePath),
    updateApiKeys: (keys) => ipcRenderer.invoke('updateApiKeys', keys),
    runTranscription: (audioPath) => ipcRenderer.invoke('runTranscription', audioPath),
    generateVideo: (projectData) => ipcRenderer.invoke('generateVideo', projectData),
    onRenderProgress: (callback) => ipcRenderer.on('render-progress', (_event, value) => callback(value)),
    getFilePath: (file) => webUtils.getPathForFile(file)
});
