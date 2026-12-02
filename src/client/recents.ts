import type { AppDescriptor } from '../types/app-descriptor.js';
import type { RecentEntry } from '../types/preferences.js';
import { targetResolver, type PinTarget } from './pins.js';

export const RECENTS_LIMIT = 8;

export interface ResolvedRecent extends RecentEntry {
    target: PinTarget;
}

export function addRecent(
    recents: readonly RecentEntry[],
    entry: RecentEntry,
    limit: number = RECENTS_LIMIT,
): RecentEntry[] {
    return [entry, ...recents.filter((recent) => recent.id !== entry.id)].slice(0, limit);
}

export function resolveRecents(
    recents: readonly RecentEntry[],
    currentApp: string | null,
    apps: readonly AppDescriptor[],
): ResolvedRecent[] {
    const targetOf = targetResolver(currentApp, apps);

    return recents.flatMap((recent): ResolvedRecent[] => {
        const target = recent.href ? targetOf(recent.app, recent.href) : null;
        return target ? [{ ...recent, target }] : [];
    });
}
