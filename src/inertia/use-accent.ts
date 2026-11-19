import { useEffect, useLayoutEffect } from 'react';
import { applyAccent, isAccent, type AccentName } from '@cyberstudio-software-house/ui';
import { usePreferences, useTenant } from '@abeon/sdk-ts/react';

export const organisationAccentKey = (orgId: number) => `abeon:accent:${orgId}`;

export const accentHeadScript = (orgId: number) =>
    `try { var accent = localStorage.getItem('${organisationAccentKey(orgId)}'); if (accent) document.documentElement.dataset.accent = accent; } catch (e) {}`;

export function useUserAccent(): AccentName | null {
    const accent = usePreferences().preferences.chrome?.accent;
    return isAccent(accent) ? accent : null;
}

export function useOrganisationAccent(): AccentName | null {
    const accent = useTenant().currentTenant?.accent;
    return isAccent(accent) ? accent : null;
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
