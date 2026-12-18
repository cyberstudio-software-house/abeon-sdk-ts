import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeEffect } from '../../src/inertia/theme-effect.js';

const usePreferencesMock = vi.fn();
vi.mock('@abeon/sdk-ts/react', () => ({
    usePreferences: () => usePreferencesMock(),
}));

function withTheme(theme: string) {
    usePreferencesMock.mockReturnValue({ preferences: { version: 1, chrome: { theme } } });
}

describe('ThemeEffect', () => {
    beforeEach(() => {
        document.documentElement.classList.remove('dark');
    });

    it('adds the .dark class when theme is dark', () => {
        withTheme('dark');
        render(<ThemeEffect />);
        expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    it('removes the .dark class when theme is light', () => {
        document.documentElement.classList.add('dark');
        withTheme('light');
        render(<ThemeEffect />);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('follows the OS (matchMedia) for system — stubbed to light here', () => {
        withTheme('system');
        render(<ThemeEffect />);
        expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('keeps the theme-color meta tag in step with the background', () => {
        const meta = document.createElement('meta');
        meta.name = 'theme-color';
        meta.content = '#ffffff';
        document.head.appendChild(meta);
        document.documentElement.style.setProperty('--background', '242 22% 7%');
        try {
            withTheme('dark');
            render(<ThemeEffect />);
            expect(meta.getAttribute('content')).toBe('hsl(242 22% 7%)');
        } finally {
            meta.remove();
            document.documentElement.style.removeProperty('--background');
        }
    });

    it('marks <html> with data-ui="next" while the new look is on and clears it when off', () => {
        usePreferencesMock.mockReturnValue({
            preferences: { version: 1, chrome: { nextUi: true } },
        });
        const { rerender } = render(<ThemeEffect />);
        expect(document.documentElement.getAttribute('data-ui')).toBe('next');

        usePreferencesMock.mockReturnValue({ preferences: { version: 1, chrome: { nextUi: false } } });
        rerender(<ThemeEffect />);
        expect(document.documentElement.hasAttribute('data-ui')).toBe(false);
    });
});
