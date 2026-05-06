'use client';

import { useMemo } from 'react';
import { useYoutubeWorkspaceStore } from '@/lib/youtube-store';
import { useAuthUser } from '@/lib/useAuthUser';

export function useUserWorkspaces() {
    const { userId } = useAuthUser();
    const { workspaces: allWorkspaces, activeWorkspaceId } = useYoutubeWorkspaceStore();

    const workspaces = useMemo(
        () => allWorkspaces.filter((w) => !w.userId || w.userId === userId),
        [allWorkspaces, userId]
    );

    const activeWorkspace = useMemo(
        () => workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0] || null,
        [activeWorkspaceId, workspaces]
    );

    return { workspaces, activeWorkspace, activeWorkspaceId, userId };
}
