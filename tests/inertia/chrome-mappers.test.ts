import { describe, expect, it } from 'vitest';
import type { AppDescriptor, NotificationDto } from '@abeon/sdk-ts';
import {
    onPlatform,
    toAppCategories,
    toAppManifests,
    toNotificationItems,
} from '../../src/inertia/chrome-mappers.js';

function app(partial: Partial<AppDescriptor> & { name: string }): AppDescriptor {
    return {
        label: partial.name.toUpperCase(),
        path: `/${partial.name}`,
        icon: 'users',
        version: '1.0.0',
        permissions: [],
        category: null,
        order: null,
        mode: 'app',
        fullscreen: false,
        enabled: true,
        ...partial,
    };
}

describe('toAppManifests', () => {
    it('maps descriptor fields and resolves a Lucide icon component', () => {
        const [manifest] = toAppManifests([app({ name: 'crm', label: 'CRM', icon: 'file-text' })]);
        expect(manifest).toMatchObject({
            id: 'crm',
            name: 'CRM',
            url: '/crm',
            category: undefined,
        });
        expect(typeof manifest?.icon).toBe('object');
    });

    it('offers no link for an instance that is still being built (ADR-0031 §5)', () => {
        const [building, failed, serving] = toAppManifests([
            app({ name: 'cms', status: 'provisioning' }),
            app({ name: 'pm', status: 'failed' }),
            app({ name: 'crm', status: 'ready' }),
        ]);

        expect(building).toMatchObject({ url: '#', description: 'W przygotowaniu' });
        expect(failed).toMatchObject({ url: '#', description: 'Nie udało się przygotować' });
        expect(serving).toMatchObject({ url: '/crm', description: '' });
    });

    it('treats a descriptor from before instances existed as serving', () => {
        const [manifest] = toAppManifests([app({ name: 'crm' })]);

        expect(manifest?.url).toBe('/crm');
    });

    it('falls back to name/# when label/path are null', () => {
        const [manifest] = toAppManifests([app({ name: 'x', label: null, path: null })]);
        expect(manifest?.name).toBe('x');
        expect(manifest?.url).toBe('#');
    });

    it('never yields an undefined icon for unknown/absent icon names (guards React #130)', () => {
        const manifests = toAppManifests([
            app({ name: 'a', icon: 'kanban' }),
            app({ name: 'b', icon: null }),
            app({ name: 'c', icon: 'totally-made-up' }),
        ]);
        for (const m of manifests) expect(m.icon).toBeTruthy();
    });
});

describe('toAppCategories', () => {
    it('groups by category, ordered by lowest member order; apps sorted within', () => {
        const cats = toAppCategories([
            app({ name: 'pm', category: 'Praca', order: 30 }),
            app({ name: 'crm', category: 'Sprzedaż', order: 10 }),
            app({ name: 'finance', category: 'Sprzedaż', order: 20 }),
            app({ name: 'calendar', category: 'Praca', order: 50 }),
        ]);

        expect(cats.map((c) => c.label)).toEqual(['Sprzedaż', 'Praca']);
        expect(cats[0]?.appIds).toEqual(['crm', 'finance']);
        expect(cats[1]?.appIds).toEqual(['pm', 'calendar']);
    });

    it('omits uncategorised apps and returns [] when none have a category', () => {
        expect(toAppCategories([app({ name: 'x' }), app({ name: 'y' })])).toEqual([]);
    });
});

describe('toNotificationItems', () => {
    const base: NotificationDto = {
        id: 'n1',
        user_id: 1,
        type: 'warning',
        title: 'Heads up',
        body: 'Something happened',
        icon: 'triangle-alert',
        action_url: null,
        source_app: 'app',
        read_at: null,
        created_at: '2026-06-23T11:58:00.000Z',
        metadata: {},
    };

    it('maps dto → ui item with color variant and read flag', () => {
        const now = new Date('2026-06-23T12:00:00.000Z').getTime();
        const [item] = toNotificationItems([base], [], now);
        expect(item).toMatchObject({
            id: 'n1',
            colorVariant: 'warning',
            title: 'Heads up',
            message: 'Something happened',
            read: false,
            time: '2 minuty temu',
        });
    });

    it('treats a present read_at as read and unknown types as primary', () => {
        const [item] = toNotificationItems([
            { ...base, type: 'mention', read_at: '2026-06-23T11:00:00.000Z' },
        ]);
        expect(item?.read).toBe(true);
        expect(item?.colorVariant).toBe('primary');
    });
});

describe('notification links', () => {
    const notification: NotificationDto = {
        id: 'n9',
        user_id: 1,
        type: 'crm.deal.assigned',
        title: 'Przypisano Ci szansę',
        body: 'Acme',
        icon: 'briefcase',
        source_app: 'crm',
        action_url: '/deals/981',
        read_at: null,
        created_at: '2026-06-23T11:58:00.000Z',
        metadata: {},
    };
    const apps = [app({ name: 'crm' }), app({ name: 'boilerplate' })];

    it('resolves action_url against the source application path', () => {
        const [item] = toNotificationItems([notification], apps);
        expect(item?.href).toBe('/crm/deals/981');
    });

    it('leaves the link out when the notification carries no action_url', () => {
        const [item] = toNotificationItems([{ ...notification, action_url: null }], apps);
        expect(item?.href).toBeUndefined();
    });

    it('leaves the link out when the catalogue does not hold the source application', () => {
        const [item] = toNotificationItems([notification], [app({ name: 'boilerplate' })]);
        expect(item?.href).toBeUndefined();
    });
});

describe('onPlatform', () => {
    it('sends another application through the platform when its address is configured', () => {
        const [manifest] = toAppManifests(
            [app({ name: 'agent', path: '/agent' })],
            'http://app.test:8150/cms',
        );
        expect(manifest?.url).toBe('http://app.test:8150/agent');
        expect(toAppManifests([app({ name: 'agent', path: '/agent' })])[0]?.url).toBe('/agent');
        expect(onPlatform('#', 'http://app.test')).toBe('#');
    });
});
