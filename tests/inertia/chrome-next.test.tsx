import type * as Inertia from '@inertiajs/react';
import type React from 'react';
import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { Chrome, ChromeProvider, useChromeHeader } from '../../src/inertia/chrome.js';
import { navItem } from '../../src/inertia/nav.js';
import { PageHeader } from '../../src/inertia/page-header.js';

let preferences: Record<string, unknown> = { version: 1, chrome: { nextUi: true } };
const update = vi.fn();

const user = {
    id: '1',
    email: 'anna@abeon.dev',
    name: 'Anna Nowak',
    roles: ['editor'],
    permissions: [],
    org_id: 3,
};

const tenant = { id: 3, name: 'Veno-Med', slug: 'veno-med', host: 'veno-med.pl', current: true };

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof Inertia>()),
    Head: () => null,
    Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
        <a href={href} {...props}>
            {children}
        </a>
    ),
    usePage: () => ({ url: '/pages', props: { abeon: { loginUrl: '/login', platformUrl: null } } }),
}));

vi.mock('@abeon/sdk-ts/react', () => ({
    useAuth: () => ({ user, hasPermission: () => true }),
    useApps: () => ({
        apps: [{ name: 'cms', label: 'CMS' }],
        error: null,
        refresh: vi.fn(),
    }),
    useApi: () => ({ post: vi.fn(async () => undefined) }),
    usePreferences: () => ({ preferences, update, saving: false }),
    useNotifications: () => ({
        notifications: [],
        unreadCount: 0,
        markAsRead: vi.fn(),
        markAllAsRead: vi.fn(),
    }),
    useCurrentApp: () => 'cms',
    useRegisterCommands: vi.fn(),
    useCommandRegistry: () => ({ commands: [], version: 0 }),
    useCommandShortcuts: vi.fn(),
    useTenant: () => ({
        tenants: [tenant],
        currentTenant: tenant,
        canSwitch: true,
        switching: false,
        switchTenant: vi.fn(),
    }),
    usePinnedItems: () => ({ pinned: [], sections: [], busy: false, savePins: vi.fn() }),
    buildPinnedCommands: () => [],
    buildNavCommands: () => [],
    buildAppCommands: () => [],
}));

const navGroups = [
    {
        id: 'main',
        items: [
            navItem('home', 'Pulpit', '/', 'Home'),
            {
                ...navItem('inbox', 'Do zrobienia', '/inbox', 'Inbox'),
                badge: 4,
                badgeHighlight: true,
            },
        ],
    },
    {
        id: 'content',
        label: 'Treści',
        color: 'hsl(var(--chart-2))',
        items: [{ ...navItem('pages', 'Strony', '/pages', 'FileText'), badge: 42 }],
    },
    { id: 'ai', label: 'AI', items: [navItem('ai', 'Asystent', '/ai', 'Sparkles')] },
];

function PageWithHeader() {
    useChromeHeader({
        breadcrumbs: [{ label: 'Treści', href: '/pages' }, { label: 'Strony' }],
        actions: <button type="button">Nowa strona</button>,
    });

    return (
        <Chrome>
            <p>Treść</p>
        </Chrome>
    );
}

function renderShell(page: React.ReactNode = <PageWithHeader />) {
    return render(<ChromeProvider navGroups={navGroups}>{page}</ChromeProvider>);
}

const desktopSidebar = () => document.querySelector('aside') as HTMLElement;

describe('Chrome with the new look', () => {
    afterEach(() => {
        preferences = { version: 1, chrome: { nextUi: true } };
    });

    it('shows the organisation block, search and the signed-in user in the sidebar', () => {
        renderShell();
        const sidebar = within(desktopSidebar());

        const org = sidebar.getByTestId('tenant-switcher');
        expect(org).toHaveTextContent('Veno-Med');
        expect(org).toHaveTextContent('CMS · veno-med.pl');
        expect(sidebar.getByRole('button', { name: /Szukaj/ })).toBeInTheDocument();
        const footer = sidebar.getByTestId('sidebar-user');
        expect(footer).toHaveTextContent('Anna Nowak');
        expect(footer).toHaveTextContent('Redaktor');
    });

    it('draws group colours and right-aligned counts, highlighting to-do counts', () => {
        renderShell();
        const sidebar = within(desktopSidebar());

        expect(sidebar.getByTestId('nav-group-color-content')).toHaveStyle({
            backgroundColor: 'hsl(var(--chart-2))',
        });
        expect(sidebar.getByTestId('nav-group-color-ai').style.backgroundColor).toBe(
            'hsl(var(--chart-2))',
        );
        expect(sidebar.getByTestId('nav-badge-pages')).toHaveTextContent('42');
        expect(sidebar.getByTestId('nav-badge-pages').className).toContain('tabular-nums');
        expect(sidebar.getByTestId('nav-badge-inbox').className).toContain('bg-sidebar-primary/15');
        expect(sidebar.getByRole('link', { name: /Strony/ })).toHaveAttribute(
            'aria-current',
            'page',
        );
    });

    it('puts the page breadcrumbs, actions, apps and theme in the top bar instead of search', () => {
        renderShell();
        const topbar = within(screen.getByTestId('next-topbar'));

        expect(topbar.getByRole('link', { name: 'Treści' })).toHaveAttribute('href', '/pages');
        expect(topbar.getByText('Strony')).toHaveAttribute('aria-current', 'page');
        expect(topbar.getByRole('button', { name: 'Nowa strona' })).toBeInTheDocument();
        expect(topbar.getByRole('button', { name: /Powiadomienia/ })).toBeInTheDocument();
        expect(topbar.getByRole('button', { name: /Przełącz aplikację/ })).toBeInTheDocument();
        expect(topbar.getByRole('button', { name: /Motyw:/ })).toBeInTheDocument();
        expect(topbar.queryByText(/Szukaj/)).not.toBeInTheDocument();
    });

    it('picks the theme from the user menu', async () => {
        update.mockClear();
        renderShell();

        await userEvent.click(within(desktopSidebar()).getByTestId('sidebar-user'));
        await userEvent.click(await screen.findByRole('menuitemradio', { name: /Ciemny/ }));

        expect(update).toHaveBeenCalledWith({ chrome: { theme: 'dark' } });
    });

    it('derives breadcrumbs from the menu and lifts page actions into the top bar', async () => {
        const wide = vi.spyOn(window, 'matchMedia').mockImplementation(
            (query: string) =>
                ({
                    matches: true,
                    media: query,
                    addEventListener: vi.fn(),
                    removeEventListener: vi.fn(),
                }) as unknown as MediaQueryList,
        );
        renderShell(
            <Chrome>
                <PageHeader title="Edycja strony" actions={<button type="button">Zapisz</button>} />
            </Chrome>,
        );
        const topbar = within(screen.getByTestId('next-topbar'));

        expect(topbar.getByText('Treści')).toBeInTheDocument();
        expect(await topbar.findByRole('link', { name: 'Strony' })).toHaveAttribute(
            'href',
            '/pages',
        );
        expect(topbar.getByText('Edycja strony')).toHaveAttribute('aria-current', 'page');
        expect(await topbar.findByRole('button', { name: 'Zapisz' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Zapisz' })).toHaveLength(1);
        wide.mockRestore();
    });

    it('takes breadcrumbs passed to Chrome directly', () => {
        renderShell(
            <Chrome breadcrumbs={[{ label: 'Ustawienia' }]}>
                <p>Treść</p>
            </Chrome>,
        );

        expect(
            within(screen.getByTestId('next-topbar')).getByText('Ustawienia'),
        ).toBeInTheDocument();
    });

    it('opens the command palette from the sidebar search', async () => {
        renderShell();
        const opened = vi.fn();
        window.addEventListener('abeon:command-palette-open', opened);

        await userEvent.click(within(desktopSidebar()).getByRole('button', { name: /Szukaj/ }));

        expect(opened).toHaveBeenCalledTimes(1);
        window.removeEventListener('abeon:command-palette-open', opened);
    });

    it('is on when the user never chose', () => {
        preferences = { version: 1, chrome: {} };
        renderShell();

        expect(screen.getByTestId('next-topbar')).toBeInTheDocument();
    });

    it('keeps the old shell when the switch is off', () => {
        preferences = { version: 1, chrome: { nextUi: false } };
        renderShell();

        expect(screen.queryByTestId('next-topbar')).not.toBeInTheDocument();
        expect(screen.queryByTestId('sidebar-user')).not.toBeInTheDocument();
        expect(screen.queryByTestId('nav-badge-pages')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Przełącz aplikację/ })).toBeInTheDocument();
        expect(screen.queryByText('Nowa strona')).not.toBeInTheDocument();
    });
});
