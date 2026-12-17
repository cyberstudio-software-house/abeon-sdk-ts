import type { ReactNode } from 'react';
import { Link } from './link.js';
import { withBase } from './base-path.js';
import {
    NavItemActions,
    SidebarPinnedSections,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
    Sheet,
    SheetContent,
    SheetTitle,
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
    getIconByName,
    cn,
    type NavGroup,
    type NavItem,
    type PinItemPayload,
    type PinnedArrangement,
    type PinnedSection,
} from '@cyberstudio-software-house/ui';
import type { SidebarPin } from '@abeon/sdk-ts/client';
import { NAV_ITEM_LABELS, PINNED_SECTIONS_LABELS, groupMenuLabel } from './labels.js';
import { isGroupFolded } from './nav.js';

type SidebarGroup = Omit<NavGroup, 'items'> & {
    items: (NavItem & { iconName?: string })[];
    collapsed?: boolean;
    iconName?: string;
};

export interface SidebarProps {
    navGroups: SidebarGroup[];
    pinned: SidebarPin[];
    sections: PinnedSection[];
    collapsed: boolean;
    onCollapsedChange: (collapsed: boolean) => void;
    /** Labelled groups the user folded; a group holding the current page stays open. */
    closedGroups?: string[];
    openedGroups?: string[];
    onGroupToggle?: (groupId: string) => void;
    mobileOpen: boolean;
    onMobileOpenChange: (open: boolean) => void;
    /** A function gets whether this copy is drawn narrow: the phone sheet is always wide. */
    logo?: ReactNode | ((collapsed: boolean) => ReactNode);
    isPinned: (id: string) => boolean;
    onPin: (payload: PinItemPayload) => void;
    onUnpin: (id: string) => void;
    onUnpinPinned: (pinId: string) => void;
    onArrange: (arrangement: PinnedArrangement[]) => void;
    onAddSection: (label: string) => void;
    onRenameSection: (sectionId: string, label: string) => void;
    onRemoveSection: (sectionId: string) => void;
    className?: string;
}

type NavProps = Omit<
    SidebarProps,
    'onCollapsedChange' | 'mobileOpen' | 'onMobileOpenChange' | 'logo' | 'className'
>;

const linkClass = (isActive: boolean, collapsed: boolean) =>
    cn(
        'relative flex h-9 items-center gap-3 rounded-lg px-3 text-body font-medium transition-colors [@media(pointer:coarse)]:h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        isActive
            ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-sidebar-primary'
            : 'text-sidebar-foreground',
        collapsed && 'justify-center px-0 w-11 h-11',
    );

function NavItemRow({
    item,
    collapsed,
    sections,
    isPinned,
    onPin,
    onUnpin,
}: {
    item: NavItem & { iconName?: string };
    collapsed: boolean;
    sections: PinnedSection[];
    isPinned: (id: string) => boolean;
    onPin: (payload: PinItemPayload) => void;
    onUnpin: (id: string) => void;
}) {
    const Icon = item.icon;
    const link = (
        <Link
            href={withBase(item.href)}
            aria-current={item.isActive ? 'page' : undefined}
            aria-label={collapsed ? item.label : undefined}
            className={cn(linkClass(!!item.isActive, collapsed), !collapsed && 'flex-1')}
        >
            {Icon && <Icon className="h-[22px] w-[22px] shrink-0" aria-hidden />}
            {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
        </Link>
    );

    if (collapsed) {
        return (
            <Tooltip>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right" sideOffset={8} className="font-medium">
                    {item.label}
                </TooltipContent>
            </Tooltip>
        );
    }

    return (
        <div className="group flex items-center gap-1">
            {link}
            <NavItemActions
                itemId={item.id}
                itemLabel={item.label}
                itemHref={item.href}
                isPinned={isPinned(item.id)}
                onPin={onPin}
                onUnpin={() => onUnpin(item.id)}
                defaultIcon={item.iconName}
                sections={sections}
                labels={NAV_ITEM_LABELS}
            />
        </div>
    );
}

function GroupMenu({ group }: { group: SidebarGroup }) {
    const Icon = group.iconName ? getIconByName(group.iconName) : undefined;
    const active = group.items.some((item) => item.isActive);
    const name = groupMenuLabel(group.label ?? '', group.items.length);

    return (
        <DropdownMenu>
            <Tooltip>
                <TooltipTrigger asChild>
                    <DropdownMenuTrigger
                        aria-label={name}
                        className={cn(
                            linkClass(active, true),
                            !active && 'bg-sidebar-accent/40 ring-1 ring-inset ring-sidebar-border',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                        )}
                    >
                        {Icon && <Icon className="h-[22px] w-[22px] shrink-0" />}
                        <span
                            aria-hidden
                            className="pointer-events-none absolute bottom-1.5 right-1.5 h-0 w-0 border-b-[6px] border-l-[6px] border-solid border-b-sidebar-muted border-l-transparent"
                        />
                    </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={20} className="font-medium">
                    {name}
                </TooltipContent>
            </Tooltip>
            <DropdownMenuContent side="right" align="start" sideOffset={20} className="min-w-48">
                <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
                {group.items.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                        <DropdownMenuItem key={item.id} asChild>
                            <Link
                                href={withBase(item.href)}
                                aria-current={item.isActive ? 'page' : undefined}
                                className={cn(
                                    'flex items-center gap-2',
                                    item.isActive && 'font-semibold',
                                )}
                            >
                                {ItemIcon && <ItemIcon className="h-4 w-4 shrink-0" />}
                                {item.label}
                            </Link>
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function ChevronIcon({ open }: { open: boolean }) {
    return (
        <svg
            className={cn(
                'h-4 w-4 transition-transform motion-reduce:transition-none',
                !open && '-rotate-90',
            )}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
        >
            <path d="m6 9 6 6 6-6" />
        </svg>
    );
}

function RailSeparator() {
    return <div aria-hidden className="my-2 h-px w-8 shrink-0 bg-sidebar-border" />;
}

function Nav({
    navGroups,
    pinned,
    sections,
    collapsed,
    closedGroups = [],
    openedGroups = [],
    onGroupToggle,
    isPinned,
    onPin,
    onUnpin,
    onUnpinPinned,
    onArrange,
    onAddSection,
    onRenameSection,
    onRemoveSection,
}: NavProps) {
    const otherAppHrefs = new Set(
        pinned.filter((p) => p.target.kind === 'assign').map((p) => p.href),
    );
    const leadGroups = navGroups.filter((group) => !group.label);
    const labelledGroups = navGroups.filter((group) => group.label);

    const items = (group: SidebarGroup) => (
        <div className={cn('space-y-0.5', collapsed && 'flex flex-col items-center')}>
            {group.items.map((item) => (
                <NavItemRow
                    key={item.id}
                    item={item}
                    collapsed={collapsed}
                    sections={sections}
                    isPinned={isPinned}
                    onPin={onPin}
                    onUnpin={onUnpin}
                />
            ))}
        </div>
    );

    const renderGroup = (group: SidebarGroup) => {
        const foldable = Boolean(group.label && onGroupToggle);
        const folded = foldable && isGroupFolded(group, closedGroups, openedGroups);

        if (collapsed) {
            return (
                <div key={group.id} className="flex flex-col items-center">
                    {group.label && <RailSeparator />}
                    {folded && group.iconName ? <GroupMenu group={group} /> : items(group)}
                </div>
            );
        }

        const open = !folded || group.items.some((item) => item.isActive);
        const listId = `nav-group-${group.id}`;

        return (
            <div key={group.id} className="mb-2">
                {group.label && !foldable && (
                    <div className="px-3 py-2 text-label font-medium text-sidebar-muted">
                        {group.label}
                    </div>
                )}
                {foldable && (
                    <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={open ? listId : undefined}
                        onClick={() => onGroupToggle?.(group.id)}
                        className="flex w-full items-center justify-between rounded-md px-3 py-2 text-label font-medium text-sidebar-muted hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                    >
                        {group.label}
                        <ChevronIcon open={open} />
                    </button>
                )}
                {open && <div id={listId}>{items(group)}</div>}
            </div>
        );
    };

    return (
        <nav
            className={cn(
                'scrollbar-subtle flex-1 overflow-y-auto px-2 py-2',
                collapsed && 'flex flex-col items-center',
            )}
        >
            {leadGroups.map(renderGroup)}

            {collapsed && pinned.length > 0 && <RailSeparator />}
            <SidebarPinnedSections
                sections={sections}
                items={pinned}
                collapsed={collapsed}
                className={collapsed ? 'mb-0' : undefined}
                onArrange={onArrange}
                onUnpin={onUnpinPinned}
                onAddSection={onAddSection}
                onRenameSection={onRenameSection}
                onRemoveSection={onRemoveSection}
                resolveIcon={getIconByName}
                labels={PINNED_SECTIONS_LABELS}
                renderLink={({ href, isActive, className, children }) =>
                    otherAppHrefs.has(href) ? (
                        <a href={href} className={className}>
                            {children}
                        </a>
                    ) : (
                        <Link
                            href={withBase(href)}
                            aria-current={isActive ? 'page' : undefined}
                            className={className}
                        >
                            {children}
                        </Link>
                    )
                }
            />

            {labelledGroups.map(renderGroup)}
        </nav>
    );
}

function CollapseIcon({ collapsed }: { collapsed: boolean }) {
    return (
        <svg
            className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
        >
            <path d="m15 18-6-6 6-6" />
        </svg>
    );
}

export function Sidebar({
    collapsed,
    onCollapsedChange,
    mobileOpen,
    onMobileOpenChange,
    logo,
    className,
    ...navProps
}: SidebarProps) {
    return (
        <TooltipProvider delayDuration={0}>
            <aside
                className={cn(
                    'fixed left-0 top-0 z-40 hidden md:flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 motion-reduce:transition-none',
                    collapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
                    className,
                )}
            >
                <div
                    className={cn(
                        'flex min-h-topbar items-center border-b border-sidebar-border py-2 shrink-0',
                        collapsed ? 'justify-center px-0' : 'px-4',
                    )}
                >
                    {typeof logo === 'function' ? logo(collapsed) : logo}
                </div>

                <Nav {...navProps} collapsed={collapsed} />

                <div className="border-t border-sidebar-border p-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => onCollapsedChange(!collapsed)}
                        className="flex w-full items-center justify-center rounded-lg p-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                        aria-label={collapsed ? 'Rozwiń menu' : 'Zwiń menu'}
                        aria-expanded={!collapsed}
                    >
                        <CollapseIcon collapsed={collapsed} />
                    </button>
                </div>
            </aside>

            <div className="md:hidden">
                <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
                    <SheetContent
                        side="left"
                        closeLabel="Zamknij menu"
                        className="w-[280px] p-0 bg-sidebar"
                        aria-describedby={undefined}
                    >
                        <SheetTitle className="sr-only">Menu</SheetTitle>
                        <div className="flex min-h-topbar items-center border-b border-sidebar-border py-2 pl-4 pr-12 shrink-0">
                            {typeof logo === 'function' ? logo(false) : logo}
                        </div>
                        <Nav {...navProps} collapsed={false} />
                    </SheetContent>
                </Sheet>
            </div>
        </TooltipProvider>
    );
}
