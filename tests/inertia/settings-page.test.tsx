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
        fireEvent.click(screen.getByRole('radio', { name: 'Las + mięta' }));
        expect(update).toHaveBeenCalledWith({ chrome: { accent: 'emerald' } });
    });

    it('clears the user’s profile to follow the organisation', () => {
        render(<Settings />);
        expect(screen.getByRole('radiogroup', { name: 'Profil motywu' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('radio', { name: 'Jak organizacja' }));
        expect(update).toHaveBeenCalledWith({ chrome: { accent: null } });
    });
});
