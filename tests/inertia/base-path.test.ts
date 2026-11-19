import { afterEach, describe, expect, it } from 'vitest';
import { prefixVisitUrl, setBasePath, stripBase, withBase } from '../../src/inertia/base-path.js';

describe('base path', () => {
    afterEach(() => setBasePath(''));

    it('leaves addresses alone at the root', () => {
        setBasePath('');
        expect(withBase('/settings')).toBe('/settings');
        expect(stripBase('/settings')).toBe('/settings');
    });

    it('prefixes application addresses under a prefix', () => {
        setBasePath('/cms');
        expect(withBase('/settings')).toBe('/cms/settings');
        expect(withBase('/')).toBe('/cms');
        expect(withBase('/api/v1/auth/logout')).toBe('/cms/api/v1/auth/logout');
    });

    it('strips the prefix back off for active-link checks', () => {
        setBasePath('/cms/');
        expect(stripBase('/cms')).toBe('/');
        expect(stripBase('/cms/settings')).toBe('/settings');
    });

    it('does not strip a sibling application that merely shares the letters', () => {
        setBasePath('/cms');
        expect(stripBase('/cmsx/settings')).toBe('/cmsx/settings');
        expect(stripBase('/crm/deals')).toBe('/crm/deals');
    });

    it('puts the prefix in front of visits written relative to the application', () => {
        setBasePath('/cms');
        const visit = new URL('http://app.test/pages/1/move?x=1');
        prefixVisitUrl(visit, 'http://app.test');
        expect(visit.href).toBe('http://app.test/cms/pages/1/move?x=1');

        const prefixed = new URL('http://app.test/cms/pages');
        prefixVisitUrl(prefixed, 'http://app.test');
        expect(prefixed.pathname).toBe('/cms/pages');

        const elsewhere = new URL('http://other.test/pages');
        prefixVisitUrl(elsewhere, 'http://app.test');
        expect(elsewhere.pathname).toBe('/pages');
    });
});
