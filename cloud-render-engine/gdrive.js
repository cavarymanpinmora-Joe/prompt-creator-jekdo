const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const KEY_PATH = path.join(__dirname, 'service-account.json');
const FOLDER_ID = '10C5k5ePL1TzgPUvnJ4qDDZpZEviNiPc4'; // Root folder on Google Drive

function sanitizeFolderName(name) {
    return (name || 'Video').replace(/[\/\\:*?"<>|]/g, '-').trim().substring(0, 100) || 'Video';
}

async function createOrGetFolder(drive, folderName, parentFolderId) {
    const safeName = sanitizeFolderName(folderName);
    const q = `name='${safeName.replace(/'/g, "\\'")}'  and mimeType='application/vnd.google-apps.folder' and '${parentFolderId}' in parents and trashed=false`;
    try {
        const res = await drive.files.list({ q, fields: 'files(id)', spaces: 'drive' });
        if (res.data.files && res.data.files.length > 0) {
            console.log(`[GDrive] Using existing folder: ${safeName}`);
            return res.data.files[0].id;
        }
    } catch (e) {
        console.warn(`[GDrive] Could not search for folder: ${e.message}`);
    }
    const folder = await drive.files.create({
        resource: { name: safeName, mimeType: 'application/vnd.google-apps.folder', parents: [parentFolderId] },
        fields: 'id',
    });
    console.log(`[GDrive] Created folder: ${safeName} (${folder.data.id})`);
    return folder.data.id;
}

async function uploadToDrive(filePath, mimeType, fileName, folderName) {
    const clientId = process.env.GDRIVE_CLIENT_ID;
    const clientSecret = process.env.GDRIVE_CLIENT_SECRET;
    const refreshToken = process.env.GDRIVE_REFRESH_TOKEN;

    let auth;

    // Use OAuth2 if available (Best for regular @gmail.com accounts)
    if (clientId && clientSecret && refreshToken) {
        auth = new google.auth.OAuth2(clientId, clientSecret);
        auth.setCredentials({ refresh_token: refreshToken });
        console.log(`[GDrive] Authenticating using OAuth2...`);
    }
    // Fallback to Service Account (Best for Google Workspace/GSuite Shared Drives)
    else if (fs.existsSync(KEY_PATH)) {
        auth = new google.auth.GoogleAuth({
            keyFile: KEY_PATH,
            scopes: ['https://www.googleapis.com/auth/drive.file'],
        });
        console.log(`[GDrive] Authenticating using Service Account...`);
    } else {
        console.warn(`[GDrive] No OAuth2 credentials in .env and no service-account.json found. Skipping upload.`);
        return null;
    }

    try {
        const drive = google.drive({ version: 'v3', auth });

        // Upload into a project subfolder if folderName provided
        let targetFolderId = FOLDER_ID;
        if (folderName) {
            targetFolderId = await createOrGetFolder(drive, folderName, FOLDER_ID);
        }

        const fileMetadata = {
            name: fileName,
            parents: [targetFolderId],
        };

        const media = {
            mimeType: mimeType,
            body: fs.createReadStream(filePath),
        };

        console.log(`[GDrive] Uploading ${fileName} to Drive...`);
        const file = await drive.files.create({
            resource: fileMetadata,
            media: media,
            fields: 'id, webViewLink',
        });

        console.log(`[GDrive] Upload complete: ${file.data.webViewLink}`);
        return file.data.webViewLink;
    } catch (error) {
        console.error(`[GDrive] Error uploading ${fileName}:`, error.message);
        throw error;
    }
}

module.exports = {
    uploadToDrive
};
