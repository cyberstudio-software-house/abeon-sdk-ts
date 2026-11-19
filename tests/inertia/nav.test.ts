import { describe, expect, it } from 'vitest';
import { isActiveHref, navAllowed, navItem } from '../../src/inertia/nav.js';

describe('isActiveHref', () => {
    it('matches the root only on exactly "/"', () => {
        expect(isActiveHref('/', '/')).toBe(true);
        expect(isActiveHref('/settings', '/')).toBe(false);
    });

    it('matches a section on its own path and on nested paths beneath it', () => {
        expect(isActiveHref('/settings', '/settings')).toBe(true);
        expect(isActiveHref('/settings/team/billing', '/settings')).toBe(true);
    });

    it('does not match a sibling that shares a prefix', () => {
        expect(isActiveHref('/settings-other', '/settings')).toBe(false);
    });
});

describe('navAllowed', () => {
    const only = (granted: string[]) => (permission: string) => granted.includes(permission);

    it('opens an ungated entry to everybody', () => {
        expect(navAllowed(undefined, only([]))).toBe(true);
    });

    it('opens an entry with any one of its permissions', () => {
        expect(navAllowed(['cms.forms.write', 'cms.forms.read'], only(['cms.forms.read']))).toBe(
            true,
        );
        expect(navAllowed('core.apps.manage', only(['cms.forms.read']))).toBe(false);
    });
});

describe('navItem', () => {
    it('keeps the icon name for pinning beside the resolved icon', () => {
        const item = navItem('home', 'Pulpit', '/', 'Home');
        expect(item.iconName).toBe('Home');
        expect(item.icon).toBeDefined();
    });
});
