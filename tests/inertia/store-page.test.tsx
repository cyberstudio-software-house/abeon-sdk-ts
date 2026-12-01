import type * as Ui from '@cyberstudio-software-house/ui';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StorePage } from '../../src/inertia/pages/store.js';

const { toast, toastError } = vi.hoisted(() => ({ toast: vi.fn(), toastError: vi.fn() }));
const setEnabled = vi.fn();

vi.mock('@abeon/sdk-ts/react', () => ({
    useStore: () => ({
        catalog: [
            { name: 'cms', label: 'CMS', icon: 'file-text', category: 'Treści', enabled: true },
            { name: 'crm', label: 'CRM', icon: 'users', category: 'Sprzedaż', enabled: false },
        ],
        loading: false,
        error: null,
        setEnabled,
    }),
    useTenant: () => ({ currentTenant: { id: 3, name: 'Veno-Med' } }),
}));

vi.mock('../../src/inertia/chrome.js', () => ({
    Chrome: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('@cyberstudio-software-house/ui', async (importOriginal) => ({
    ...(await importOriginal<typeof Ui>()),
    toast,
    toastError,
}));

describe('Store', () => {
    beforeEach(() => {
        [setEnabled, toast, toastError].forEach((m) => m.mockReset());
        setEnabled.mockResolvedValue(undefined);
    });

    it('enables an application straight away', async () => {
        render(<StorePage />);
        await userEvent.click(screen.getByRole('button', { name: 'Włącz' }));

        await waitFor(() => expect(setEnabled).toHaveBeenCalledWith('crm', true));
        expect(toast).toHaveBeenCalledWith({
            title: 'Włączono aplikację CRM',
            description: 'Veno-Med',
        });
    });

    it('asks before disabling and says what happens to the data', async () => {
        render(<StorePage />);
        await userEvent.click(screen.getByRole('button', { name: 'Wyłącz' }));

        expect(setEnabled).not.toHaveBeenCalled();
        expect(
            screen.getByText(
                'Aplikacja zniknie z przełącznika wszystkich osób w organizacji. Dane zostają.',
            ),
        ).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Wyłącz aplikację' }));

        await waitFor(() => expect(setEnabled).toHaveBeenCalledWith('cms', false));
    });

    it('reports a failure as an error', async () => {
        setEnabled.mockRejectedValue(new Error('500'));
        render(<StorePage />);
        await userEvent.click(screen.getByRole('button', { name: 'Włącz' }));

        await waitFor(() =>
            expect(toastError).toHaveBeenCalledWith(
                'Nie włączono aplikacji CRM',
                'Spróbuj ponownie za chwilę.',
            ),
        );
    });
});
