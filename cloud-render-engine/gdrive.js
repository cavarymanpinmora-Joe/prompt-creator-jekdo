const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const KEY_PATH = path.join(__dirname, 'service-account.json');
const FOLDER_ID = '10C5k5ePL1TzgPUvnJ4qDDZpZEviNiPc4'; // Dynamic Folder ID from user

async function uploadToDrive(filePath, mimeType, fileName) {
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

        const fileMetadata = {
            name: fileName,
            parents: [FOLDER_ID],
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
