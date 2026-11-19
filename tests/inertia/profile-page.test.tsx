import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProfilePage as Profile } from '../../src/inertia/pages/profile.js';

let currentTenant: { id: number; name: string; slug: string } | null = null;

vi.mock('@abeon/sdk-ts/react', () => ({
    useAuth: () => ({
        user: {
            id: '1',
            email: 'admin@abeon.dev',
            name: 'Dev Admin',
            roles: ['owner'],
            permissions: ['boilerplate.app.open'],
            org_id: 1,
        },
    }),
    useTenant: () => ({ currentTenant }),
}));

vi.mock('../../src/inertia/chrome.js', () => ({
    Chrome: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

describe('Profile', () => {
    beforeEach(() => {
        currentTenant = null;
    });

    it('names the organisation once the tenant is known', () => {
        currentTenant = { id: 1, name: 'Acme Sp. z o.o.', slug: 'acme' };

        render(<Profile />);

        expect(screen.getByText('Acme Sp. z o.o.')).toBeInTheDocument();
        expect(screen.queryByText('#1')).not.toBeInTheDocument();
    });

    it('shows the organisation id while the tenant is loading', () => {
        render(<Profile />);

        expect(screen.getByText('#1')).toBeInTheDocument();
    });

    it('offers no link to a place where the account cannot be managed', () => {
        render(<Profile />);

        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(screen.queryByText(/Manage in Auth/)).not.toBeInTheDocument();
    });
});
