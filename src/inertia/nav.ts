import { getIconByName, type NavGroup, type NavItem } from '@cyberstudio-software-house/ui';

export type AppNavItem = NavItem & { iconName: string; shortcut?: string };

export type AppNavGroup = Omit<NavGroup, 'items'> & {
    items: AppNavItem[];
    collapsed?: boolean;
    iconName?: string;
};

export function isGroupFolded(
    group: { id: string; collapsed?: boolean },
    closedGroups: string[],
    openedGroups: string[],
): boolean {
    return (
        closedGroups.includes(group.id) || (!!group.collapsed && !openedGroups.includes(group.id))
    );
}

export type NavPermissions = Record<string, string | string[]>;

export function navItem(
    id: string,
    label: string,
    href: string,
    iconName: string,
    shortcut?: string,
): AppNavItem {
    return { id, label, href, iconName, icon: getIconByName(iconName), ...(shortcut ? { shortcut } : {}) };
}

export function isActiveHref(currentPath: string, href: string): boolean {
    if (href === '/') {
        return currentPath === '/';
    }

    return currentPath === href || currentPath.startsWith(href + '/');
}

export function navAllowed(
    required: string | string[] | undefined,
    hasPermission: (permission: string) => boolean,
): boolean {
    if (required === undefined) return true;

    return (Array.isArray(required) ? required : [required]).some(hasPermission);
}
