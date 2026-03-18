"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, ArrowLeft, FileArchive, CheckCircle, Package } from "lucide-react";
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
        packagingText, setPackagingText, activeChunks, activeCues 
    } = useStudioStore();
    const { studioPersonas, activeStudioPersona } = usePersonaStore();
    const { geminiApiKey, openaiApiKey, aiProvider } = useSettingsStore();

    const [building, setBuilding] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");
    const [generatingPkg, setGeneratingPkg] = useState(false);

    const audioCount = parsedChunks.filter((c) => c.audioBlob).length;
    const imageCount = parsedChunks.filter((c) => c.imageUrl || c.visualCues?.some(vc => vc.imageUrl)).length;

    const currentStudioPersona = studioPersonas[activeStudioPersona];
    const pkgPrompt = currentStudioPersona?.packagingPrompt;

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

    return (
        <div className="step-panel space-y-6 pt-4">
            <div className="glass-card p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Download className="text-green-400" size={20} />
                    กล่อง 5: ส่งออกวัตถุดิบ (Export Assets)
                </h2>

                {/* Summary */}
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

                {/* Packaging Generator */}
                {pkgPrompt && (
                    <div className="bg-violet-900/10 border border-violet-500/20 rounded-xl p-4 mb-6">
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

                {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

                {done && (
                    <div className="flex items-center gap-2 text-green-400 text-sm mb-4">
                        <CheckCircle size={16} /> ดาวน์โหลดเสร็จแล้ว! นำ ZIP ไปใช้กับ Video Automation Studio ได้เลย
                    </div>
                )}

                <button
                    onClick={handleDownload}
                    disabled={building || parsedChunks.length === 0}
                    className="w-full py-4 rounded-xl font-bold text-white text-lg bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 transition-all disabled:opacity-50 flex items-center justify-center gap-3 shadow-lg shadow-green-900/30"
                >
                    {building
                        ? <><Loader2 size={20} className="animate-spin" /> กำลังสร้าง ZIP...</>
                        : <><FileArchive size={20} /> Download All Assets (.zip)</>}
                </button>
            </div>

            <button onClick={() => { setStep(4); router.push("/studio/visuals"); }} className="w-full py-2.5 rounded-xl text-sm font-medium text-slate-400 border border-white/10 hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                <ArrowLeft size={14} /> กลับ: สร้างภาพ
            </button>
        </div>
    );
}
