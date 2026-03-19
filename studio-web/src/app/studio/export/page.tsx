"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, ArrowLeft, FileArchive, CheckCircle, Package, Upload, MonitorPlay, Settings2, Wand2, Music } from "lucide-react";
import { useStudioStore, usePersonaStore, useSettingsStore } from "@/lib/store";
import JSZip from "jszip";
import { callAI } from "@/lib/api";

async function getAudioDuration(blob: Blob): Promise<number> {
    return new Promise((resolve) => {
        const audio = new Audio();
        audio.src = URL.createObjectURL(blob);
        audio.onloadedmetadata = () => {
            resolve(audio.duration || 5);
            URL.revokeObjectURL(audio.src);
        };
        audio.onerror = () => resolve(5);
    });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
    const res = await fetch(dataUrl);
    return res.blob();
}

export default function ExportPage() {
    const router = useRouter();
    const {
        parsedChunks, dnaCoverFile, dnaCoverUrl, scriptText, setStep,
        packagingText, setPackagingText, activeChunks, activeCues,
        bgmFile, setBgm, overlayEnabled, setOverlayEnabled,
        setParsedChunks, setScriptText
    } = useStudioStore();
    const { studioPersonas, activeStudioPersona } = usePersonaStore();
    const { geminiApiKey, openaiApiKey, aiProvider, groqApiKey, setSettings } = useSettingsStore();

    const [building, setBuilding] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");
    const [generatingPkg, setGeneratingPkg] = useState(false);

    const [selectedChunkIndex, setSelectedChunkIndex] = useState<number>(0);

    // Typography state
    const [typoFontSize, setTypoFontSize] = useState(48);
    const [typoColor, setTypoColor] = useState('#ffffff');
    const [typoPosY, setTypoPosY] = useState(10);
    const [typoShadow, setTypoShadow] = useState(true);
    const [typoBg, setTypoBg] = useState(true);

    const [generatingSubs, setGeneratingSubs] = useState(false);
    const [subsProgress, setSubsProgress] = useState(0);

    // Cloud Render States
    const [rendering, setRendering] = useState(false);
    const [cloudJobId, setCloudJobId] = useState("");
    const [cloudStatus, setCloudStatus] = useState({ state: "", progress: 0, isReady: false });
    const CLOUD_RENDER_API = "http://34.87.54.169:3001";

    const audioCount = parsedChunks.filter((c) => c.audioBlob).length;
    const imageCount = parsedChunks.filter((c) => c.imageUrl || c.visualCues?.some(vc => vc.imageUrl)).length;

    const currentStudioPersona = studioPersonas[activeStudioPersona];
    const pkgPrompt = currentStudioPersona?.packagingPrompt;

    async function handleGenerateSubtitles() {
        if (!groqApiKey || !geminiApiKey) {
            return setError("กรุณาใส่ Groq API Key และ Gemini API Key ใน Settings ก่อนใช้งาน Whisper");
        }

        setGeneratingSubs(true);
        setError("");

        try {
            const { transcribeAudio, refineSubtitles } = await import('@/lib/api');
            let processed = 0;

            for (let i = 0; i < parsedChunks.length; i++) {
                const chunk = parsedChunks[i];
                if (!chunk.audioBlob) continue;

                // 1. Whisper Transcription
                const whisperSegments = await transcribeAudio(chunk.audioBlob);

                // 2. Align with Gemini
                const refined = await refineSubtitles(chunk.text, whisperSegments);

                // 3. Save to chunk
                useStudioStore.getState().updateChunk(i, { subtitles: refined });

                processed++;
                setSubsProgress(Math.round((processed / audioCount) * 100));
            }

            setSubsProgress(100);
            setTimeout(() => setSubsProgress(0), 4000);
        } catch (e: any) {
            setError(`Subtitle Error: ${e.message}`);
        } finally {
            setGeneratingSubs(false);
        }
    }

    function handleExportDNA() {
        if (parsedChunks.length === 0) return setError("ไม่มีข้อมูลให้ Export DNA");

        const dnaData = {
            projectInfo: { title: "Studio_Project", version: 1 },
            scriptText,
            packagingText,
            overlayEnabled,
            bgmUrl: !!bgmFile,
            chunks: parsedChunks.map(c => ({
                cue: c.cue,
                text: c.text,
                imageUrl: c.imageUrl,
                imagePrompt: c.imagePrompt,
                subtitles: c.subtitles,
                visualCues: c.visualCues
            }))
        };

        const blob = new Blob([JSON.stringify(dnaData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Studio_DNA_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    function handleImportDNA(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const data = JSON.parse(ev.target?.result as string);
                if (data.chunks && Array.isArray(data.chunks)) {
                    setParsedChunks(data.chunks);
                    if (data.scriptText) setScriptText(data.scriptText);
                    if (data.packagingText) setPackagingText(data.packagingText);
                    if (typeof data.overlayEnabled === 'boolean') setOverlayEnabled(data.overlayEnabled);
                    setError("");
                } else {
                    setError("ไฟล์ DNA ไม่ถูกต้อง (ไม่พบข้อมูล Chunks)");
                }
            } catch (err) {
                setError("ไฟล์ DNA ไม่ถูกต้อง หรืออ่านไม่ได้");
            }
        };
        reader.readAsText(file);
    }

    async function handleGeneratePackaging() {
        if (!scriptText) return setError("ไม่มี Script สำหรับสร้าง Packaging");
        if (!pkgPrompt) return setError("ไม่ได้ใส่คำสั่ง Packaging เอาไว้ในบทบาทนี้ (เพิ่มข้อมูลในกล่อง 3 ได้ที่หน้า Ideator)");

        const apiKey = aiProvider === "openai" ? openaiApiKey : geminiApiKey;
        if (!apiKey) return setError("กรุณาตั้งค่า API Key ใน Settings ก่อน");

        setError(""); setGeneratingPkg(true);
        try {
            const prompt = `[SYSTEM INSTRUCTION]\n${pkgPrompt}\n\n[SCRIPT]\n${scriptText}`;
            const result = await callAI(prompt);
            setPackagingText(result);
        } catch (e: unknown) {
            setError(`สร้าง Packaging ผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setGeneratingPkg(false);
        }
    }

    async function handleDownload() {
        setBuilding(true); setDone(false); setError("");
        try {
            const zip = new JSZip();
            const scenes = [];

            for (let i = 0; i < parsedChunks.length; i++) {
                if (activeChunks[i] === false) continue; // Skip deactivated scenes

                const chunk = parsedChunks[i];
                const scene: Record<string, unknown> = {
                    id: i + 1,
                    onScreenText: { text: chunk.cue, x: 50, y: 10, fontSize: 48, glowEffect: false },
                    text: chunk.text,
                    duration: chunk.audioDuration || 5,
                };

                // Audio
                if (chunk.audioBlob) {
                    const dur = await getAudioDuration(chunk.audioBlob);
                    scene.duration = Math.ceil(dur);
                    scene.audioFile = chunk.audioFilename || `scene_${i + 1}.wav`;
                    zip.file(scene.audioFile as string, chunk.audioBlob);
                }

                // Visual cues (images)
                if (chunk.visualCues && chunk.visualCues.length > 0) {
                    const cuesWithFiles = [];
                    for (let j = 0; j < chunk.visualCues.length; j++) {
                        if (activeCues[`${i}-${j}`] === false) continue; // Skip deactivated cues

                        const cue = chunk.visualCues[j];
                        if (cue.imageUrl) {
                            const ext = cue.imageUrl.startsWith("data:image/png") ? "png" :
                                cue.imageUrl.startsWith("blob:") ? "jpg" : "jpg";
                            const fname = `scene_${i + 1}_cue_${j + 1}.${ext}`;
                            const blob = await dataUrlToBlob(cue.imageUrl);
                            zip.file(fname, blob);
                            cuesWithFiles.push({ ...cue, imageFile: fname, imageUrl: undefined });
                        } else {
                            cuesWithFiles.push(cue);
                        }
                    }
                    scene.visualCues = cuesWithFiles;
                } else if (chunk.imageUrl && activeCues[`${i}-default`] !== false) {
                    // Default fallback image
                    const ext = chunk.imageUrl.startsWith("data:image/png") ? "png" :
                        chunk.imageUrl.startsWith("blob:") ? "jpg" : "jpg";
                    const fname = `scene_${i + 1}_default.${ext}`;
                    const blob = await dataUrlToBlob(chunk.imageUrl);
                    zip.file(fname, blob);
                    scene.imageFile = fname;
                }

                scenes.push(scene);
            }

            // DNA Cover
            const scriptJson: Record<string, unknown> = {
                projectInfo: {
                    title: scenes[0]?.onScreenText ? (scenes[0].onScreenText as Record<string, unknown>).text : "Video",
                    createdAt: new Date().toISOString(),
                    source: "VAS Studio Web",
                },
                scenes,
            };

            if (dnaCoverFile && dnaCoverUrl) {
                const ext = dnaCoverFile.name.split(".").pop() || "png";
                const fname = `cover_dna.${ext}`;
                const blob = await dataUrlToBlob(dnaCoverUrl);
                zip.file(fname, blob);
                (scriptJson.projectInfo as Record<string, unknown>).dnaCover = fname;
            }

            zip.file("script.json", JSON.stringify(scriptJson, null, 2));
            if (scriptText) zip.file("script.txt", scriptText);
            if (packagingText) zip.file("packaging.txt", packagingText);

            const blob = await zip.generateAsync({ type: "blob" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = "vas_project.zip"; a.click();
            URL.revokeObjectURL(url);
            setDone(true);
        } catch (e: unknown) {
            setError(`ข้อผิดพลาด: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
            setBuilding(false);
        }
    }

    async function handleCloudRender() {
        setRendering(true); setDone(false); setError(""); setCloudJobId("");
        setCloudStatus({ state: "กำลังเตรียมไฟล์ ZIP...", progress: 0, isReady: false });
        try {
            const zip = new JSZip();
            const scenes = [];

            for (let i = 0; i < parsedChunks.length; i++) {
                if (activeChunks[i] === false) continue;
                const chunk = parsedChunks[i];
                const scene: Record<string, unknown> = {
                    id: i + 1,
                    onScreenText: { text: chunk.cue, x: 50, y: 10, fontSize: 48, glowEffect: false },
                    text: chunk.text,
                    duration: chunk.audioDuration || 5,
                };

                if (chunk.audioBlob) {
                    const dur = await getAudioDuration(chunk.audioBlob);
                    scene.duration = Math.ceil(dur);
                    scene.audioFile = chunk.audioFilename || `scene_${i + 1}.wav`;
                    zip.file(scene.audioFile as string, chunk.audioBlob);
                }

                if (chunk.visualCues && chunk.visualCues.length > 0) {
                    const cuesWithFiles = [];
                    for (let j = 0; j < chunk.visualCues.length; j++) {
                        if (activeCues[`${i}-${j}`] === false) continue;
                        const cue = chunk.visualCues[j];
                        if (cue.imageUrl) {
                            const ext = cue.imageUrl.startsWith("data:image/png") ? "png" : "jpg";
                            const fname = `scene_${i + 1}_cue_${j + 1}.${ext}`;
                            const blob = await dataUrlToBlob(cue.imageUrl);
                            zip.file(fname, blob);
                            cuesWithFiles.push({ ...cue, imageFile: fname, imageUrl: undefined });
                        } else {
                            cuesWithFiles.push(cue);
                        }
                    }
                    scene.visualCues = cuesWithFiles;
                } else if (chunk.imageUrl && activeCues[`${i}-default`] !== false) {
                    const ext = chunk.imageUrl.startsWith("data:image/png") ? "png" : "jpg";
                    const fname = `scene_${i + 1}_default.${ext}`;
                    const blob = await dataUrlToBlob(chunk.imageUrl);
                    zip.file(fname, blob);
                    scene.imageFile = fname;
                }
                scenes.push(scene);
            }

            const scriptJson: Record<string, unknown> = {
                projectInfo: { title: scenes[0]?.onScreenText ? (scenes[0].onScreenText as Record<string, unknown>).text : "Video", createdAt: new Date().toISOString(), source: "VAS Studio Web" },
                scenes,
            };

            if (dnaCoverFile && dnaCoverUrl) {
                const ext = dnaCoverFile.name.split(".").pop() || "png";
                const fname = `cover_dna.${ext}`;
                const blob = await dataUrlToBlob(dnaCoverUrl);
                zip.file(fname, blob);
                (scriptJson.projectInfo as Record<string, unknown>).dnaCover = fname;
            }

            zip.file("script.json", JSON.stringify(scriptJson, null, 2));
            if (scriptText) zip.file("script.txt", scriptText);
            if (packagingText) zip.file("packaging.txt", packagingText);

            setCloudStatus(prev => ({ ...prev, state: "กำลังบีบอัดหน้าเว็บ..." }));
            const blob = await zip.generateAsync({ type: "blob" });

            setCloudStatus(prev => ({ ...prev, state: "กำลังส่งเข้า Cloud ☁️..." }));
            const formData = new FormData();
            formData.append('zipFile', blob, `project_${Date.now()}.zip`);

            const uploadRes = await fetch(`${CLOUD_RENDER_API}/render`, { method: 'POST', body: formData });
            if (!uploadRes.ok) throw new Error(`Upload failed: ${uploadRes.status}`);
            const uploadData = await uploadRes.json();
            const { jobId } = uploadData;
            setCloudJobId(jobId);

            // Poll for status
            let isDone = false;
            let attempts = 0;
            while (!isDone && attempts < 360) {
                await new Promise(r => setTimeout(r, 5000));
                attempts++;
                try {
                    const statusRes = await fetch(`${CLOUD_RENDER_API}/status/${jobId}`);
                    const statusData = await statusRes.json();

                    setCloudStatus({ state: statusData.state, progress: statusData.progress || 0, isReady: statusData.isReady });

                    if (statusData.isReady || statusData.state === 'completed') {
                        isDone = true;
                        setRendering(false);
                        setDone(true);
                    } else if (statusData.state === 'failed') {
                        isDone = true;
                        throw new Error('Cloud rendering failed: ' + (statusData.error || 'Unknown error'));
                    }
                } catch (pollErr: unknown) {
                    if (pollErr instanceof Error && pollErr.message.includes('failed')) throw pollErr;
                }
            }
            if (!isDone) throw new Error('Timeout: การเรนเดอร์ใช้เวลานานเกินไป');

        } catch (e: unknown) {
            setError(`Cloud Error: ${e instanceof Error ? e.message : String(e)}`);
            setRendering(false);
        }
    }

    return (
        <div className="step-panel space-y-6 pt-4">
            <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <MonitorPlay className="text-violet-400" size={24} />
                    Studio Preview Editor
                </h2>
                <div className="flex gap-2">
                    <button className="px-3 py-1.5 bg-black/30 border border-white/10 rounded-lg text-xs text-white/60 hover:text-white transition-colors flex items-center gap-1">
                        <Download size={12} /> Export DNA
                    </button>
                    <button className="px-3 py-1.5 bg-black/30 border border-white/10 rounded-lg text-xs text-white/60 hover:text-white transition-colors flex items-center gap-1">
                        <Upload size={12} /> Import DNA
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left/Main Column: Canvas + Timeline */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Canvas Player Preview */}
                    <div className="glass-card flex flex-col items-center justify-center bg-black/60 aspect-video rounded-xl border border-white/10 relative overflow-hidden shadow-2xl">
                        <div className="absolute top-4 left-4 z-10">
                            <span className="px-3 py-1 bg-black/60 rounded-full text-[10px] text-white/70 backdrop-blur-md">Preview Editor</span>
                        </div>
                        {parsedChunks.length > 0 && parsedChunks[selectedChunkIndex] ? (
                            <div className="w-full h-full relative" style={{ backgroundImage: `url(${parsedChunks[selectedChunkIndex].imageUrl || '/placeholder-image.jpg'})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
                                {/* Overlay */}
                                {overlayEnabled && <div className="absolute inset-0 bg-black/30 pointer-events-none" />}

                                {/* Subtitles Box */}
                                <div
                                    className="absolute left-0 right-0 p-4 text-center"
                                    style={{ bottom: `${typoPosY}%` }}
                                >
                                    <h2
                                        className="font-bold inline-block rounded-lg"
                                        style={{
                                            fontSize: `${typoFontSize}px`,
                                            color: typoColor,
                                            textShadow: typoShadow ? '0 4px 8px rgba(0,0,0,0.9)' : 'none',
                                            background: typoBg ? 'rgba(0,0,0,0.45)' : 'transparent',
                                            padding: typoBg ? '6px 16px' : '0',
                                            backdropFilter: typoBg ? 'blur(4px)' : 'none',
                                        }}
                                    >
                                        {parsedChunks[selectedChunkIndex].cue || parsedChunks[selectedChunkIndex].text.substring(0, 30)}
                                    </h2>
                                </div>
                            </div>
                        ) : (
                            <>
                                <MonitorPlay size={48} className="text-white/20 mb-4" />
                                <span className="text-white/60 font-medium tracking-wide">Video Preview Canvas</span>
                                <span className="text-xs text-violet-400/80 mt-2 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/20">Phase 4 Development</span>
                            </>
                        )}
                    </div>

                    {/* Timeline Editor */}
                    <div className="glass-card p-4 rounded-xl border border-white/5 bg-black/40 flex flex-col">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-white/80 text-sm font-medium flex items-center gap-2"><Settings2 size={16} className="text-violet-400" /> Timeline Editor</span>
                            <span className="text-xs text-white/40">Total Chunks: {parsedChunks.length}</span>
                        </div>

                        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                            {parsedChunks.map((chunk, idx) => (
                                <div
                                    key={idx}
                                    onClick={() => setSelectedChunkIndex(idx)}
                                    className={`shrink-0 w-32 h-20 rounded-lg border cursor-pointer relative overflow-hidden transition-all ${selectedChunkIndex === idx ? 'border-violet-500 shadow-[0_0_10px_rgba(139,92,246,0.5)]' : 'border-white/10 hover:border-white/30'
                                        }`}
                                >
                                    <div className="absolute inset-0 bg-black" style={{ backgroundImage: `url(${chunk.imageUrl || ''})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.5 }} />
                                    <div className="absolute inset-0 p-2 flex flex-col justify-between">
                                        <div className="flex justify-between items-start">
                                            <span className="text-[10px] font-bold text-white bg-black/50 px-1.5 rounded">#{idx + 1}</span>
                                            {chunk.subtitles && chunk.subtitles.length > 0 && <span className="text-[10px] text-green-300 bg-green-900/50 px-1 rounded flex items-center gap-1"><CheckCircle size={8} /> Subs</span>}
                                        </div>
                                        <p className="text-[8px] text-white/80 line-clamp-2 leading-tight drop-shadow-md">
                                            {chunk.cue || chunk.text}
                                        </p>
                                    </div>
                                </div>
                            ))}
                            {parsedChunks.length === 0 && (
                                <div className="w-full h-20 flex items-center justify-center border border-dashed border-white/10 rounded-lg text-white/30 text-xs">
                                    ยังไม่มีข้อมูลฉาก (รอการสกัด Script)
                                </div>
                            )}
                        </div>

                        {/* Whisper Subtitles Track */}
                        {parsedChunks[selectedChunkIndex]?.subtitles && parsedChunks[selectedChunkIndex].subtitles!.length > 0 && (
                            <div className="mt-4 pt-3 border-t border-white/5">
                                <span className="text-xs text-orange-400 mb-2 block font-medium">Whisper Timestamps (Chunk #{selectedChunkIndex + 1})</span>
                                <div className="flex gap-1 overflow-x-auto pb-2 scrollbar-none">
                                    {parsedChunks[selectedChunkIndex].subtitles!.map((sub, sIdx) => (
                                        <div key={sIdx} className="shrink-0 bg-white/5 border border-white/10 rounded px-2 py-1 flex flex-col">
                                            <span className="text-[10px] text-white/80 whitespace-nowrap">{sub.text}</span>
                                            <span className="text-[8px] text-orange-500/80">{sub.start}s - {sub.end}s</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Packaging Generator */}
                    {pkgPrompt && (
                        <div className="bg-violet-900/10 border border-violet-500/20 rounded-xl p-4">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h3 className="text-sm font-semibold text-violet-300 flex items-center gap-2 mb-1">
                                        <Package size={16} /> สร้าง Metadata & ปกคลิป
                                    </h3>
                                    <p className="text-xs text-slate-400">
                                        ใช้คำสั่ง Packaging ของบทบาท <strong className="text-violet-400">{activeStudioPersona}</strong> เพื่อคิดชื่อคลิป, Description, และไอเดียปก YouTube
                                    </p>
                                </div>
                                <button
                                    onClick={handleGeneratePackaging}
                                    disabled={generatingPkg || !scriptText}
                                    className="shrink-0 px-4 py-2 bg-violet-600/20 border border-violet-500/30 text-violet-300 rounded-lg hover:bg-violet-600/30 transition-colors text-sm font-medium disabled:opacity-50 flex items-center gap-2"
                                >
                                    {generatingPkg ? <><Loader2 size={14} className="animate-spin" /> กำลังคิด...</> : "สร้าง Packaging"}
                                </button>
                            </div>

                            {packagingText && (
                                <div className="mt-4 pt-4 border-t border-violet-500/10">
                                    <h4 className="text-xs font-semibold text-violet-400 mb-2">Preview (ข้อมูลจะถูกเซฟอยู่ใน packaging.txt)</h4>
                                    <div className="bg-black/30 rounded-lg p-3 max-h-40 overflow-y-auto">
                                        <pre className="text-[10px] text-slate-300 whitespace-pre-wrap font-mono">{packagingText}</pre>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Right Column: Settings, Assets, Export */}
                <div className="space-y-6">
                    {/* Typography Controls */}
                    <div className="glass-card p-5 rounded-xl border border-white/5 bg-gradient-to-br from-black/40 to-slate-900/40">
                        <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><Settings2 className="text-violet-400" size={16} /> Typography Controls</h3>

                        <div className="space-y-3">
                            {/* Font Size */}
                            <div>
                                <div className="flex justify-between text-xs text-white/60 mb-1">
                                    <span>Font Size</span><span className="text-white font-mono">{typoFontSize}px</span>
                                </div>
                                <input type="range" min={16} max={120} value={typoFontSize}
                                    onChange={(e) => setTypoFontSize(Number(e.target.value))}
                                    className="w-full accent-violet-500 h-1.5 rounded cursor-pointer"
                                />
                            </div>

                            {/* Position Y */}
                            <div>
                                <div className="flex justify-between text-xs text-white/60 mb-1">
                                    <span>Position Y (from bottom)</span><span className="text-white font-mono">{typoPosY}%</span>
                                </div>
                                <input type="range" min={2} max={80} value={typoPosY}
                                    onChange={(e) => setTypoPosY(Number(e.target.value))}
                                    className="w-full accent-violet-500 h-1.5 rounded cursor-pointer"
                                />
                            </div>

                            {/* Text Color */}
                            <div className="flex items-center gap-3">
                                <label className="text-xs text-white/60 flex-1">Text Color</label>
                                <input type="color" value={typoColor} onChange={(e) => setTypoColor(e.target.value)}
                                    className="w-8 h-8 rounded cursor-pointer border border-white/10 bg-transparent p-0.5"
                                />
                                <span className="text-xs text-white/40 font-mono">{typoColor}</span>
                            </div>

                            {/* Toggles Row */}
                            <div className="flex gap-2">
                                <button onClick={() => setTypoShadow(!typoShadow)}
                                    className={`flex-1 py-2 text-[11px] rounded-lg border transition-colors ${typoShadow ? 'bg-violet-500/20 border-violet-500/50 text-violet-300' : 'bg-white/5 border-white/10 text-white/50'
                                        }`}>
                                    Drop Shadow {typoShadow ? '✓' : ''}
                                </button>
                                <button onClick={() => setTypoBg(!typoBg)}
                                    className={`flex-1 py-2 text-[11px] rounded-lg border transition-colors ${typoBg ? 'bg-violet-500/20 border-violet-500/50 text-violet-300' : 'bg-white/5 border-white/10 text-white/50'
                                        }`}>
                                    Text BG {typoBg ? '✓' : ''}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Groq / Whisper Settings */}
                    <div className="glass-card p-5 rounded-xl border border-white/5 bg-gradient-to-br from-black/40 to-slate-900/40">
                        <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><Wand2 className="text-orange-400" size={16} /> Subtitle Engine</h3>
                        <input
                            type="password"
                            placeholder="Groq API Key (gsk_...)"
                            value={groqApiKey}
                            onChange={(e) => setSettings({ groqApiKey: e.target.value })}
                            className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500/50 transition-colors"
                        />
                        <button
                            onClick={handleGenerateSubtitles}
                            disabled={generatingSubs || audioCount === 0}
                            className={`w-full mt-3 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${generatingSubs
                                ? 'bg-orange-500/20 text-orange-400 cursor-not-allowed border border-orange-500/30'
                                : audioCount === 0
                                    ? 'bg-white/5 text-white/30 cursor-not-allowed border border-white/10'
                                    : 'bg-orange-500 hover:bg-orange-600 text-white shadow-[0_0_15px_rgba(249,115,22,0.3)]'
                                }`}
                        >
                            {generatingSubs ? (
                                <>
                                    <Loader2 className="animate-spin" size={16} />
                                    กำลังดึงเวลา... {subsProgress > 0 ? `${subsProgress}%` : ''}
                                </>
                            ) : (
                                <>
                                    <Wand2 size={16} /> สร้างซับไตเติ้ล (Whisper)
                                </>
                            )}
                        </button>
                        {subsProgress === 100 && (
                            <div className="mt-2 text-xs text-green-400 flex items-center gap-1 justify-center">
                                <CheckCircle size={12} /> ดึงเวลาเสร็จสมบูรณ์
                            </div>
                        )}
                        <p className="text-[10px] text-white/40 mt-3 leading-relaxed text-center">ใช้สำหรับรัน Whisper ดึงเวลา (Timestamp) ของเสียงพากย์ เพื่อให้ซับไตเติ้ลตรงกับภาพพอดีเป๊ะ</p>
                    </div>

                    {/* Media Assets */}
                    <div className="glass-card p-5 rounded-xl border border-white/5 bg-gradient-to-br from-black/40 to-slate-900/40">
                        <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><Music className="text-blue-400" size={16} /> Media Assets</h3>

                        <label className="w-full py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white/80 transition-colors flex justify-center items-center gap-2 mb-3 cursor-pointer">
                            <Music size={14} /> {bgmFile ? bgmFile.name : 'เลือกเพลง BGM'}
                            <input
                                type="file"
                                accept="audio/mpeg, audio/mp3, audio/wav"
                                className="hidden"
                                onChange={(e) => {
                                    if (e.target.files && e.target.files.length > 0) {
                                        const file = e.target.files[0];
                                        setBgm(file, URL.createObjectURL(file));
                                    }
                                }}
                            />
                        </label>

                        <button
                            onClick={() => setOverlayEnabled(!overlayEnabled)}
                            className="w-full flex items-center justify-between bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 hover:bg-white/10 transition-colors"
                        >
                            <span className="text-xs text-white/80 flex items-center gap-2">Video Overlay (Smoke)</span>
                            <div className={`w-8 h-4 rounded-full flex items-center px-1 transition-colors ${overlayEnabled ? 'bg-green-500' : 'bg-white/20'}`}>
                                <div className={`w-2.5 h-2.5 bg-white shadow-sm rounded-full transition-transform duration-200 ${overlayEnabled ? 'translate-x-3.5' : ''}`}></div>
                            </div>
                        </button>
                    </div>

                    {/* Summary & Export Card */}
                    <div className="glass-card p-5 rounded-xl border border-white/5 bg-gradient-to-br from-indigo-900/10 to-purple-900/10">
                        <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><Download className="text-green-400" size={16} /> Export Assets</h3>

                        <div className="bg-black/20 rounded-xl p-4 mb-6 space-y-2">
                            <h3 className="text-sm font-semibold text-green-300 mb-3">📋 สรุปไฟล์ที่จะดาวน์โหลด</h3>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="flex items-center gap-2">
                                    <span className={parsedChunks.length > 0 ? "text-green-400" : "text-slate-500"}>
                                        {parsedChunks.length > 0 ? "✅" : "❌"}
                                    </span>
                                    <span className="text-slate-300">ฉากทั้งหมด: <strong>{parsedChunks.length} ฉาก</strong></span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={audioCount === parsedChunks.length && audioCount > 0 ? "text-green-400" : "text-yellow-400"}>
                                        {audioCount === parsedChunks.length && audioCount > 0 ? "✅" : "⚠️"}
                                    </span>
                                    <span className="text-slate-300">ไฟล์เสียง: <strong>{audioCount}/{parsedChunks.length}</strong></span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={imageCount > 0 ? "text-green-400" : "text-yellow-400"}>
                                        {imageCount > 0 ? "✅" : "⚠️"}
                                    </span>
                                    <span className="text-slate-300">ไฟล์ภาพ: <strong>{imageCount}/{parsedChunks.length}</strong></span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={dnaCoverFile ? "text-green-400" : "text-slate-500"}>
                                        {dnaCoverFile ? "✅" : "—"}
                                    </span>
                                    <span className="text-slate-300">DNA Cover: <strong>{dnaCoverFile ? "พร้อม" : "ไม่มี"}</strong></span>
                                </div>
                                <div className="flex items-center gap-2 col-span-2 mt-1 pt-3 border-t border-white/10">
                                    <span className={packagingText ? "text-violet-400" : "text-slate-500"}>
                                        {packagingText ? "✅" : "—"}
                                    </span>
                                    <span className="text-slate-300">Packaging Metadata: <strong>{packagingText ? "พร้อมรวมในโฟลเดอร์" : "ไม่ได้สร้าง"}</strong></span>
                                </div>
                            </div>
                        </div>

                        {done && (
                            <div className="flex items-center gap-2 text-green-400 text-sm mb-4">
                                <CheckCircle size={16} /> ดาวน์โหลดเสร็จแล้ว! นำ ZIP ไปใช้กับ Video Automation Studio ได้เลย
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-3 mb-4">
                            <button
                                onClick={handleExportDNA}
                                disabled={parsedChunks.length === 0}
                                className="w-full py-3 rounded-xl font-bold text-white text-sm bg-slate-800 hover:bg-slate-700 transition-all border border-white/10 flex items-center justify-center gap-2"
                            >
                                <Download size={16} /> Export DNA
                            </button>
                            <label className="w-full py-3 rounded-xl font-bold text-white text-sm bg-slate-800 hover:bg-slate-700 transition-all border border-white/10 flex items-center justify-center gap-2 cursor-pointer">
                                <Upload size={16} /> Import DNA
                                <input type="file" accept=".json" onChange={handleImportDNA} className="hidden" />
                            </label>
                        </div>

                        <button
                            onClick={handleDownload}
                            disabled={building || rendering || parsedChunks.length === 0}
                            className="w-full py-4 rounded-xl font-bold text-white text-lg bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 transition-all disabled:opacity-50 flex items-center justify-center gap-3 shadow-lg shadow-green-900/30"
                        >
                            {building
                                ? <><Loader2 size={20} className="animate-spin" /> กำลังสร้าง ZIP...</>
                                : <><FileArchive size={20} /> Download All Assets (.zip)</>}
                        </button>

                        <div className="flex items-center gap-4 my-4">
                            <hr className="flex-1 border-white/10" />
                            <span className="text-xs text-white/40">หรือ</span>
                            <hr className="flex-1 border-white/10" />
                        </div>

                        <div className="flex flex-col gap-3">
                            <button
                                onClick={handleCloudRender}
                                disabled={rendering || building || parsedChunks.length === 0 || cloudStatus.isReady}
                                className="w-full py-4 rounded-xl font-bold text-white text-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 transition-all disabled:opacity-50 flex items-center justify-center gap-3 shadow-lg shadow-violet-900/30"
                            >
                                {rendering
                                    ? <><Loader2 size={20} className="animate-spin" /> {cloudStatus.state || 'กำลังส่งขึ้น Cloud...'}</>
                                    : <><Upload size={20} /> 🚀 Cloud Render (เรนเดอร์วิดีโอ MP4)</>}
                            </button>

                            {(rendering || cloudStatus.isReady || cloudJobId) && (
                                <div className="bg-indigo-900/20 border border-indigo-500/30 rounded-xl p-4 text-center">
                                    <div className="flex justify-between text-xs text-indigo-300 mb-2">
                                        <span>{cloudStatus.state === 'active' ? 'กำลังเรนเดอร์...' : cloudStatus.state === 'waiting' ? 'รอในคิว' : cloudStatus.state}</span>
                                        <span>{cloudStatus.progress}%</span>
                                    </div>
                                    <div className="h-2 w-full bg-black/40 rounded-full overflow-hidden mb-4">
                                        <div
                                            className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 transition-all duration-300"
                                            style={{ width: `${cloudStatus.progress}%` }}
                                        />
                                    </div>

                                    {cloudStatus.isReady && (
                                        <a
                                            href={`${CLOUD_RENDER_API}/download/${cloudJobId}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-green-500 hover:bg-green-400 text-white font-bold rounded-lg transition-colors w-full"
                                        >
                                            <Download size={18} /> ดาวน์โหลดวิดีโอ MP4
                                        </a>
                                    )}
                                </div>
                            )}
                        </div>
                        {error && <p className="text-red-400 text-sm mt-4">{error}</p>}
                    </div>
                </div>
            </div>

            <button onClick={() => { setStep(4); router.push("/studio/visuals"); }} className="w-full mt-6 py-2.5 rounded-xl text-sm font-medium text-slate-400 border border-white/10 hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                <ArrowLeft size={14} /> กลับ: สร้างภาพ
            </button>
        </div>
    );
}
