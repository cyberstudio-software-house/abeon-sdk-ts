import { useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import { useCurrentApp, usePreferences } from '@abeon/sdk-ts/react';
import { addRecent } from '@abeon/sdk-ts/client';
import { stripBase } from './base-path.js';

export function useRecordRecent(record: { id: string; title: string } | null): void {
    const { preferences, loaded, update } = usePreferences();
    const app = useCurrentApp();
    const url = usePage().url;
    const id = record ? `${app ?? 'app'}.${record.id}` : null;

    useEffect(() => {
        if (!record || !id || !loaded) return;
        void update({
            chrome: {
                recents: addRecent(preferences.chrome?.recents ?? [], {
                    id,
                    title: record.title,
                    ts: Math.floor(Date.now() / 1000),
                    ...(app ? { app } : {}),
                    href: stripBase(url),
                }),
            },
        });
    }, [id, record?.title, loaded]);
}
