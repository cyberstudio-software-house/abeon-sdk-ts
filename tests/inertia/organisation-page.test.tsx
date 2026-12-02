import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AdminOrganisationPage as AdminOrganisation } from '../../src/inertia/pages/organisation.js';

const get = vi.fn(async () => ({
    data: { id: 3, name: 'Veno-Med', slug: 'veno-med', logo_url: null, accent: null },
}));
const patch = vi.fn(async () => ({ data: {} }));
const refresh = vi.fn(async () => undefined);

vi.mock('@abeon/sdk-ts/react', () => ({
    useApi: () => ({ get, patch }),
    useTenant: () => ({ refresh }),
}));
vi.mock('../../src/inertia/chrome.js', () => ({
    Chrome: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

describe('Admin/Organisation', () => {
    it('saves the chosen accent for the whole organisation and refreshes the tenant', async () => {
        render(<AdminOrganisation />);

        expect(await screen.findByDisplayValue('Veno-Med')).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Granat + turkus' })).toHaveAttribute(
            'aria-checked',
            'true',
        );

        fireEvent.click(screen.getByRole('radio', { name: 'Grafit + turkus' }));
        fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));

        await waitFor(() =>
            expect(patch).toHaveBeenCalledWith('/api/v1/auth/admin/organisation', {
                name: 'Veno-Med',
                logo_url: null,
                accent: 'graphite',
            }),
        );
        expect(refresh).toHaveBeenCalled();
    });
});
