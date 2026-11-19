import { useCallback, useContext, useEffect, useState } from 'react';
import { AbeonError } from '../errors.js';
import type { PermissionEntry } from '../types/permission-entry.js';
import type { Role } from '../types/role.js';
import { AbeonContext } from './context.js';
import { useApi } from './use-api.js';

export interface RoleInput {
    name: string;
    label: string;
    permissions: string[];
}

export interface UseAdminRolesOptions {
    path?: string;
    /** Fetch on mount and on a tenant switch. Default `true`; `false` for a screen whose user may not read roles. */
    autoLoad?: boolean;
}

export interface UseAdminRolesReturn {
    /** Roles of the **current** organisation. */
    roles: Role[];
    /** What a role here may be built from: `core.*` and the organisation's applications. */
    permissions: PermissionEntry[];
    loading: boolean;
    error: AbeonError | null;
    refresh: () => Promise<void>;
    create: (input: RoleInput) => Promise<void>;
    /** `name` is the role's identity and does not change. Removing a grant ends the holders' sessions. */
    update: (name: string, input: Partial<Omit<RoleInput, 'name'>>) => Promise<void>;
    /** Refused (409) for system roles and for a role somebody holds. */
    remove: (name: string) => Promise<void>;
}

/**
 * The role editor of the current organisation (FR-20, `core.roles.manage`). Writes reject
 * with the server's `AbeonError` so a screen can show its `problem.detail` — the 409s for
 * system roles, held roles and the last administrator, the 403 for granting what the
 * editor does not hold — and refresh the list afterwards.
 */
export function useAdminRoles(options: UseAdminRolesOptions = {}): UseAdminRolesReturn {
    const path = options.path ?? '/api/v1/auth/admin';
    const autoLoad = options.autoLoad ?? true;
    const api = useApi();
    const tenantEpoch = useContext(AbeonContext)?.tenantEpoch ?? 0;
    const [roles, setRoles] = useState<Role[]>([]);
    const [permissions, setPermissions] = useState<PermissionEntry[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<AbeonError | null>(null);

    const refresh = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [roleList, catalogue] = await Promise.all([
                api.get<{ data: Role[] }>(`${path}/roles`),
                api.get<{ data: PermissionEntry[] }>(`${path}/permissions`),
            ]);
            setRoles(Array.isArray(roleList?.data) ? roleList.data : []);
            setPermissions(Array.isArray(catalogue?.data) ? catalogue.data : []);
        } catch (err) {
            setError(toAbeonError(err));
        } finally {
            setLoading(false);
        }
    }, [api, path]);

    const write = useCallback(
        async (call: () => Promise<unknown>) => {
            try {
                await call();
            } catch (err) {
                setError(toAbeonError(err));
                throw err;
            }
            await refresh();
        },
        [refresh],
    );

    const create = useCallback((input: RoleInput) => write(() => api.post(`${path}/roles`, input)), [api, path, write]);
    const update = useCallback(
        (name: string, input: Partial<Omit<RoleInput, 'name'>>) => write(() => api.patch(`${path}/roles/${encodeURIComponent(name)}`, input)),
        [api, path, write],
    );
    const remove = useCallback((name: string) => write(() => api.delete(`${path}/roles/${encodeURIComponent(name)}`)), [api, path, write]);

    useEffect(() => {
        if (autoLoad) {
            void refresh();
        }
    }, [autoLoad, refresh, tenantEpoch]);

    return { roles, permissions, loading, error, refresh, create, update, remove };
}

function toAbeonError(err: unknown): AbeonError {
    return err instanceof AbeonError
        ? err
        : new AbeonError({ type: 'about:blank', title: 'Administration request failed', status: 0, detail: err instanceof Error ? err.message : String(err) });
}
