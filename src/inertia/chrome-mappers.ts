import {
    getIconByName,
    type AppCategory,
    type AppManifest,
    type NotificationColorVariant,
    type NotificationItem,
} from '@cyberstudio-software-house/ui';
import { formatRelativeTime } from '@abeon/sdk-ts';
import type { AppDescriptor, NotificationDto } from '@abeon/sdk-ts';
import { crossAppHref } from '@abeon/sdk-ts/client';

type LucideIcon = NonNullable<ReturnType<typeof getIconByName>>;

const FALLBACK_ICON = getIconByName('Package') as LucideIcon;

function toPascalCase(name: string): string {
    return name
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join('');
}

export function resolveIcon(name: string | null | undefined): LucideIcon {
    const resolved = name ? getIconByName(toPascalCase(name)) : undefined;
    return resolved ?? FALLBACK_ICON;
}

export function onPlatform(href: string, platformUrl?: string | null): string {
    return platformUrl && href.startsWith('/') ? new URL(platformUrl).origin + href : href;
}

const APP_STATUS_LABELS: Record<string, string> = {
    requested: 'W przygotowaniu',
    provisioning: 'W przygotowaniu',
    failed: 'Nie udało się przygotować',
};

export function toAppManifests(apps: AppDescriptor[], platformUrl?: string | null): AppManifest[] {
    return apps.map((app) => {
        const ready = app.status === undefined || app.status === null || app.status === 'ready';

        return {
            id: app.name,
            name: app.label ?? app.name,
            icon: resolveIcon(app.icon),
            description: ready ? '' : (APP_STATUS_LABELS[app.status ?? ''] ?? ''),
            url: ready ? onPlatform(app.path ?? '#', platformUrl) : '#',
            category: app.category ?? undefined,
        };
    });
}

export function toAppCategories(apps: AppDescriptor[]): AppCategory[] {
    const FAR = Number.MAX_SAFE_INTEGER;
    const groups = new Map<
        string,
        { minOrder: number; items: { name: string; order: number }[] }
    >();

    for (const app of apps) {
        if (!app.category) continue;
        const order = app.order ?? FAR;
        const group = groups.get(app.category) ?? { minOrder: FAR, items: [] };
        group.items.push({ name: app.name, order });
        group.minOrder = Math.min(group.minOrder, order);
        groups.set(app.category, group);
    }

    return [...groups.entries()]
        .sort((a, b) => a[1].minOrder - b[1].minOrder)
        .map(([label, group]) => ({
            label,
            appIds: group.items.sort((a, b) => a.order - b.order).map((i) => i.name),
        }));
}

const COLOR_BY_TYPE: Record<string, NotificationColorVariant> = {
    error: 'danger',
    danger: 'danger',
    warning: 'warning',
    success: 'success',
};

export function toNotificationItems(
    notifications: NotificationDto[],
    apps: AppDescriptor[] = [],
    now: number = Date.now(),
    platformUrl?: string | null,
): NotificationItem[] {
    return notifications.map((n) => {
        const href = notificationHref(n, apps);

        return {
            id: n.id,
            icon: resolveIcon(n.icon),
            colorVariant: COLOR_BY_TYPE[n.type] ?? 'primary',
            title: n.title,
            message: n.body,
            time: formatRelativeTime(n.created_at, now),
            read: n.read_at !== null,
            href: href === undefined ? undefined : onPlatform(href, platformUrl),
        };
    });
}

function notificationHref(
    notification: NotificationDto,
    apps: AppDescriptor[],
): string | undefined {
    if (!notification.action_url) {
        return undefined;
    }

    const app = apps.find((candidate) => candidate.name === notification.source_app);
    if (!app) {
        return undefined;
    }

    return crossAppHref(app.path, notification.action_url);
}
