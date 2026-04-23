/**
 * User-Scoped Storage for Zustand Persist
 * 
 * Wraps localStorage so every persisted key is prefixed with the current
 * user's ID. When no user is logged in, falls back to a shared "anon" prefix
 * so the app still works on /login.
 *
 * Usage:
 *   persist(..., { name: 'studio-settings', storage: userScopedStorage })
 *
 * Call `setCurrentUserId(id)` once auth resolves, then call
 * `rehydrateAllStores()` to reload stores with the correct user data.
 */

import type { StateStorage } from 'zustand/middleware';

let _currentUserId: string = '';

/** Set the authenticated user's ID. Call this after login. */
export function setCurrentUserId(id: string) {
    _currentUserId = id;
}

/** Get the current user's ID (or empty string if not logged in). */
export function getCurrentUserId(): string {
    return _currentUserId;
}

/** Build the actual localStorage key: "baseName" → "baseName-{userId}" */
function scopedKey(baseName: string): string {
    const uid = _currentUserId || 'anon';
    return `${baseName}-${uid}`;
}

/**
 * A Zustand-compatible StateStorage that scopes keys per user.
 */
export const userScopedStorage: StateStorage = {
    getItem(name: string): string | null {
        return localStorage.getItem(scopedKey(name));
    },
    setItem(name: string, value: string): void {
        localStorage.setItem(scopedKey(name), value);
    },
    removeItem(name: string): void {
        localStorage.removeItem(scopedKey(name));
    },
};

// ── Store registry for rehydration ──────────────────────────────────────────

type RehydrateFn = () => void;
const _storeRegistry: RehydrateFn[] = [];

/** Register a store's rehydrate function (called at store creation time). */
export function registerStoreForRehydration(rehydrate: RehydrateFn) {
    _storeRegistry.push(rehydrate);
}

/**
 * Rehydrate ALL registered stores with the current user's data.
 * Call this after `setCurrentUserId()`.
 */
export function rehydrateAllStores() {
    for (const rehydrate of _storeRegistry) {
        rehydrate();
    }
}
