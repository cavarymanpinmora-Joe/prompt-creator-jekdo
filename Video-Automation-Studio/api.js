const fs = require('fs');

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

        // This simulates the actual Groq API call logic (since node's fetch requires FormData wrapper, using raw HTTP could be simpler or relying on openai sdk)
        // For actual implementation, we would use the 'openai' npm package pointed at groq url, or raw fetch with FormData
        // Here's the raw fetch approach for whisper:
        const formData = new FormData();
        const blob = new Blob([fs.readFileSync(audioFilePath)]);
        formData.append('file', blob, 'audio.mp3');
        formData.append('model', 'whisper-large-v3');
        formData.append('response_format', 'verbose_json'); // Gets segments/timestamps

        const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.groqKey}`
            },
            body: formData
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
     */
    async refineSubtitles(segmentsContext) {
        if (!this.geminiKey) throw new Error('Gemini API Key is missing.');

        const prompt = `
            Please refine the following Thai subtitle draft for spelling, natural phrasing, and accuracy. 
            Keep the exact same number of lines separated by newline. Do not add any conversational text.
            Draft:\n${segmentsContext}
        `;

        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${this.geminiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.1, // keep it strict
                }
            })
        });

        if (!res.ok) {
            const error = await res.text();
            throw new Error(`Gemini API Error: ${error}`);
        }

        const data = await res.json();
        return data.candidates[0].content.parts[0].text.trim().split('\n');
    }
}

module.exports = new APIClient();
