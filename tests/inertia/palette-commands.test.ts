import { describe, expect, it, vi } from 'vitest';
import type { AppDescriptor } from '@abeon/sdk-ts';
import type { ResolvedPin } from '@abeon/sdk-ts/client';
import type { Command } from '@abeon/sdk-ts/react';
import { buildChromeCommands, toPaletteCommand } from '../../src/inertia/palette-commands.js';

const pins: ResolvedPin[] = [
    {
        id: 'boilerplate.home',
        app: 'boilerplate',
        label: 'Boilerplate Home',
        href: '/',
        iconName: 'Check',
        sectionId: 'default',
        order: 0,
        target: { kind: 'visit', href: '/' },
    },
    {
        id: 'crm.deals',
        app: 'crm',
        label: 'Deals',
        href: '/deals',
        iconName: 'Briefcase',
        sectionId: 'default',
        order: 1,
        target: { kind: 'assign', href: '/crm/deals' },
    },
];

const apps: AppDescriptor[] = [
    {
        name: 'crm',
        label: 'CRM',
        path: '/crm',
        icon: 'users',
        version: null,
        permissions: [],
        category: null,
        order: null,
        mode: null,
        fullscreen: null,
        enabled: true,
    },
];

function targets() {
    return { visit: vi.fn(), assign: vi.fn() };
}

describe('buildChromeCommands', () => {
    it('orders the groups pins, navigation, applications', () => {
        const commands = buildChromeCommands(
            { pins, navItems: [{ id: 'settings', label: 'Settings', href: '/settings' }], apps },
            targets(),
        );

        expect(commands.map((c) => c.id)).toEqual([
            'pin.boilerplate.home',
            'pin.crm.deals',
            'nav.settings',
            'app.crm',
        ]);
        expect([...new Set(commands.map((c) => c.group))]).toEqual([
            'Przypięte',
            'Nawigacja',
            'Aplikacje',
        ]);
    });

    it('adds settings, theme and organisation commands after the applications', () => {
        const setTheme = vi.fn();
        const switchOrganisation = vi.fn();
        const visit = vi.fn();
        const commands = buildChromeCommands(
            {
                pins: [],
                navItems: [],
                apps: [],
                organisations: [
                    { id: 1, name: 'Acme', current: true },
                    { id: 3, name: 'Veno-Med', current: false },
                ],
            },
            { visit, assign: vi.fn(), setTheme, switchOrganisation },
        );

        expect(commands.map((c) => c.id)).toEqual([
            'chrome.settings',
            'chrome.theme.light',
            'chrome.theme.dark',
            'chrome.theme.system',
            'chrome.organisation.3',
        ]);
        const close = vi.fn();
        commands.find((c) => c.id === 'chrome.theme.dark')?.run?.({ close });
        commands.find((c) => c.id === 'chrome.organisation.3')?.run?.({ close });
        commands.find((c) => c.id === 'chrome.settings')?.run?.({ close });
        expect(setTheme).toHaveBeenCalledWith('dark');
        expect(switchOrganisation).toHaveBeenCalledWith(3, 'Veno-Med');
        expect(visit).toHaveBeenCalledWith('/settings');
        expect(close).toHaveBeenCalledTimes(3);
    });

    it('visits an in-app pin and fully navigates to a pin in another application', () => {
        const t = targets();
        const [home, deals] = buildChromeCommands({ pins, navItems: [], apps: [] }, t);

        home?.run?.({ close: vi.fn() });
        deals?.run?.({ close: vi.fn() });

        expect(t.visit).toHaveBeenCalledWith('/');
        expect(t.assign).toHaveBeenCalledWith('/crm/deals');
    });

    it('opens an application with a full navigation, not an in-app visit', () => {
        const t = targets();
        const [crm] = buildChromeCommands({ pins: [], navItems: [], apps }, t);

        crm?.run?.({ close: vi.fn() });

        expect(t.assign).toHaveBeenCalledWith('/crm');
        expect(t.visit).not.toHaveBeenCalled();
    });
});

describe('pin subtitles', () => {
    it('shows the owning application under a pin of another app', () => {
        const captioned = { ...pins[1]!, caption: 'CRM' };
        const commands = buildChromeCommands(
            { pins: [captioned], navItems: [], apps: [] },
            targets(),
        );
        expect(commands[0]?.subtitle).toBe('CRM');
    });
});

describe('toPaletteCommand', () => {
    it('turns an icon name into a component the palette can render', () => {
        const command: Command = { id: 'pin.home', title: 'Home', icon: 'Check', run: vi.fn() };

        const icon = toPaletteCommand(command, vi.fn()).icon;

        expect(icon).not.toBeNull();
        expect(typeof icon).not.toBe('string');
    });

    it('leaves a command without an icon without one', () => {
        expect(
            toPaletteCommand({ id: 'nav.home', title: 'Home', run: vi.fn() }, vi.fn()).icon,
        ).toBeNull();
    });

    it('gives the command a context that closes the palette', () => {
        const close = vi.fn();
        const run = vi.fn((ctx: { close: () => void }) => ctx.close());

        toPaletteCommand({ id: 'nav.home', title: 'Home', run }, close).run?.();

        expect(close).toHaveBeenCalledOnce();
    });
});

describe('buildChromeCommands recents', () => {
    it('lists recents first under „Ostatnie” and follows their target', () => {
        const t = targets();
        const commands = buildChromeCommands(
            {
                pins: [],
                navItems: [{ id: 'pages', label: 'Strony', href: '/pages', shortcut: 'g p' }],
                apps: [],
                recents: [
                    {
                        id: 'cms.page.1',
                        title: 'O nas',
                        ts: 1,
                        app: 'cms',
                        href: '/pages/1',
                        target: { kind: 'visit', href: '/pages/1' },
                    },
                    {
                        id: 'crm.contact.2',
                        title: 'Acme',
                        ts: 1,
                        app: 'crm',
                        href: '/contacts/2',
                        target: { kind: 'assign', href: '/crm/contacts/2' },
                    },
                ],
            },
            t,
        );

        expect(commands.slice(0, 2).map((c) => [c.group, c.title])).toEqual([
            ['Ostatnie', 'O nas'],
            ['Ostatnie', 'Acme'],
        ]);
        expect(commands.find((c) => c.id === 'nav.pages')?.shortcut).toBe('g p');
        commands[0]?.run?.({ close: vi.fn() });
        commands[1]?.run?.({ close: vi.fn() });
        expect(t.visit).toHaveBeenCalledWith('/pages/1');
        expect(t.assign).toHaveBeenCalledWith('/crm/contacts/2');
    });
});
