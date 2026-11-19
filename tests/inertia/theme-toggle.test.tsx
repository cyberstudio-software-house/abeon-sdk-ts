import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeToggle } from '../../src/inertia/theme-toggle.js';

const usePreferencesMock = vi.fn();
const update = vi.fn();

vi.mock('@abeon/sdk-ts/react', () => ({
    usePreferences: () => usePreferencesMock(),
}));

vi.mock('@cyberstudio-software-house/ui', () => ({
    Button: ({ children, ...props }: Record<string, unknown> & { children?: unknown }) => (
        <button {...(props as Record<string, unknown>)}>{children as never}</button>
    ),
}));

function withTheme(theme: string) {
    update.mockResolvedValue(undefined);
    usePreferencesMock.mockReturnValue({
        preferences: { version: 1, chrome: { theme } },
        update,
        saving: false,
    });
}

describe('ThemeToggle', () => {
    beforeEach(() => {
        update.mockClear();
    });

    it('shows the current theme label', () => {
        withTheme('light');
        render(<ThemeToggle />);
        expect(screen.getByRole('button')).toHaveTextContent('Jasny');
    });

    it('cycles light → dark on click', () => {
        withTheme('light');
        render(<ThemeToggle />);
        fireEvent.click(screen.getByRole('button'));
        expect(update).toHaveBeenCalledWith({ chrome: { theme: 'dark' } });
    });

    it('cycles dark → system on click', () => {
        withTheme('dark');
        render(<ThemeToggle />);
        fireEvent.click(screen.getByRole('button'));
        expect(update).toHaveBeenCalledWith({ chrome: { theme: 'system' } });
    });

    it('cycles system → light on click', () => {
        withTheme('system');
        render(<ThemeToggle />);
        fireEvent.click(screen.getByRole('button'));
        expect(update).toHaveBeenCalledWith({ chrome: { theme: 'light' } });
    });
});
