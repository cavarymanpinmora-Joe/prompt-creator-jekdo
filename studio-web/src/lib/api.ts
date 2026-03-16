import { useSettingsStore } from './store';

// ── Text AI ────────────────────────────────────────────────────────────────

export async function callAI(prompt: string): Promise<string> {
    const { aiProvider, geminiApiKey, geminiModel, openaiApiKey, openaiModel } =
        useSettingsStore.getState();

    if (aiProvider === 'openai') {
        return callOpenAI(prompt, openaiApiKey, openaiModel);
    }
    return callGemini(prompt, geminiApiKey, geminiModel);
}

async function callGemini(prompt: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Gemini API Key ในหน้า Settings');
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
    );
    if (!res.ok) {
        const err = await res.text();
        throw new Error(`Gemini Error ${res.status}: ${err.substring(0, 200)}`);
    }
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

async function callOpenAI(prompt: string, apiKey: string, model: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ OpenAI API Key ในหน้า Settings');
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) throw new Error(`OpenAI Error: ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? '';
}

// ── TTS ───────────────────────────────────────────────────────────────────

export async function generateTTS(text: string, voice: string): Promise<ArrayBuffer> {
    const s = useSettingsStore.getState();

    if (s.ttsProvider === 'gemini') {
        return callGeminiTTS(text, voice, s.geminiApiKey, s.geminiTtsModel);
    }
    if (s.ttsProvider === 'kie') {
        return callKieTTS(text, voice, s.kieApiKey);
    }
    throw new Error('Unsupported TTS provider');
}

async function callGeminiTTS(
    text: string,
    voice: string,
    apiKey: string,
    model: string
): Promise<ArrayBuffer> {
    if (!apiKey) throw new Error('กรุณาใส่ Gemini API Key');
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text }] }],
                generationConfig: {
                    responseModalities: ['AUDIO'],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
                },
            }),
        }
    );
    if (!res.ok) throw new Error(`Gemini TTS Error: ${res.status}`);
    const data = await res.json();
    const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!b64) throw new Error('ไม่ได้รับเสียงจาก Gemini TTS');
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
}

async function callKieTTS(text: string, voice: string, apiKey: string): Promise<ArrayBuffer> {
    if (!apiKey) throw new Error('กรุณาใส่ Kie.ai API Key');
    const res = await fetch('https://api.kie.ai/api/v1/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ text, voice }),
    });
    if (!res.ok) throw new Error(`Kie TTS Error: ${res.status}`);
    return res.arrayBuffer();
}

// ── Image Generation ──────────────────────────────────────────────────────

export async function generateImage(prompt: string, aspect: string): Promise<string> {
    const s = useSettingsStore.getState();

    if (s.imageProvider === 'google') {
        return callGoogleImage(prompt, aspect, s.geminiApiKey);
    }
    if (s.imageProvider === 'kie') {
        return callKieImage(prompt, aspect, s.kieApiKey);
    }
    return callFluxImage(prompt, aspect, s.fluxBaseUrl);
}

async function callGoogleImage(prompt: string, aspect: string, apiKey: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Gemini API Key');
    const model = 'gemini-3.1-flash-image-preview';
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
            }),
        }
    );
    if (!res.ok) throw new Error(`Google Image Error: ${res.status}`);
    const data = await res.json();
    const part = data.candidates?.[0]?.content?.parts?.find((p: { inlineData?: unknown }) => p.inlineData) as
        | { inlineData: { mimeType: string; data: string } }
        | undefined;
    if (!part) throw new Error('ไม่ได้รับภาพจาก Google AI');
    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
}

async function callKieImage(prompt: string, aspect: string, apiKey: string): Promise<string> {
    if (!apiKey) throw new Error('กรุณาใส่ Kie.ai API Key');
    const res = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: 'nano-banana-2', input: { prompt, aspect_ratio: aspect } }),
    });
    if (!res.ok) throw new Error(`Kie Image Error: ${res.status}`);
    const data = await res.json();
    const taskId = data.data?.taskId;
    if (!taskId) throw new Error('ไม่ได้รับ Task ID จาก Kie.ai');

    // Poll until done
    for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const poll = await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${taskId}`, {
            headers: { Authorization: `Bearer ${apiKey}` },
        });
        const pData = await poll.json();
        const status = (pData.data?.state || '').toUpperCase();
        if (status === 'SUCCESS') {
            const url = pData.data?.resultUrls?.[0] || pData.data?.imageUrl;
            if (url) return url;
        }
        if (status === 'FAILED') throw new Error('Kie.ai render failed');
    }
    throw new Error('Kie.ai timeout');
}

async function callFluxImage(prompt: string, aspect: string, baseUrl: string): Promise<string> {
    if (!baseUrl) throw new Error('กรุณาตั้งค่า Flux Base URL');
    const dims: Record<string, [number, number]> = {
        '1:1': [1024, 1024],
        '9:16': [768, 1344],
        '16:9': [1344, 768],
    };
    const [w, h] = dims[aspect] || [1024, 1024];
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/flux`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, width: w, height: h, steps: 4 }),
    });
    if (!res.ok) throw new Error(`Flux Error: ${res.status}`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
}
