import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { userScopedStorage, registerStoreForRehydration } from '@/lib/user-scoped-storage';
import { useYoutubeWorkspaceStore } from '@/lib/youtube-store';
import { deleteFileFromDb } from '@/lib/indexeddb';

export type YoutubePrivacy = 'private' | 'unlisted' | 'public' | 'scheduled';
export type YoutubeUploadStatus = 'draft' | 'queued' | 'ready' | 'uploaded' | 'failed';

export interface YoutubeUploadItem {
    id: string;
    workspaceId: string;
    title: string;
    description: string;
    tags: string[];
    videoPath: string;
    thumbnailPath: string;
    privacy: YoutubePrivacy;
    scheduledFor: string;
    playlist: string;
    alteredContent: boolean;
    status: YoutubeUploadStatus;
    createdAt: number;
    updatedAt: number;
    error: string;
}

interface CreateUploadInput {
    workspaceId: string;
    title: string;
    description?: string;
    tags?: string[];
    videoPath?: string;
    thumbnailPath?: string;
    privacy?: YoutubePrivacy;
    scheduledFor?: string;
    playlist?: string;
    alteredContent?: boolean;
}

interface YoutubeUploaderState {
    uploads: YoutubeUploadItem[];
    addDraft: (input: CreateUploadInput) => void;
    updateUpload: (id: string, patch: Partial<YoutubeUploadItem>) => void;
    queueUpload: (id: string) => void;
    markUploaded: (id: string) => void;
    markFailed: (id: string, error: string) => void;
    removeUpload: (id: string) => void;
}

function makeId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `yt-upload-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useYoutubeUploaderStore = create<YoutubeUploaderState>()(
    persist(
        (set) => ({
            uploads: [],
            addDraft: (input) => set((state) => {
                const now = Date.now();
                const upload: YoutubeUploadItem = {
                    id: makeId(),
                    workspaceId: input.workspaceId,
                    title: input.title.trim(),
                    description: input.description?.trim() || '',
                    tags: input.tags?.map((tag) => tag.trim()).filter(Boolean) || [],
                    videoPath: input.videoPath?.trim() || '',
                    thumbnailPath: input.thumbnailPath?.trim() || '',
                    privacy: input.privacy || 'private',
                    scheduledFor: input.scheduledFor || '',
                    playlist: input.playlist?.trim() || '',
                    alteredContent: input.alteredContent || false,
                    status: 'draft',
                    createdAt: now,
                    updatedAt: now,
                    error: '',
                };
                return {
                    uploads: [upload, ...state.uploads],
                };
            }),
            updateUpload: (id, patch) => set((state) => ({
                uploads: state.uploads.map((upload) => (
                    upload.id === id ? { ...upload, ...patch, updatedAt: Date.now() } : upload
                )),
            })),
            queueUpload: (id) => set((state) => ({
                uploads: state.uploads.map((upload) => (
                    upload.id === id ? { ...upload, status: 'queued' as const, error: '', updatedAt: Date.now() } : upload
                )),
            })),
            markUploaded: (id) => set((state) => {
                const updatedAt = Date.now();
                const nextUploads = state.uploads.map((upload) => (
                    upload.id === id ? { ...upload, status: 'uploaded' as const, error: '', updatedAt } : upload
                ));
                const updatedUpload = nextUploads.find((upload) => upload.id === id);
                if (updatedUpload) {
                    useYoutubeWorkspaceStore.getState().updateWorkspace(updatedUpload.workspaceId, { lastUploadedAt: updatedAt });
                }
                
                // Cleanup heavy files from DB to save space
                deleteFileFromDb(`${id}_video`).catch(console.error);
                deleteFileFromDb(`${id}_thumb`).catch(console.error);

                return {
                    uploads: nextUploads,
                };
            }),
            markFailed: (id, error) => set((state) => ({
                uploads: state.uploads.map((upload) => (
                    upload.id === id ? { ...upload, status: 'failed' as const, error, updatedAt: Date.now() } : upload
                )),
            })),
            removeUpload: (id) => set((state) => {
                // Free up disk space!
                deleteFileFromDb(`${id}_video`).catch(console.error);
                deleteFileFromDb(`${id}_thumb`).catch(console.error);
                return {
                    uploads: state.uploads.filter((upload) => upload.id !== id),
                };
            }),
        }),
        { name: 'youtube-uploader', storage: createJSONStorage(() => userScopedStorage) }
    )
);

registerStoreForRehydration(() => useYoutubeUploaderStore.persist.rehydrate());
