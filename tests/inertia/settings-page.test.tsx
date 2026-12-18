import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SettingsPage as Settings } from '../../src/inertia/pages/settings.js';

const update = vi.fn();
let chrome: Record<string, unknown> = {};

vi.mock('@abeon/sdk-ts/react', () => ({
    usePreferences: () => ({ preferences: { version: 1, chrome }, update, saving: false }),
    useApps: () => ({ apps: [] }),
}));

vi.mock('../../src/inertia/use-pin-actions.js', () => ({
    appLabel: () => '',
    usePinActions: () => ({ sections: [], pinned: [], unpin: vi.fn() }),
}));

vi.mock('../../src/inertia/chrome.js', () => ({
    Chrome: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

describe('Settings', () => {
    beforeEach(() => {
        update.mockReset().mockResolvedValue(undefined);
        chrome = { accent: 'violet' };
    });

    it('saves the picked theme profile as the user’s own', () => {
        render(<Settings />);
        fireEvent.click(screen.getByRole('radio', { name: 'Grafit + turkus' }));
        expect(update).toHaveBeenCalledWith({ chrome: { accent: 'graphite' } });
    });

    it('clears the user’s profile to follow the organisation', () => {
        render(<Settings />);
        expect(screen.getByRole('radiogroup', { name: 'Profil motywu' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('radio', { name: 'Jak organizacja' }));
        expect(update).toHaveBeenCalledWith({ chrome: { accent: null } });
    });
});

describe('Settings theme', () => {
    beforeEach(() => {
        update.mockReset().mockResolvedValue(undefined);
    });

    it('marks the stored theme in the segment and saves another one', () => {
        chrome = { theme: 'dark' };
        render(<Settings />);

        expect(screen.getByRole('radiogroup', { name: 'Motyw' })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Ciemny' })).toHaveAttribute(
            'aria-checked',
            'true',
        );
        fireEvent.click(screen.getByRole('radio', { name: 'Systemowy' }));
        expect(update).toHaveBeenCalledWith({ chrome: { theme: 'system' } });
    });

    it('treats a missing theme as system', () => {
        chrome = {};
        render(<Settings />);

        expect(screen.getByRole('radio', { name: 'Systemowy' })).toHaveAttribute(
            'aria-checked',
            'true',
        );
    });
});

describe('Settings shortcuts', () => {
    beforeEach(() => {
        update.mockReset().mockResolvedValue(undefined);
    });

    it('shows shortcuts on by default and saves switching them off', () => {
        chrome = {};
        render(<Settings />);

        const toggle = screen.getByRole('switch', { name: 'Skróty klawiszowe (np. g p)' });
        expect(toggle).toHaveAttribute('aria-checked', 'true');
        fireEvent.click(toggle);
        expect(update).toHaveBeenCalledWith({ chrome: { shortcuts: false } });
    });
});

describe('Settings new look', () => {
    beforeEach(() => {
        update.mockReset().mockResolvedValue(undefined);
    });

    it('switches the new look on and off', () => {
        chrome = {};
        const { unmount } = render(<Settings />);
        const toggle = screen.getByRole('switch', { name: 'Nowy wygląd (beta)' });
        expect(toggle).toHaveAttribute('aria-checked', 'false');
        expect(
            screen.getByText('Nowy układ pulpitu, list i edytora. Możesz wrócić w każdej chwili.'),
        ).toBeInTheDocument();
        fireEvent.click(toggle);
        expect(update).toHaveBeenCalledWith({ chrome: { nextUi: true } });
        unmount();

        chrome = { nextUi: true };
        render(<Settings />);
        fireEvent.click(screen.getByRole('switch', { name: 'Nowy wygląd (beta)' }));
        expect(update).toHaveBeenCalledWith({ chrome: { nextUi: false } });
    });
});
