import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { Sidebar } from '../../src/inertia/sidebar.js';
import { groupMenuLabel } from '../../src/inertia/labels.js';

vi.mock('../../src/inertia/link.js', () => ({
    Link: ({ children, ...rest }: { href: string; children: ReactNode }) => (
        <a {...rest}>{children}</a>
    ),
}));

const groups = [
    { id: 'main', items: [{ id: 'pages', label: 'Strony', href: '/pages', iconName: 'FileText' }] },
    {
        id: 'connections',
        label: 'Połączenia',
        items: [{ id: 'keys', label: 'Klucze API', href: '/api-keys', iconName: 'Tag' }],
    },
    {
        id: 'ai',
        label: 'AI',
        items: [
            {
                id: 'usage',
                label: 'Zużycie AI',
                href: '/ai-usage',
                iconName: 'BarChart3',
                isActive: true,
            },
        ],
    },
];

const noop = () => undefined;
const props = {
    pinned: [],
    sections: [],
    collapsed: false,
    onCollapsedChange: noop,
    mobileOpen: false,
    onMobileOpenChange: noop,
    isPinned: () => false,
    onPin: noop,
    onUnpin: noop,
    onUnpinPinned: noop,
    onArrange: noop,
    onAddSection: noop,
    onRenameSection: noop,
    onRemoveSection: noop,
};

describe('Sidebar groups', () => {
    it('folds a labelled group but keeps the one with the current page open', () => {
        const toggle = vi.fn();
        render(
            <Sidebar
                {...props}
                navGroups={groups as never}
                closedGroups={['connections', 'ai']}
                onGroupToggle={toggle}
            />,
        );

        expect(screen.queryByText('Klucze API')).not.toBeInTheDocument();
        expect(screen.getByText('Zużycie AI')).toBeInTheDocument();
        expect(screen.getByText('Strony')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Połączenia/ }));
        expect(toggle).toHaveBeenCalledWith('connections');
    });

    const defaultFolded = groups.map((group) => ({ ...group, collapsed: group.id !== 'main' }));

    it('folds a group marked collapsed when the user has no stored choice', () => {
        render(<Sidebar {...props} navGroups={defaultFolded as never} onGroupToggle={noop} />);

        expect(screen.queryByText('Klucze API')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Połączenia/ })).toHaveAttribute(
            'aria-expanded',
            'false',
        );
    });

    it('lets the user choice win over the default fold', () => {
        render(
            <Sidebar
                {...props}
                navGroups={defaultFolded as never}
                openedGroups={['connections']}
                onGroupToggle={noop}
            />,
        );

        expect(screen.getByText('Klucze API')).toBeInTheDocument();
    });

    it('opens a default folded group holding the current page', () => {
        render(<Sidebar {...props} navGroups={defaultFolded as never} onGroupToggle={noop} />);

        expect(screen.getByText('Zużycie AI')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /^AI/ })).toHaveAttribute(
            'aria-expanded',
            'true',
        );
    });
});

const pin = {
    id: 'pin-1',
    itemId: 'pages',
    label: 'Oferta',
    href: '/pages/oferta',
    icon: 'FileText',
    sectionId: 'default',
    order: 0,
    target: { kind: 'local' },
};
const pinSections = [{ id: 'default', label: 'Przypięte', order: 0 }];
const withIcons = groups.map((group) =>
    group.label ? { ...group, iconName: group.id === 'ai' ? 'BarChart3' : 'Zap' } : group,
);

describe('Sidebar order and rail', () => {
    it('puts the pins above the labelled groups', () => {
        render(
            <Sidebar
                {...props}
                pinned={[pin] as never}
                sections={pinSections}
                navGroups={groups as never}
                onGroupToggle={noop}
            />,
        );

        const pinLink = screen.getByRole('link', { name: /Oferta/ });
        const firstHeader = screen.getByRole('button', { name: /Połączenia/ });
        expect(
            pinLink.compareDocumentPosition(firstHeader) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        expect(
            screen.getByRole('link', { name: 'Strony' }).compareDocumentPosition(pinLink) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('keeps a group folded on the desktop folded in the rail, behind its group icon', async () => {
        render(
            <Sidebar
                {...props}
                collapsed
                navGroups={withIcons as never}
                closedGroups={['connections']}
                onGroupToggle={noop}
            />,
        );

        expect(screen.queryByRole('link', { name: 'Klucze API' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Zużycie AI' })).toBeInTheDocument();

        const trigger = screen.getByRole('button', { name: 'Połączenia · 1 pozycja' });
        expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
        await userEvent.click(trigger);
        expect(await screen.findByRole('menuitem', { name: 'Klucze API' })).toBeInTheDocument();

        await userEvent.keyboard('{Escape}');
        expect(screen.queryByRole('menuitem', { name: 'Klucze API' })).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();
    });

    it('marks the group icon when the current page sits in a folded group', () => {
        render(
            <Sidebar
                {...props}
                collapsed
                navGroups={withIcons as never}
                closedGroups={['ai']}
                onGroupToggle={noop}
            />,
        );

        expect(screen.queryByRole('link', { name: 'Zużycie AI' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'AI · 1 pozycja' }).className).toContain(
            'bg-sidebar-accent',
        );
    });

    it('falls back to item icons when a folded group has no icon', () => {
        render(
            <Sidebar
                {...props}
                collapsed
                navGroups={groups as never}
                closedGroups={['connections']}
                onGroupToggle={noop}
            />,
        );

        expect(screen.getByRole('link', { name: 'Klucze API' })).toBeInTheDocument();
    });
});

describe('groupMenuLabel', () => {
    it('names the group with a Polish count of its items', () => {
        expect(groupMenuLabel('Integracje', 1)).toBe('Integracje · 1 pozycja');
        expect(groupMenuLabel('Integracje', 3)).toBe('Integracje · 3 pozycje');
        expect(groupMenuLabel('Integracje', 5)).toBe('Integracje · 5 pozycji');
        expect(groupMenuLabel('Integracje', 12)).toBe('Integracje · 12 pozycji');
        expect(groupMenuLabel('Integracje', 22)).toBe('Integracje · 22 pozycje');
    });
});

describe('Sidebar on a phone', () => {
    it('draws the logo wide in the sheet even when the desktop sidebar is collapsed', () => {
        const logo = vi.fn((narrow: boolean) => <span>{narrow ? 'narrow' : 'wide'}</span>);
        render(<Sidebar {...props} collapsed mobileOpen navGroups={groups as never} logo={logo} />);

        expect(logo).toHaveBeenCalledWith(true);
        expect(logo).toHaveBeenCalledWith(false);
        expect(screen.getByText('wide')).toBeInTheDocument();
    });
});
