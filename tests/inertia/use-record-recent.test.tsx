import type * as Inertia from '@inertiajs/react';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useRecordRecent } from '../../src/inertia/use-record-recent.js';

const update = vi.fn();
let state = { loaded: true, recents: [] as unknown[] };

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof Inertia>()),
    usePage: () => ({ url: '/pages/7/edit' }),
}));

vi.mock('@abeon/sdk-ts/react', () => ({
    useCurrentApp: () => 'cms',
    usePreferences: () => ({
        preferences: { version: 1, chrome: { recents: state.recents } },
        loaded: state.loaded,
        update,
    }),
}));

describe('useRecordRecent', () => {
    beforeEach(() => {
        update.mockReset().mockResolvedValue(undefined);
        state = { loaded: true, recents: [{ id: 'cms.page.7', title: 'Stary', ts: 1 }] };
    });

    it('records the open record first, without a duplicate', () => {
        renderHook(() => useRecordRecent({ id: 'page.7', title: 'O nas' }));

        expect(update).toHaveBeenCalledTimes(1);
        const recents = update.mock.calls[0]?.[0].chrome.recents;
        expect(recents).toHaveLength(1);
        expect(recents[0]).toMatchObject({
            id: 'cms.page.7',
            title: 'O nas',
            app: 'cms',
            href: '/pages/7/edit',
        });
    });

    it('waits for the stored preferences so it does not overwrite them', () => {
        state.loaded = false;
        renderHook(() => useRecordRecent({ id: 'page.7', title: 'O nas' }));

        expect(update).not.toHaveBeenCalled();
    });
});
