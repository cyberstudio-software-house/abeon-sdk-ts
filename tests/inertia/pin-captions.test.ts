import { describe, expect, it } from 'vitest';
import type { AppDescriptor } from '@abeon/sdk-ts';
import { appLabel, captionFor } from '../../src/inertia/use-pin-actions.js';

const crm: AppDescriptor = {
    name: 'crm',
    label: 'CRM',
    path: '/crm',
    icon: 'users',
    version: null,
    permissions: [],
    category: null,
    order: null,
    mode: null,
    fullscreen: null,
    enabled: true,
};

describe('pin captions', () => {
    it("names the owning application of another app's pin by its catalogue label", () => {
        expect(captionFor({ app: 'crm' }, 'boilerplate', [crm])).toBe('CRM');
    });

    it("adds nothing to this application's own pins", () => {
        expect(captionFor({ app: 'boilerplate' }, 'boilerplate', [crm])).toBeNull();
    });

    it('falls back to the technical name when the catalogue does not list the app', () => {
        expect(appLabel('finance', [crm])).toBe('finance');
    });
});
