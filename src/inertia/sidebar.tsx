import type { ReactNode } from 'react';
import { Link } from './link.js';
import { withBase } from './base-path.js';
import {
    NavItemActions,
    SidebarPinnedSections,
    Sheet,
    SheetContent,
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
import { NAV_ITEM_LABELS, PINNED_SECTIONS_LABELS } from './labels.js';
import { isGroupFolded } from './nav.js';

export interface SidebarProps {
    navGroups: (NavGroup & { collapsed?: boolean })[];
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
    logo?: ReactNode;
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
        'relative flex h-9 items-center gap-3 rounded-lg px-3 text-body font-medium transition-colors [@media(pointer:coarse)]:h-11',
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
            className={cn(linkClass(!!item.isActive, collapsed), !collapsed && 'flex-1')}
        >
            {Icon && <Icon className="h-[22px] w-[22px] shrink-0" />}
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

    return (
        <nav className="scrollbar-subtle flex-1 overflow-y-auto px-2 py-2">
            {navGroups.map((group) => {
                const foldable = Boolean(group.label && onGroupToggle && !collapsed);
                const open =
                    !foldable ||
                    !isGroupFolded(group, closedGroups, openedGroups) ||
                    group.items.some((item) => item.isActive);

                return (
                    <div key={group.id} className="mb-2">
                        {group.label && !collapsed && !foldable && (
                            <div className="px-3 py-2 text-label font-medium text-sidebar-muted">
                                {group.label}
                            </div>
                        )}
                        {foldable && (
                            <button
                                type="button"
                                aria-expanded={open}
                                onClick={() => onGroupToggle?.(group.id)}
                                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-label font-medium text-sidebar-muted hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                            >
                                {group.label}
                                <span aria-hidden className="text-body">
                                    {open ? '−' : `+ ${group.items.length}`}
                                </span>
                            </button>
                        )}
                        {open && (
                            <div
                                className={cn(
                                    'space-y-0.5',
                                    collapsed && 'flex flex-col items-center',
                                )}
                            >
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
                        )}
                    </div>
                );
            })}

            <SidebarPinnedSections
                sections={sections}
                items={pinned}
                collapsed={collapsed}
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
                        'flex h-topbar items-center border-b border-sidebar-border shrink-0',
                        collapsed ? 'justify-center px-0' : 'px-4',
                    )}
                >
                    {logo}
                </div>

                <Nav {...navProps} collapsed={collapsed} />

                <div className="border-t border-sidebar-border p-2 shrink-0">
                    <button
                        onClick={() => onCollapsedChange(!collapsed)}
                        className="flex w-full items-center justify-center rounded-lg p-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                        aria-label={collapsed ? 'Rozwiń menu' : 'Zwiń menu'}
                    >
                        <CollapseIcon collapsed={collapsed} />
                    </button>
                </div>
            </aside>

            <div className="md:hidden">
                <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
                    <SheetContent side="left" className="w-[280px] p-0 bg-sidebar">
                        <div className="flex h-topbar items-center border-b border-sidebar-border px-4 shrink-0">
                            {logo}
                        </div>
                        <Nav {...navProps} collapsed={false} />
                    </SheetContent>
                </Sheet>
            </div>
        </TooltipProvider>
    );
}
