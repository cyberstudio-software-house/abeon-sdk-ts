import { Fragment, type ReactNode } from 'react';
import { LogOut, Menu, Search, Settings, User as UserIcon } from 'lucide-react';
import {
    AppSwitcher,
    Avatar,
    AvatarFallback,
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    NotificationCenter,
    cn,
    type AppCategory,
    type AppManifest,
    type NotificationItem,
} from '@cyberstudio-software-house/ui';
import type { ThemePreference, User } from '@abeon/sdk-ts';
import { usePreferences } from '@abeon/sdk-ts/react';
import { THEME_LABELS, ThemeToggle } from './theme-toggle.js';
import { Link } from './link.js';
import { withBase } from './base-path.js';

export interface ChromeBreadcrumb {
    label: string;
    href?: string;
}

export interface ChromeHeader {
    breadcrumbs?: ChromeBreadcrumb[];
    actions?: ReactNode;
}

const ROLE_LABELS: Record<string, string> = {
    owner: 'Właściciel',
    admin: 'Administrator',
    editor: 'Redaktor',
    viewer: 'Podgląd',
};

export function roleLabel(user: User): string {
    const role = user.roles[0];

    return role ? (ROLE_LABELS[role] ?? role) : user.email;
}

const sidebarFocus =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring';

export function SidebarSearch({ compact, onOpen }: { compact: boolean; onOpen: () => void }) {
    const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';

    return (
        <button
            type="button"
            onClick={onOpen}
            aria-label={compact ? 'Szukaj' : undefined}
            aria-keyshortcuts="Meta+K Control+K"
            className={cn(
                'mb-1.5 flex items-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 text-body text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                sidebarFocus,
                compact ? 'h-11 w-11 justify-center' : 'h-8 w-full px-2.5',
            )}
        >
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {!compact && (
                <>
                    <span className="flex-1 text-left">Szukaj</span>
                    <kbd className="rounded-sm border border-sidebar-border px-1 font-mono text-2xs text-sidebar-muted">
                        {shortcut}
                    </kbd>
                </>
            )}
        </button>
    );
}

export function SidebarUser({
    user,
    initials,
    compact,
    onSignOut,
}: {
    user: User;
    initials: string;
    compact: boolean;
    onSignOut: () => void;
}) {
    const name = user.name ?? user.email;
    const { preferences, update } = usePreferences();
    const theme: ThemePreference = preferences.chrome?.theme ?? 'system';

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`Menu użytkownika: ${name}`}
                    data-testid="sidebar-user"
                    className={cn(
                        'flex min-w-0 items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-sidebar-accent',
                        sidebarFocus,
                        !compact && 'flex-1',
                    )}
                >
                    <Avatar className="h-7 w-7 shrink-0">
                        <AvatarFallback className="bg-sidebar-accent text-2xs font-semibold text-sidebar-accent-foreground">
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                    {!compact && (
                        <span className="flex min-w-0 flex-col">
                            <span className="truncate text-body font-semibold leading-tight text-sidebar-accent-foreground">
                                {name}
                            </span>
                            <span className="truncate text-caption text-sidebar-muted">
                                {roleLabel(user)}
                            </span>
                        </span>
                    )}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-56">
                <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                        <p className="text-body font-medium">{name}</p>
                        <p className="text-caption text-muted-foreground">{user.email}</p>
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <a href={withBase('/profile')} className="flex items-center cursor-pointer">
                        <UserIcon className="mr-2 h-4 w-4" aria-hidden />
                        Profil
                    </a>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <a href={withBase('/settings')} className="flex items-center cursor-pointer">
                        <Settings className="mr-2 h-4 w-4" aria-hidden />
                        Moje preferencje
                    </a>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-caption font-medium text-muted-foreground">
                    Motyw
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                    value={theme}
                    onValueChange={(value) =>
                        void update({ chrome: { theme: value as ThemePreference } })
                    }
                >
                    {THEME_LABELS.map(([value, { icon: Icon, text }]) => (
                        <DropdownMenuRadioItem key={value} value={value} className="cursor-pointer">
                            <Icon className="mr-2 h-4 w-4" aria-hidden />
                            {text}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onClick={onSignOut}
                    className="flex items-center cursor-pointer text-danger focus:text-danger"
                >
                    <LogOut className="mr-2 h-4 w-4" aria-hidden />
                    Wyloguj
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function NextTopbar({
    header,
    collapsed,
    actionsSlotRef,
    onMenuOpen,
    notifications,
    unreadCount,
    onNotificationRead,
    onNotificationReadAll,
    apps,
    appCategories,
    currentAppId,
    appsError,
    onAppsRetry,
}: {
    header: ChromeHeader;
    collapsed: boolean;
    actionsSlotRef?: (slot: HTMLElement | null) => void;
    onMenuOpen: () => void;
    notifications: NotificationItem[];
    unreadCount: number;
    onNotificationRead: (id: string) => void;
    onNotificationReadAll: () => void;
    apps: AppManifest[];
    appCategories?: AppCategory[];
    currentAppId: string;
    appsError?: string | null;
    onAppsRetry?: () => void;
}) {
    const crumbs = header.breadcrumbs ?? [];

    return (
        <header
            data-testid="next-topbar"
            className={cn(
                'fixed top-0 right-0 z-30 flex h-topbar items-center gap-2.5 border-b border-border bg-background px-3 md:px-5 transition-[left] duration-200 motion-reduce:transition-none',
                'left-0 md:left-sidebar',
                collapsed && 'md:left-sidebar-collapsed',
            )}
        >
            <button
                type="button"
                onClick={onMenuOpen}
                aria-label="Otwórz menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
            >
                <Menu className="h-5 w-5" aria-hidden />
            </button>
            {crumbs.length > 0 && (
                <Breadcrumb className="min-w-0">
                    <BreadcrumbList className="flex-nowrap font-medium text-foreground-secondary">
                        {crumbs.map((crumb, index) => {
                            const last = index === crumbs.length - 1;
                            return (
                                <Fragment key={`${index}-${crumb.label}`}>
                                    {index > 0 && <BreadcrumbSeparator />}
                                    <BreadcrumbItem className="min-w-0">
                                        {last ? (
                                            <BreadcrumbPage className="truncate font-semibold">
                                                {crumb.label}
                                            </BreadcrumbPage>
                                        ) : crumb.href ? (
                                            <BreadcrumbLink asChild>
                                                <Link href={crumb.href} className="truncate">
                                                    {crumb.label}
                                                </Link>
                                            </BreadcrumbLink>
                                        ) : (
                                            <span className="truncate">{crumb.label}</span>
                                        )}
                                    </BreadcrumbItem>
                                </Fragment>
                            );
                        })}
                    </BreadcrumbList>
                </Breadcrumb>
            )}
            <div className="flex-1" />
            <div ref={actionsSlotRef} className="flex items-center gap-2 empty:hidden" />
            {header.actions && <div className="flex items-center gap-2">{header.actions}</div>}
            <AppSwitcher
                apps={apps}
                categories={appCategories}
                currentAppId={currentAppId}
                error={appsError}
                onRetry={onAppsRetry}
                triggerClassName="hidden md:inline-flex"
            />
            <ThemeToggle compact onSidebar={false} />
            <NotificationCenter
                notifications={notifications}
                unreadCount={unreadCount}
                onRead={onNotificationRead}
                onReadAll={onNotificationReadAll}
            />
        </header>
    );
}
