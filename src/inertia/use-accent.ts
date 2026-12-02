import { useEffect, useLayoutEffect } from 'react';
import { applyAccent, normalizeAccent, type AccentName } from '@cyberstudio-software-house/ui';
import { usePreferences, useTenant } from '@abeon/sdk-ts/react';

export const organisationAccentKey = (orgId: number) => `abeon:accent:${orgId}`;

export const accentHeadScript = (orgId: number) =>
    `try { var accent = localStorage.getItem('${organisationAccentKey(orgId)}'); if (accent) document.documentElement.dataset.accent = accent; } catch (e) {}`;

export function useUserAccent(): AccentName | null {
    return normalizeAccent(usePreferences().preferences.chrome?.accent);
}

export function useOrganisationAccent(): AccentName | null {
    return normalizeAccent(useTenant().currentTenant?.accent);
}

export function useAccent(): void {
    const user = useUserAccent();
    const organisation = useOrganisationAccent();
    const orgId = useTenant().currentTenant?.id;
    useLayoutEffect(() => {
        applyAccent(user, organisation);
    }, [user, organisation]);
    useEffect(() => {
        if (orgId === undefined) return;
        try {
            localStorage.setItem(organisationAccentKey(orgId), organisation ?? '');
        } catch {
            return;
        }
    }, [orgId, organisation]);
}
