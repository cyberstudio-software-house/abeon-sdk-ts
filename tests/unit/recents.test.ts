import { describe, expect, it } from 'vitest';
import type { AppDescriptor } from '../../src/types/app-descriptor.js';
import type { RecentEntry } from '../../src/types/preferences.js';
import { RECENTS_LIMIT, addRecent, resolveRecents } from '../../src/client/recents.js';

const entry = (id: string, ts = 1): RecentEntry => ({ id, title: id, ts, app: 'cms', href: `/${id}` });

describe('addRecent', () => {
    it('puts the entry first and drops its older copy', () => {
        const next = addRecent([entry('a'), entry('b'), entry('c')], entry('b', 2));

        expect(next.map((r) => r.id)).toEqual(['b', 'a', 'c']);
        expect(next[0]?.ts).toBe(2);
    });

    it('keeps at most the limit, dropping the oldest', () => {
        const full = Array.from({ length: RECENTS_LIMIT }, (_, i) => entry(`r${i}`));
        const next = addRecent(full, entry('new'));

        expect(RECENTS_LIMIT).toBe(8);
        expect(next).toHaveLength(RECENTS_LIMIT);
        expect(next[0]?.id).toBe('new');
        expect(next.map((r) => r.id)).not.toContain(`r${RECENTS_LIMIT - 1}`);
    });
});

describe('resolveRecents', () => {
    const apps = [{ name: 'crm', path: '/crm', enabled: true }] as AppDescriptor[];

    it('visits own entries, assigns reachable ones and hides the rest', () => {
        const resolved = resolveRecents(
            [
                entry('page'),
                { ...entry('contact'), app: 'crm' },
                { ...entry('gone'), app: 'finance' },
                { id: 'legacy', title: 'legacy', ts: 1 },
            ],
            'cms',
            apps,
        );

        expect(resolved.map((r) => [r.id, r.target])).toEqual([
            ['page', { kind: 'visit', href: '/page' }],
            ['contact', { kind: 'assign', href: '/crm/contact' }],
        ]);
    });
});
