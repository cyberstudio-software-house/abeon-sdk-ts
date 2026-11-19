import { afterEach, describe, expect, it, vi } from 'vitest';

const listeners: Array<() => void> = [];

vi.mock('@inertiajs/react', () => ({
    router: {
        on: (_event: string, callback: () => void) => (listeners.push(callback), () => undefined),
    },
}));

import { focusMainAfterNavigation } from '../../src/inertia/focus-after-navigation.js';

describe('focusMainAfterNavigation', () => {
    afterEach(() => {
        document.body.innerHTML = '';
        listeners.length = 0;
    });

    it('leaves the first load alone and moves lost focus to the main region after a visit', async () => {
        document.body.innerHTML = '<main id="main-content" tabindex="-1"></main>';
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
            (callback) => (callback(0), 0),
        );
        focusMainAfterNavigation();

        listeners[0]!();
        expect(document.activeElement).toBe(document.body);

        listeners[0]!();
        expect(document.activeElement?.id).toBe('main-content');
    });

    it('keeps focus that survived the visit', () => {
        document.body.innerHTML =
            '<main id="main-content" tabindex="-1"><input aria-label="Szukaj" /></main>';
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
            (callback) => (callback(0), 0),
        );
        focusMainAfterNavigation();
        const search = document.querySelector('input')!;

        listeners[0]!();
        search.focus();
        listeners[0]!();

        expect(document.activeElement).toBe(search);
    });
});
