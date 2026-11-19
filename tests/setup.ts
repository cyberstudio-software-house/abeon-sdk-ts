import type * as Inertia from '@inertiajs/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof Inertia>()),
    Head: () => null,
}));

if (typeof window !== 'undefined') {
    window.matchMedia ??= vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
    }));
    Element.prototype.hasPointerCapture ??= () => false;
    Element.prototype.releasePointerCapture ??= () => undefined;
    Element.prototype.scrollIntoView ??= () => undefined;
}

afterEach(async () => {
    if (typeof document === 'undefined') return;
    (await import('@testing-library/react')).cleanup();
    document.documentElement.classList.remove('dark');
});
