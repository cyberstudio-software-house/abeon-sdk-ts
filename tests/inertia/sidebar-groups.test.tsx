import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Sidebar } from '../../src/inertia/sidebar.js';

vi.mock('../../src/inertia/link.js', () => ({
    Link: ({ href, children }: { href: string; children: ReactNode }) => (
        <a href={href}>{children}</a>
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
