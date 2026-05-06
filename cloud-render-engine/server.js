// ============================================================
// server.js — Express API: Upload ZIP → Enqueue → Download MP4
// ============================================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Queue } = require('bullmq');
const { v4: uuidv4 } = require('uuid');
const fse = require('fs-extra');

const app = express();
const PORT = process.env.PORT || 3001;
const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');
const OUTPUT_DIR = process.env.OUTPUT_DIR || path.join(__dirname, 'outputs');
const UPLOAD_DIR = path.join(__dirname, 'uploads');

fse.ensureDirSync(OUTPUT_DIR);
fse.ensureDirSync(UPLOAD_DIR);

app.use(cors());
app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ limit: '500mb', extended: true }));

// --- BullMQ Queue ---
const renderQueue = new Queue('video-render', {
    connection: {
        host: REDIS_HOST,
        port: REDIS_PORT,
    },
});

// --- Multer: Handle ZIP Upload ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const jobId = uuidv4();
        req.jobId = jobId;
        cb(null, `${jobId}.zip`);
    },
});
const upload = multer({
    storage,
    limits: { fileSize: 500 * 1024 * 1024 }, // 500MB max
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/zip' || file.originalname.endsWith('.zip')) {
            cb(null, true);
        } else {
            cb(new Error('Only ZIP files are allowed'));
        }
    },
});

// ──────────────────────────────────────────────
// POST /render — Upload ZIP and start render job
// ──────────────────────────────────────────────
app.post('/render', upload.single('zipFile'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No ZIP file uploaded' });
        }

        const jobId = req.jobId || path.parse(req.file.filename).name;
        const zipPath = req.file.path;

        // Parse optional render config from FormData
        let renderConfig = {};
        if (req.body && req.body.renderConfig) {
            try {
                renderConfig = JSON.parse(req.body.renderConfig);
                console.log(`[Server] Render config received:`, renderConfig);
            } catch (e) {
                console.warn('[Server] Could not parse renderConfig, using defaults.');
            }
        }

        const job = await renderQueue.add(
            'render',
            { jobId, zipPath, renderConfig },
            {
                jobId,
                attempts: 1,
                removeOnComplete: false,
                removeOnFail: false,
            }
        );

        console.log(`[Server] Enqueued job: ${jobId}`);
        res.json({
            success: true,
            jobId,
            statusUrl: `/status/${jobId}`,
            downloadUrl: `/download/${jobId}`,
        });
    } catch (err) {
        console.error('[Server] Error enqueueing job:', err.message);
        res.status(500).json({ error: err.message });
    }
});


// ──────────────────────────────────────────────
// POST /render-shorts — Upload Shorts ZIP (short_script.txt + assets)
// Renders at 1080×1920 vertical with [TEXT] as on-screen trigger text
// ──────────────────────────────────────────────
app.post('/render-shorts', upload.single('zipFile'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No ZIP file uploaded' });
        }

        const jobId = req.jobId || path.parse(req.file.filename).name;
        const zipPath = req.file.path;

        let extraConfig = {};
        if (req.body && req.body.renderConfig) {
            try { extraConfig = JSON.parse(req.body.renderConfig); } catch (_) {}
        }

        const job = await renderQueue.add(
            'render',
            {
                jobId,
                zipPath,
                renderConfig: {
                    ...extraConfig,
                    profile: 'shorts',           // ← tell engine: SCENE_GAP=0, FADE=0.4s
                    resolutionHeight: 1920,
                    orientation: 'vertical',
                    enableSubs: extraConfig.enableSubs !== undefined ? extraConfig.enableSubs : true,
                    enableBgm: extraConfig.enableBgm !== undefined ? extraConfig.enableBgm : false,
                },
            },
            { jobId, attempts: 1, removeOnComplete: false, removeOnFail: false }
        );

        console.log(`[Server] Enqueued Shorts job: ${jobId}`);
        res.json({
            success: true,
            jobId,
            statusUrl: `/status/${jobId}`,
            downloadUrl: `/download/${jobId}`,
        });
    } catch (err) {
        console.error('[Server] Error enqueueing shorts job:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ──────────────────────────────────────────────
// GET /status/:jobId — Check render progress
// ──────────────────────────────────────────────
app.get('/status/:jobId', async (req, res) => {
    const { jobId } = req.params;

    try {
        const job = await renderQueue.getJob(jobId);
        if (!job) {
            return res.status(404).json({ error: 'Job not found' });
        }

        const state = await job.getState();
        const progress = job.progress || 0;

        const outputPath = path.join(OUTPUT_DIR, `${jobId}.mp4`);
        const isReady = fs.existsSync(outputPath);

        let gdriveUrl = null;
        if (state === 'completed') {
            gdriveUrl = job.returnvalue?.gdriveUrl || null;
        }

        res.json({
            jobId,
            state,         // 'waiting' | 'active' | 'completed' | 'failed'
            progress,      // 0-100
            isReady,
            downloadUrl: isReady ? `/download/${jobId}` : null,
            gdriveUrl,
            error: state === 'failed' ? (await job.failedReason) : null,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ──────────────────────────────────────────────
// DELETE /cancel/:jobId — Cancel a render job
// ──────────────────────────────────────────────
app.delete('/cancel/:jobId', async (req, res) => {
    const { jobId } = req.params;
    try {
        const job = await renderQueue.getJob(jobId);
        if (!job) return res.status(404).json({ error: 'Job not found' });

        const state = await job.getState();

        if (state === 'waiting' || state === 'delayed') {
            // Not started yet — just remove from queue
            await job.remove();
            console.log(`[Server] Cancelled waiting job: ${jobId}`);
        } else if (state === 'active') {
            // Running — write a cancel flag file; worker watches for this
            const cancelFlag = path.join(__dirname, 'workdirs', jobId, '.cancel');
            try { fse.ensureDirSync(path.dirname(cancelFlag)); } catch (_) { }
            fs.writeFileSync(cancelFlag, '1');
            // Also move job to failed state
            await job.moveToFailed(new Error('Cancelled by user'), '0', true);
            console.log(`[Server] Sent cancel signal for active job: ${jobId}`);
        } else {
            return res.status(400).json({ error: `Job cannot be cancelled (state: ${state})` });
        }

        res.json({ success: true, jobId, message: `Job ${jobId} cancelled` });
    } catch (err) {
        console.error('[Server] Cancel error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ──────────────────────────────────────────────
// GET /download/:jobId — Download rendered MP4
// ──────────────────────────────────────────────
app.get('/download/:jobId', (req, res) => {
    const { jobId } = req.params;
    const outputPath = path.join(OUTPUT_DIR, `${jobId}.mp4`);

    if (!fs.existsSync(outputPath)) {
        return res.status(404).json({ error: 'File not ready or not found' });
    }

    const rawTitle = req.query.title ? String(req.query.title) : '';
    const safeTitle = rawTitle.replace(/[\/\\:*?"<>|]/g, '-').trim().substring(0, 100);
    const downloadName = safeTitle ? `${safeTitle}.mp4` : `render_${jobId}.mp4`;

    res.download(outputPath, downloadName, (err) => {
        if (err) {
            console.error('[Server] Download error:', err.message);
        }
    });
});

// ──────────────────────────────────────────────
// GET /download-zip/:jobId — Download source ZIP
// ──────────────────────────────────────────────
app.get('/download-zip/:jobId', (req, res) => {
    const { jobId } = req.params;
    const zipPath = path.join(UPLOAD_DIR, `${jobId}.zip`);

    if (!fs.existsSync(zipPath)) {
        return res.status(404).json({ error: 'Source ZIP file not found' });
    }

    // Support ?title=ProjectName to match the MP4 download filename
    const rawTitle = req.query.title ? String(req.query.title) : '';
    const safeTitle = rawTitle.replace(/[\/\\:*?"<>|]/g, '-').trim().substring(0, 100);
    const downloadName = safeTitle ? `${safeTitle}.zip` : `project_${jobId}.zip`;

    res.download(zipPath, downloadName, (err) => {
        if (err) {
            console.error('[Server] ZIP Download error:', err.message);
        }
    });
});

// ──────────────────────────────────────────────
// GET /queue-status — Overall queue status (for auto-shutdown script)
// ──────────────────────────────────────────────
app.get('/queue-status', async (req, res) => {
    try {
        const [active, waiting, delayed] = await Promise.all([
            renderQueue.getActiveCount(),
            renderQueue.getWaitingCount(),
            renderQueue.getDelayedCount(),
        ]);
        const busy = active + waiting + delayed;
        res.json({ active, waiting, delayed, busy, idle: busy === 0 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ──────────────────────────────────────────────
// GET /health — Health check
// ──────────────────────────────────────────────
app.get('/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
});

const server = app.listen(PORT, () => {
    console.log(`🚀 Cloud Render API running on port ${PORT}`);
    console.log(`   POST   /render         → Upload ZIP to start render`);
    console.log(`   GET    /status/:jobId  → Check render progress`);
    console.log(`   GET    /download/:jobId → Download completed MP4`);
    console.log(`   GET    /download-zip/:jobId → Download source project ZIP`);
});

// Increase timeouts to 30 minutes for large ZIP uploads on slow connections
server.timeout = 30 * 60 * 1000;
server.keepAliveTimeout = 30 * 60 * 1000;
server.headersTimeout = 31 * 60 * 1000;
