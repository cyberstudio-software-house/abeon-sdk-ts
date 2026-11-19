// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AbeonError, type User } from '../../src/index.js';
import { AbeonProvider, useAdminRoles, useAdminUsers } from '../../src/react/index.js';
import type { ApiClient } from '../../src/_internal/api-client-base.js';

const ADMIN: User = { id: '1', email: 'admin@abeon.dev', name: 'Dev Admin', roles: ['admin'], permissions: ['core.roles.manage'], org_id: 1 };

function fakeApi() {
    const get = vi.fn(async (path: string) => {
        if (path.endsWith('/admin/roles')) return { data: [{ name: 'admin', label: 'Administrator', permissions: ['core.users.manage'], system: true }] };
        if (path.endsWith('/admin/permissions')) return { data: [{ name: 'cms.pages.publish', label: 'Publikacja', service: 'cms' }] };
        if (path.includes('/admin/users')) return { data: [] };
        return { data: [] };
    });
    const post = vi.fn(async (path: string) => (path.endsWith('/admin/users') ? { data: { invitation: { link: 'https://x/i/abc', expires_at: '2026-11-13T00:00:00+00:00' } } } : { data: null }));
    const patch = vi.fn(async () => ({ data: null }));
    const put = vi.fn(async () => ({ data: null }));
    const del = vi.fn(async () => {
        throw new AbeonError({ type: 'https://api.abeon.pl/errors/conflict', title: 'Role is assigned', status: 409, detail: '1 member(s) hold this role.' });
    });
    const client: ApiClient = { request: (async () => null) as never, get: get as ApiClient['get'], post: post as ApiClient['post'], put: put as ApiClient['put'], patch: patch as ApiClient['patch'], delete: del as ApiClient['delete'] };
    return { client, get, post, patch, put, del };
}

const wrapper = (client: ApiClient) => ({ children }: { children: ReactNode }) => (
    <AbeonProvider apiClient={client} initialAuth={{ user: ADMIN }}>
        {children}
    </AbeonProvider>
);

describe('useAdminRoles', () => {
    it('loads the roles and the permission catalogue', async () => {
        const { client } = fakeApi();
        const { result } = renderHook(() => useAdminRoles(), { wrapper: wrapper(client) });

        await waitFor(() => expect(result.current.roles).toHaveLength(1));
        expect(result.current.permissions[0]?.name).toBe('cms.pages.publish');
    });

    it('fetches nothing for a screen whose user may not read roles', async () => {
        const { client, get } = fakeApi();
        renderHook(() => useAdminRoles({ autoLoad: false }), { wrapper: wrapper(client) });

        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(get).not.toHaveBeenCalledWith('/api/v1/auth/admin/roles');
    });

    it('creates and edits by name, and surfaces the refusal of a delete', async () => {
        const { client, post, patch } = fakeApi();
        const { result } = renderHook(() => useAdminRoles(), { wrapper: wrapper(client) });
        await waitFor(() => expect(result.current.roles).toHaveLength(1));

        await act(() => result.current.create({ name: 'writer', label: 'Redakcja', permissions: ['cms.pages.publish'] }));
        await act(() => result.current.update('writer', { permissions: [] }));
        expect(post).toHaveBeenCalledWith('/api/v1/auth/admin/roles', { name: 'writer', label: 'Redakcja', permissions: ['cms.pages.publish'] });
        expect(patch).toHaveBeenCalledWith('/api/v1/auth/admin/roles/writer', { permissions: [] });

        let caught: unknown;
        await act(async () => {
            await result.current.remove('writer').catch((err: unknown) => {
                caught = err;
            });
        });
        expect(caught).toBeInstanceOf(AbeonError);
        expect(result.current.error?.problem.title).toBe('Role is assigned');
    });
});

describe('useAdminUsers writes', () => {
    it('invites with roles and returns the one-time link, and replaces roles by name', async () => {
        const { client, post, put } = fakeApi();
        const { result } = renderHook(() => useAdminUsers(), { wrapper: wrapper(client) });

        let link: string | undefined;
        await act(async () => {
            link = (await result.current.invite({ email: 'new@veno-med.test', roles: ['cms-publisher'] })).invitation?.link;
        });
        await act(() => result.current.setRoles('5', ['cms-editor']));

        expect(link).toBe('https://x/i/abc');
        expect(post).toHaveBeenCalledWith('/api/v1/auth/admin/users', { email: 'new@veno-med.test', roles: ['cms-publisher'] });
        expect(put).toHaveBeenCalledWith('/api/v1/auth/admin/users/5/roles', { roles: ['cms-editor'] });
    });
});
