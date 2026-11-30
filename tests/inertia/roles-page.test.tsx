import type * as Ui from '@cyberstudio-software-house/ui';
import type { ReactNode } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminRolesPage as AdminRoles } from '../../src/inertia/pages/roles.js';

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
const create = vi.fn();
const update = vi.fn();
const remove = vi.fn();

vi.mock('@abeon/sdk-ts/react', () => ({
    useAuth: () => ({
        hasPermission: (p: string) =>
            ['core.users.manage', 'cms.pages.read', 'cms.pages.write'].includes(p),
    }),
    useAdminRoles: () => ({
        roles: [
            {
                name: 'admin',
                label: 'Administrator',
                permissions: ['core.users.manage'],
                system: true,
            },
            { name: 'writer', label: 'Redakcja', permissions: ['cms.pages.read'], system: false },
        ],
        permissions: [
            { name: 'core.users.manage', label: 'Użytkownicy organizacji', service: 'core' },
            { name: 'cms.pages.read', label: 'CMS: podgląd stron', service: 'cms' },
            { name: 'cms.pages.write', label: 'CMS: edycja stron', service: 'cms' },
            { name: 'cms.pages.publish', label: 'CMS: publikacja', service: 'cms' },
        ],
        loading: false,
        create,
        update,
        remove,
    }),
}));

vi.mock('../../src/inertia/chrome.js', () => ({
    Chrome: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('@cyberstudio-software-house/ui', async (importOriginal) => ({
    ...(await importOriginal<typeof Ui>()),
    toast,
}));

describe('Admin/Roles', () => {
    beforeEach(() => {
        [create, update, remove, toast].forEach((m) => m.mockReset());
        create.mockResolvedValue(undefined);
        update.mockResolvedValue(undefined);
    });

    it('lists roles with what they grant and offers deletion only for custom ones', () => {
        render(<AdminRoles />);

        expect(screen.getByText('1 uprawnienie · CMS 1/3')).toHaveAttribute('title', 'CMS: podgląd stron');
        expect(screen.getByText('1 uprawnienie · Platforma 1/1')).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Więcej akcji' })).toHaveLength(1);
        expect(screen.getByText('systemowa')).toBeInTheDocument();
    });

    it('builds a role from the catalogue, grouped by application, without grants the editor lacks', async () => {
        render(<AdminRoles />);
        await userEvent.click(screen.getByRole('button', { name: 'Nowa rola' }));
        const form = screen.getByRole('form', { name: 'Nowa rola' });

        expect(within(form).getByText((_, el) => el?.tagName === 'LEGEND' && el.textContent === 'CMS (0/3)')).toBeInTheDocument();
        expect(within(form).getByRole('checkbox', { name: 'CMS: publikacja' })).toBeDisabled();

        await userEvent.type(within(form).getByLabelText('Nazwa'), 'Redaktor');
        await userEvent.type(within(form).getByLabelText('Identyfikator'), 'redaktor');
        await userEvent.click(within(form).getByRole('checkbox', { name: 'CMS: edycja stron' }));
        await userEvent.click(within(form).getByRole('button', { name: 'Zapisz' }));

        await waitFor(() =>
            expect(create).toHaveBeenCalledWith({
                name: 'redaktor',
                label: 'Redaktor',
                permissions: ['cms.pages.write'],
            }),
        );
    });

    it('edits an existing role by its name and shows the server refusal', async () => {
        update.mockRejectedValue({
            problem: { title: 'Cannot remove the last administrator', detail: 'Nobody left.' },
        });
        render(<AdminRoles />);
        await userEvent.click(screen.getAllByRole('button', { name: 'Edytuj' })[1]!);
        const form = screen.getByRole('form', { name: 'Edycja roli writer' });
        expect(within(form).getByLabelText('Identyfikator')).toBeDisabled();

        await userEvent.click(within(form).getByRole('checkbox', { name: 'CMS: edycja stron' }));
        await userEvent.click(within(form).getByRole('button', { name: 'Zapisz' }));

        await waitFor(() =>
            expect(update).toHaveBeenCalledWith('writer', {
                label: 'Redakcja',
                permissions: ['cms.pages.read', 'cms.pages.write'],
            }),
        );
        expect(toast).toHaveBeenCalledWith({
            title: 'Cannot remove the last administrator',
            description: 'Nobody left.',
        });
    });
});
