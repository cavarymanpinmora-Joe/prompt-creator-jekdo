const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

const KEY_PATH = path.join(__dirname, 'service-account.json');
const FOLDER_ID = '10C5k5ePL1TzgPUvnJ4qDDZpZEviNiPc4'; // Dynamic Folder ID from user

async function uploadToDrive(filePath, mimeType, fileName) {
    if (!fs.existsSync(KEY_PATH)) {
        console.warn(`[GDrive] Key file not found at ${KEY_PATH}. Skipping upload.`);
        return null;
    }

    try {
        const auth = new google.auth.GoogleAuth({
            keyFile: KEY_PATH,
            scopes: ['https://www.googleapis.com/auth/drive.file'],
        });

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
