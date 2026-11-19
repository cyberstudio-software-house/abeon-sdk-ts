import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WrongOrganisationPage as WrongOrganisation } from '../../src/inertia/pages/wrong-organisation.js';

const tenants = [
    { id: 1, name: 'Acme Sp. z o.o.', current: false },
    { id: 3, name: 'Veno-Med', current: true },
];

function respond(handlers: Record<string, () => Response>) {
    const fetchMock = vi.fn((url: string) => Promise.resolve(handlers[url]!()));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('WrongOrganisation', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('names both organisations and switches to the one this app serves', async () => {
        const reload = vi.fn();
        vi.stubGlobal('location', { ...window.location, reload });
        const fetchMock = respond({
            '/api/v1/auth/tenants': () => json({ data: tenants }),
            '/api/v1/auth/tenant': () => json({ data: {} }),
        });

        render(<WrongOrganisation organisationId={1} />);

        expect(
            await screen.findByRole('heading', {
                name: 'Ta aplikacja należy do organizacji Acme Sp. z o.o.',
            }),
        ).toBeInTheDocument();
        expect(screen.getByText(/Pracujesz teraz w organizacji Veno-Med/)).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Przełącz na Acme Sp. z o.o.' }));

        expect(fetchMock).toHaveBeenCalledWith(
            '/api/v1/auth/tenant',
            expect.objectContaining({ method: 'POST', body: JSON.stringify({ org_id: 1 }) }),
        );
        expect(reload).toHaveBeenCalled();
    });

    it('offers no switch to someone outside the organisation', async () => {
        respond({ '/api/v1/auth/tenants': () => json({ data: tenants }) });

        render(<WrongOrganisation organisationId={2} />);

        expect(
            await screen.findByText(/poproś administratora tamtej organizacji o zaproszenie/),
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Przełącz na/ })).not.toBeInTheDocument();
    });

    it('says so when the organisation list cannot be read', async () => {
        respond({ '/api/v1/auth/tenants': () => json({}, 500) });

        render(<WrongOrganisation organisationId={1} />);

        expect(
            await screen.findByText(/Nie udało się sprawdzić Twoich organizacji/),
        ).toBeInTheDocument();
    });
});
