import type * as Inertia from '@inertiajs/react';
import type * as Ui from '@cyberstudio-software-house/ui';
import type React from 'react';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { setBasePath } from '../../src/inertia/base-path.js';
import { Chrome, ChromeProvider } from '../../src/inertia/chrome.js';
import { navItem } from '../../src/inertia/nav.js';
import type { PinnedItem } from '../../src/types/preferences.js';
import { useCommandShortcuts } from '@abeon/sdk-ts/react';

let topbarProps: Record<string, unknown> = {};

vi.mock('@cyberstudio-software-house/ui', async (importOriginal) => {
    const ui = await importOriginal<typeof Ui>();
    return {
        ...ui,
        Topbar: (props: React.ComponentProps<typeof ui.Topbar>) => {
            topbarProps = props as unknown as Record<string, unknown>;
            return ui.Topbar(props);
        },
    };
});

let pinned: PinnedItem[] = [];
let preferences: Record<string, unknown> = { version: 1, chrome: { nextUi: false } };
const update = vi.fn();

const user = {
    id: '1',
    email: 'ala@abeon.dev',
    name: 'Ala Nowak',
    roles: [],
    permissions: [],
    org_id: 1,
};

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
    useAuth: () => ({ user, hasPermission: (p: string) => p === 'cms.pages.read' }),
    useApps: () => ({ apps: [], error: null, refresh: vi.fn() }),
    useApi: () => ({ post: vi.fn(async () => undefined) }),
    usePreferences: () => ({
        preferences,
        update,
        saving: false,
    }),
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
    useTenant: () => ({ tenants: [], currentTenant: null }),
    usePinnedItems: () => ({ pinned, sections: [], busy: false, savePins: vi.fn() }),
    buildPinnedCommands: () => [],
    buildNavCommands: () => [],
    buildAppCommands: () => [],
}));

describe('Chrome', () => {
    it('links the profile and preferences under the application base path', async () => {
        setBasePath('/cms');
        try {
            render(
                <ChromeProvider navGroups={[]}>
                    <Chrome>
                        <p>Treść</p>
                    </Chrome>
                </ChromeProvider>,
            );
            await userEvent.click(screen.getByRole('button', { name: /^AN$|Menu użytkownika/ }));

            expect(await screen.findByRole('menuitem', { name: 'Profil' })).toHaveAttribute(
                'href',
                '/cms/profile',
            );
            expect(screen.getByRole('menuitem', { name: 'Moje preferencje' })).toHaveAttribute(
                'href',
                '/cms/settings',
            );
        } finally {
            setBasePath('');
        }
    });

    it('shows the configured navigation the user may open, and the app’s own sidebar extra', () => {
        render(
            <ChromeProvider
                navGroups={[
                    {
                        id: 'main',
                        items: [
                            navItem('pages', 'Strony', '/pages', 'FileText'),
                            navItem('store', 'Sklep z aplikacjami', '/store', 'ShoppingCart'),
                        ],
                    },
                ]}
                navPermissions={{ pages: 'cms.pages.read', store: 'core.apps.manage' }}
                sidebarExtra={(collapsed) => (
                    <span>{collapsed ? 'zwinięte' : 'Serwis: Główny'}</span>
                )}
            >
                <Chrome>
                    <p>Treść</p>
                </Chrome>
            </ChromeProvider>,
        );

        expect(screen.getByText('Treść')).toBeInTheDocument();
        expect(screen.getAllByRole('link', { name: 'Strony' })[0]).toHaveAttribute(
            'aria-current',
            'page',
        );
        expect(screen.queryByText('Sklep z aplikacjami')).not.toBeInTheDocument();
        expect(screen.getAllByText('Serwis: Główny').length).toBeGreaterThan(0);
    });

    it('hides a pinned shortcut to a screen the role may no longer open', () => {
        pinned = [
            {
                id: 'cms.pages',
                app: 'cms',
                label: 'Moje strony',
                href: '/pages',
                iconName: 'FileText',
                sectionId: 'default',
                order: 0,
            },
            {
                id: 'cms.menus',
                app: 'cms',
                label: 'Moje menu',
                href: '/menus/3/pl/edit',
                iconName: 'Kanban',
                sectionId: 'default',
                order: 1,
            },
        ];

        render(
            <ChromeProvider
                navGroups={[
                    {
                        id: 'main',
                        items: [
                            navItem('pages', 'Strony', '/pages', 'FileText'),
                            navItem('menus', 'Menu', '/menus', 'Kanban'),
                        ],
                    },
                ]}
                navPermissions={{ pages: 'cms.pages.read', menus: 'cms.menus.write' }}
            >
                <Chrome>
                    <p>Treść</p>
                </Chrome>
            </ChromeProvider>,
        );

        expect(screen.getAllByText('Moje strony').length).toBeGreaterThan(0);
        expect(screen.queryByText('Moje menu')).not.toBeInTheDocument();
        expect(screen.queryByText('Menu')).not.toBeInTheDocument();
        pinned = [];
    });

    it('remembers opening a group that is folded by default', async () => {
        render(
            <ChromeProvider
                navGroups={[
                    {
                        id: 'more',
                        label: 'Więcej',
                        collapsed: true,
                        items: [navItem('menus', 'Menu', '/menus', 'Kanban')],
                    },
                ]}
                navPermissions={{}}
            >
                <Chrome>
                    <p>Treść</p>
                </Chrome>
            </ChromeProvider>,
        );

        expect(screen.queryByText('Menu')).not.toBeInTheDocument();
        await userEvent.click(screen.getAllByRole('button', { name: /Więcej/ })[0]!);

        expect(update).toHaveBeenCalledWith({
            sidebarGroups: { cms: [] },
            sidebarOpenGroups: { cms: ['more'] },
        });
    });

    it('keeps a default folded group open once the user opened it', () => {
        preferences = { version: 1, chrome: { nextUi: false }, sidebarOpenGroups: { cms: ['more'] } };
        render(
            <ChromeProvider
                navGroups={[
                    {
                        id: 'more',
                        label: 'Więcej',
                        collapsed: true,
                        items: [navItem('menus', 'Menu', '/menus', 'Kanban')],
                    },
                ]}
            >
                <Chrome>
                    <p>Treść</p>
                </Chrome>
            </ChromeProvider>,
        );

        expect(screen.getAllByText('Menu').length).toBeGreaterThan(0);
        preferences = { version: 1, chrome: { nextUi: false } };
    });

    function renderChrome() {
        return render(
            <ChromeProvider navGroups={[]}>
                <Chrome>
                    <p>Treść</p>
                </Chrome>
            </ChromeProvider>,
        );
    }

    it('opens the command palette from the topbar search', () => {
        renderChrome();
        const opened = vi.fn();
        window.addEventListener('abeon:command-palette-open', opened);

        act(() => (topbarProps.onSearchOpen as () => void)());

        expect(opened).toHaveBeenCalledTimes(1);
        window.removeEventListener('abeon:command-palette-open', opened);
    });

    it('turns single-key shortcuts off when the user switched them off', () => {
        preferences = { version: 1, chrome: { shortcuts: false, nextUi: false } };
        try {
            renderChrome();
            expect(vi.mocked(useCommandShortcuts)).toHaveBeenLastCalledWith([], false);
        } finally {
            preferences = { version: 1, chrome: { nextUi: false } };
        }
        renderChrome();
        expect(vi.mocked(useCommandShortcuts)).toHaveBeenLastCalledWith([], true);
    });

    it('closes the phone menu after a navigation', () => {
        renderChrome();
        act(() => (topbarProps.onMenuOpen as () => void)());
        expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument();

        act(() => {
            document.dispatchEvent(new CustomEvent('inertia:navigate', { detail: { page: {} } }));
        });

        expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
    });
});
