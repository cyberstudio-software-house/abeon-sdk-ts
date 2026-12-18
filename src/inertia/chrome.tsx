import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import { router, usePage } from '@inertiajs/react';
import { AppShell, Topbar, cn } from '@cyberstudio-software-house/ui';
import {
    useApi,
    useApps,
    useAuth,
    useCommandRegistry,
    useCommandShortcuts,
    useCurrentApp,
    useNotifications,
    usePreferences,
    useRegisterCommands,
    useTenant,
    type NavCommandItem,
} from '@abeon/sdk-ts/react';
import type { Preferences, ThemePreference, User } from '@abeon/sdk-ts';
import { resolveRecents } from '@abeon/sdk-ts/client';
import {
    isActiveHref,
    isGroupFolded,
    navAllowed,
    type AppNavGroup,
    type NavPermissions,
} from './nav.js';
import { ThemeToggle } from './theme-toggle.js';
import { TenantSwitcher, useOrganisationSwitch } from './tenant-switcher.js';
import { Sidebar } from './sidebar.js';
import { echoFor, type ReverbProps } from './echo.js';
import { stripBase, withBase } from './base-path.js';
import { appLabel, usePinActions } from './use-pin-actions.js';
import { useAccent } from './use-accent.js';
import { toAppCategories, toAppManifests, toNotificationItems } from './chrome-mappers.js';
import { buildChromeCommands } from './palette-commands.js';
import { useNextUi } from './theme-effect.js';
import { ChromePageContext, ChromePageSettersContext } from './chrome-page.js';
import {
    NextTopbar,
    SidebarSearch,
    SidebarUser,
    type ChromeBreadcrumb,
    type ChromeHeader,
} from './next-shell.js';

const COMMAND_PALETTE_OPEN_EVENT = 'abeon:command-palette-open';

function openCommandPalette(): void {
    window.dispatchEvent(new Event(COMMAND_PALETTE_OPEN_EVENT));
}

export interface AbeonPageProps {
    appId: string | null;
    basePath: string;
    user: User | null;
    loginUrl: string;
    platformUrl?: string | null;
    preferences: Preferences | null;
    reverb?: ReverbProps | null;
}

export interface ChromeConfig {
    navGroups: AppNavGroup[];
    navPermissions?: NavPermissions;
    sidebarExtra?: (collapsed: boolean) => ReactNode;
}

const ChromeConfigContext = createContext<ChromeConfig>({ navGroups: [] });
const ChromeHeaderContext = createContext<ChromeHeader | null>(null);
const SetChromeHeaderContext = createContext<(header: ChromeHeader | null) => void>(() => {});

export function ChromeProvider({ children, ...config }: ChromeConfig & { children: ReactNode }) {
    const [header, setHeader] = useState<ChromeHeader | null>(null);
    const [title, setTitle] = useState<string | null>(null);
    const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null);
    const setters = useMemo(() => ({ setTitle, setActionsSlot }), []);
    const page = useMemo(() => ({ title, actionsSlot }), [title, actionsSlot]);

    return (
        <ChromeConfigContext.Provider value={config}>
            <SetChromeHeaderContext.Provider value={setHeader}>
                <ChromeHeaderContext.Provider value={header}>
                    <ChromePageSettersContext.Provider value={setters}>
                        <ChromePageContext.Provider value={page}>
                            {children}
                        </ChromePageContext.Provider>
                    </ChromePageSettersContext.Provider>
                </ChromeHeaderContext.Provider>
            </SetChromeHeaderContext.Provider>
        </ChromeConfigContext.Provider>
    );
}

export function useChromeHeader({ breadcrumbs, actions }: ChromeHeader): void {
    const setHeader = useContext(SetChromeHeaderContext);

    useEffect(() => setHeader({ breadcrumbs, actions }), [setHeader, breadcrumbs, actions]);
    useEffect(() => () => setHeader(null), [setHeader]);
}

export interface ChromeProps {
    children: ReactNode;
    breadcrumbs?: ChromeBreadcrumb[];
    actions?: ReactNode;
}

export function Chrome({ children, breadcrumbs, actions }: ChromeProps) {
    const {
        navGroups: configuredGroups,
        navPermissions = {},
        sidebarExtra,
    } = useContext(ChromeConfigContext);
    const { user, hasPermission } = useAuth();
    const page = usePage<{ abeon?: AbeonPageProps }>();
    const shared = page.props.abeon;
    const reverb = shared?.reverb;
    const { apps, error: appsError, refresh: refreshApps } = useApps();
    const api = useApi();
    const pins = usePinActions();
    const { preferences, update } = usePreferences();
    const nextUi = useNextUi();
    const pageHeader = useContext(ChromeHeaderContext);
    const chromePage = useContext(ChromePageContext);
    const pageSetters = useContext(ChromePageSettersContext);
    useAccent();
    const {
        notifications,
        unreadCount,
        error: notificationsError,
        refresh: refreshNotifications,
        markAsRead,
        markAllAsRead,
    } = useNotifications({
        echo: echoFor(reverb),
    });
    const currentAppId = useCurrentApp() ?? '';
    const currentPath = stripBase(page.url.split('?')[0] ?? '/');
    const allowed = (id: string) => navAllowed(navPermissions[id], hasPermission);
    const isActive = (href: string): boolean => isActiveHref(currentPath, href);

    const navCommandItems = useMemo<NavCommandItem[]>(
        () =>
            configuredGroups.flatMap((group) =>
                group.items
                    .filter((item) => allowed(item.id))
                    .map((item) => ({
                        id: item.id,
                        label: item.label,
                        href: item.href,
                        shortcut: item.shortcut,
                    })),
            ),
        [configuredGroups, navPermissions, hasPermission],
    );
    const navigate = useCallback((href: string) => router.visit(withBase(href)), []);
    const { tenants, canSwitch, currentTenant } = useTenant();
    const switchOrganisation = useOrganisationSwitch();
    const setTheme = useCallback(
        (theme: ThemePreference) => void update({ chrome: { theme } }),
        [update],
    );
    const assign = useCallback((url: string) => window.location.assign(url), []);
    const forbiddenHrefs = useMemo(
        () =>
            configuredGroups.flatMap((group) =>
                group.items.filter((item) => !allowed(item.id)).map((item) => item.href),
            ),
        [configuredGroups, navPermissions, hasPermission],
    );
    const sidebarPins = useMemo(
        () =>
            pins
                .sidebarPins(isActive)
                .filter(
                    (pin) =>
                        pin.target.kind !== 'visit' ||
                        !forbiddenHrefs.some((href) =>
                            isActiveHref(stripBase(pin.target.href), href),
                        ),
                ),
        [pins.pinned, apps, currentAppId, currentPath, forbiddenHrefs],
    );
    const recents = useMemo(
        () => resolveRecents(preferences.chrome?.recents ?? [], currentAppId, apps),
        [preferences.chrome?.recents, currentAppId, apps],
    );
    const paletteCommands = useMemo(
        () =>
            buildChromeCommands(
                {
                    recents,
                    pins: sidebarPins,
                    navItems: navCommandItems,
                    apps,
                    organisations: canSwitch ? tenants : [],
                },
                {
                    visit: navigate,
                    assign,
                    setTheme,
                    switchOrganisation: (id, name) => void switchOrganisation(id, name),
                },
            ),
        [
            recents,
            sidebarPins,
            navCommandItems,
            apps,
            navigate,
            assign,
            canSwitch,
            tenants,
            setTheme,
        ],
    );
    useRegisterCommands(paletteCommands);
    useCommandShortcuts(useCommandRegistry().commands, preferences.chrome?.shortcuts !== false);

    const platformUrl = shared?.platformUrl;
    const appManifests = useMemo(() => toAppManifests(apps, platformUrl), [apps, platformUrl]);
    const appCategories = useMemo(() => toAppCategories(apps), [apps]);
    const notificationItems = useMemo(
        () => toNotificationItems(notifications, apps, undefined, platformUrl),
        [notifications, apps, platformUrl],
    );
    const collapsed = preferences.chrome?.sidebarCollapsed ?? false;
    const setCollapsed = (next: boolean) => {
        void update({ chrome: { sidebarCollapsed: next } });
    };
    const groupsFor = (key: string) =>
        (preferences[key] as Record<string, string[]> | undefined)?.[currentAppId] ?? [];
    const closedGroups = groupsFor('sidebarGroups');
    const openedGroups = groupsFor('sidebarOpenGroups');
    const toggleGroup = (groupId: string) => {
        const group = configuredGroups.find((g) => g.id === groupId);
        const folded = !!group && isGroupFolded(group, closedGroups, openedGroups);
        const closed = closedGroups.filter((id) => id !== groupId);
        const opened = openedGroups.filter((id) => id !== groupId);
        void update({
            sidebarGroups: { [currentAppId]: folded ? closed : [...closed, groupId] },
            sidebarOpenGroups: {
                [currentAppId]: folded && group?.collapsed ? [...opened, groupId] : opened,
            },
        });
    };
    const [mobileOpen, setMobileOpen] = useState(false);
    useEffect(() => router.on('navigate', () => setMobileOpen(false)), []);

    const handleSignOut = async (): Promise<void> => {
        await api.post('/api/v1/auth/logout').catch(() => undefined);
        window.location.assign(shared?.loginUrl ?? '/');
    };

    if (!user) {
        return <>{children}</>;
    }

    const initials = (user.name ?? user.email)
        .split(/\s+/)
        .map((s) => s.charAt(0))
        .slice(0, 2)
        .join('')
        .toUpperCase();

    const topbarUser = {
        name: user.name ?? user.email,
        email: user.email,
        initials,
    };

    const navGroups = configuredGroups
        .map((g) => ({
            ...g,
            items: g.items
                .filter((item) => allowed(item.id))
                .map((item) => ({ ...item, isActive: isActive(item.href) })),
        }))
        .filter((g) => g.items.length > 0);

    const activeEntry = navGroups
        .flatMap((group) =>
            group.items.filter((item) => item.isActive).map((item) => ({ group, item })),
        )
        .sort((a, b) => b.item.href.length - a.item.href.length)[0];
    const defaultBreadcrumbs: ChromeBreadcrumb[] = activeEntry
        ? [
              ...(activeEntry.group.label ? [{ label: activeEntry.group.label }] : []),
              chromePage.title && chromePage.title !== activeEntry.item.label
                  ? { label: activeEntry.item.label, href: activeEntry.item.href }
                  : { label: activeEntry.item.label },
              ...(chromePage.title && chromePage.title !== activeEntry.item.label
                  ? [{ label: chromePage.title }]
                  : []),
          ]
        : chromePage.title
          ? [{ label: chromePage.title }]
          : [];

    const appName = currentAppId ? appLabel(currentAppId, apps) : '';
    const orgSubtitle = [appName, currentTenant?.host ?? window.location.hostname]
        .filter(Boolean)
        .join(' · ');

    const sidebarLogo = nextUi
        ? (narrow: boolean) => (
              <div className={cn('flex w-full min-w-0 flex-col gap-1', narrow && 'items-center')}>
                  <TenantSwitcher variant="block" compact={narrow} subtitle={orgSubtitle} />
                  {sidebarExtra?.(narrow)}
                  <SidebarSearch compact={narrow} onOpen={openCommandPalette} />
              </div>
          )
        : (narrow: boolean) => (
              <div className="flex flex-col gap-2 w-full min-w-0 text-sidebar-accent-foreground">
                  <div className="flex items-center justify-between gap-2 w-full min-w-0">
                      <TenantSwitcher compact={narrow} />
                      <ThemeToggle compact />
                  </div>
                  {sidebarExtra?.(narrow)}
              </div>
          );

    return (
        <AppShell
            variant="app"
            collapsed={collapsed}
            sidebar={
                <Sidebar
                    navGroups={navGroups}
                    pinned={sidebarPins}
                    sections={pins.sections}
                    collapsed={collapsed}
                    onCollapsedChange={setCollapsed}
                    closedGroups={closedGroups}
                    openedGroups={openedGroups}
                    onGroupToggle={currentAppId ? toggleGroup : undefined}
                    mobileOpen={mobileOpen}
                    onMobileOpenChange={setMobileOpen}
                    isPinned={pins.isPinned}
                    onPin={pins.pin}
                    onUnpin={pins.unpinItem}
                    onUnpinPinned={pins.unpin}
                    onArrange={pins.arrange}
                    onAddSection={pins.addSection}
                    onRenameSection={pins.renameSection}
                    onRemoveSection={pins.removeSection}
                    logo={sidebarLogo}
                    next={nextUi}
                    footer={(narrow) => (
                        <SidebarUser
                            user={user}
                            initials={initials}
                            compact={narrow}
                            onSignOut={() => void handleSignOut()}
                        />
                    )}
                />
            }
            topbar={
                nextUi ? (
                    <NextTopbar
                        header={{
                            breadcrumbs:
                                breadcrumbs ?? pageHeader?.breadcrumbs ?? defaultBreadcrumbs,
                            actions: actions ?? pageHeader?.actions,
                        }}
                        collapsed={collapsed}
                        actionsSlotRef={pageSetters?.setActionsSlot}
                        onMenuOpen={() => setMobileOpen(true)}
                        notifications={notificationItems}
                        unreadCount={unreadCount}
                        onNotificationRead={markAsRead}
                        onNotificationReadAll={markAllAsRead}
                        apps={appManifests}
                        appCategories={appCategories}
                        currentAppId={currentAppId}
                        appsError={appsError ? 'Nie udało się pobrać listy aplikacji.' : null}
                        onAppsRetry={refreshApps}
                    />
                ) : (
                    <Topbar
                        apps={appManifests}
                        appCategories={appCategories}
                        currentAppId={currentAppId}
                        appsError={appsError ? 'Nie udało się pobrać listy aplikacji.' : null}
                        onAppsRetry={refreshApps}
                        notifications={notificationItems}
                        notificationsError={
                            notificationsError ? 'Nie udało się wczytać powiadomień.' : null
                        }
                        onNotificationsRetry={() => void refreshNotifications()}
                        unreadCount={unreadCount}
                        user={topbarUser}
                        sidebarCollapsed={collapsed}
                        profileUrl={withBase('/profile')}
                        settingsUrl={withBase('/settings')}
                        onNotificationRead={markAsRead}
                        onNotificationReadAll={markAllAsRead}
                        onSignOut={handleSignOut}
                        onMenuOpen={() => setMobileOpen(true)}
                        onSearchOpen={openCommandPalette}
                    />
                )
            }
        >
            {children}
        </AppShell>
    );
}
