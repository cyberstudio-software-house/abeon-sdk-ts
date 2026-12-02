import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import {
    accentHeadScript,
    organisationAccentKey,
    useAccent,
} from '../../src/inertia/use-accent.js';

let chrome: Record<string, unknown> = {};
let currentTenant: { id: number; accent?: unknown } | null = null;

vi.mock('@abeon/sdk-ts/react', () => ({
    usePreferences: () => ({ preferences: { version: 1, chrome } }),
    useTenant: () => ({ currentTenant }),
}));

describe('useAccent', () => {
    beforeEach(() => {
        chrome = {};
        currentTenant = { id: 4, accent: 'graphite' };
        localStorage.clear();
    });

    afterEach(() => {
        delete document.documentElement.dataset.accent;
    });

    it("prefers the user's profile over the organisation's", () => {
        chrome = { accent: 'violet' };
        renderHook(() => useAccent());
        expect(document.documentElement.dataset.accent).toBe('violet');
    });

    it('follows the organisation when the user has no profile, and remembers it for the next full load', () => {
        chrome = { accent: null };
        renderHook(() => useAccent());
        expect(document.documentElement.dataset.accent).toBe('graphite');
        expect(localStorage.getItem('abeon:accent:4')).toBe('graphite');
    });

    it('reads a retired profile name as its successor', () => {
        chrome = { accent: null };
        currentTenant = { id: 4, accent: 'rose' };
        renderHook(() => useAccent());
        expect(document.documentElement.dataset.accent).toBe('violet');
        expect(localStorage.getItem('abeon:accent:4')).toBe('violet');
    });

    it('falls back to the default for unknown profiles', () => {
        chrome = { accent: 'magenta' };
        currentTenant = { id: 4, accent: 'plaid' };
        document.documentElement.dataset.accent = 'violet';
        renderHook(() => useAccent());
        expect(document.documentElement.dataset.accent).toBeUndefined();
        expect(localStorage.getItem('abeon:accent:4')).toBe('');
    });
});

describe('accentHeadScript', () => {
    it('restores before the bundle the accent useAccent remembered', () => {
        localStorage.setItem(organisationAccentKey(7), 'graphite');
        new Function(accentHeadScript(7))();
        expect(document.documentElement.dataset.accent).toBe('graphite');
        delete document.documentElement.dataset.accent;
    });
});
