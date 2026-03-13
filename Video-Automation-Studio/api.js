const fs = require('fs');
const LegacyFormData = require('form-data'); // kept for backward compat, not used by transcribeAudio

class APIClient {
    constructor() {
        this.groqKey = ''; // Passed in from frontend settings
        this.geminiKey = '';
    }

    setKeys(groq, gemini) {
        this.groqKey = groq;
        this.geminiKey = gemini;
    }

    /**
     * Transcribe audio using Groq's Whisper API to get Word-level timestamps
     */
    async transcribeAudio(audioFilePath) {
        if (!this.groqKey) throw new Error('Groq API Key is missing.');

        const path = require('path');

        // Read audio file as buffer (avoids stream compatibility issues)
        const fileBuffer = fs.readFileSync(audioFilePath);
        const fileName = path.basename(audioFilePath);

        // Determine MIME type from extension
        const ext = path.extname(audioFilePath).toLowerCase();
        const mimeMap = { '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.mp4': 'audio/mp4', '.ogg': 'audio/ogg', '.flac': 'audio/flac' };
        const mimeType = mimeMap[ext] || 'audio/mpeg';

        // Use native FormData and Blob (Node 18+)
        const form = new FormData();
        const blob = new Blob([fileBuffer], { type: mimeType });
        form.append('file', blob, fileName);
        form.append('model', 'whisper-large-v3');
        form.append('response_format', 'verbose_json');

        const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.groqKey}`
            },
            body: form
        });

        if (!res.ok) {
            const error = await res.text();
            throw new Error(`Groq API Error: ${error}`);
        }

        const data = await res.json();
        return data.segments; // returns array of segments with start, end, text
    }

    /**
     * Correct Thai Subtitles using Gemini API
     * Merges ground-truth script with Whisper timestamps
     */
    async refineSubtitles(originalScript, whisperSegments) {
        if (!this.geminiKey) throw new Error('Gemini API Key is missing.');

        const prompt = `
            You are a helpful subtitle alignment tool. Your task is to align a perfectly correct ground-truth script 
            with a rough whisper transcript that contains timestamps.
            
            Ground-Truth Script (The exact words to use):
            "${originalScript}"

            Whisper Transcript Data (For timestamps):
            ${JSON.stringify(whisperSegments.map(s => ({ start: s.start, end: s.end, text: s.text })))}

            Instructions:
            1. Break the Ground-Truth Script into short, natural phrases for on-screen subtitles (e.g., 3-7 words per line).
            2. Match these short phrases to the closest corresponding times in the Whisper Transcript Data.
            3. Return ONLY a valid JSON array of objects.
            4. Each object must have: 
               - "text": the phrase (exact words from Ground-Truth Script)
               - "start": start time in seconds (float)
               - "end": end time in seconds (float)
            5. Do NOT output any markdown, code blocks, or explanations. ONLY the raw JSON array.
        `;

        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${this.geminiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.1, // keep it strict
                    responseMimeType: "application/json"
                }
            })
        });

        if (!res.ok) {
            const error = await res.text();
            throw new Error(`Gemini API Error: ${error}`);
        }

        const data = await res.json();
        const rawJsonText = data.candidates[0].content.parts[0].text.trim();

        try {
            return JSON.parse(rawJsonText);
        } catch (e) {
            throw new Error("Failed to parse Gemini JSON response: " + rawJsonText);
        }
    }
}

module.exports = new APIClient();
