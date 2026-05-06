const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    openFile: () => ipcRenderer.invoke('dialog:openFile'),
    openAudio: () => ipcRenderer.invoke('dialog:openAudio'),
    openVideo: () => ipcRenderer.invoke('dialog:openVideo'),
    selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
    processZip: (filePath) => ipcRenderer.invoke('processZip', filePath),
    updateApiKeys: (keys) => ipcRenderer.invoke('updateApiKeys', keys),
    runTranscription: (payload) => ipcRenderer.invoke('runTranscription', payload),
    generateVideo: (projectData) => ipcRenderer.invoke('generateVideo', projectData),
    exportDnaTemplate: (scriptData) => ipcRenderer.invoke('exportDnaTemplate', scriptData),
    onRenderProgress: (callback) => ipcRenderer.on('render-progress', (_event, value) => callback(value)),
    getFilePath: (file) => webUtils.getPathForFile(file)
});
