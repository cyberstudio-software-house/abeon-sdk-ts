import { useState, type FormEvent } from 'react';
import type { PermissionEntry, Role } from '@abeon/sdk-ts';
import { useAdminRoles, useAuth } from '@abeon/sdk-ts/react';
import {
    Badge,
    Button,
    EmptyState,
    Field,
    Input,
    PageSkeleton,
    toast,
    RowActions,
} from '@cyberstudio-software-house/ui';
import { PageHeader } from '../page-header.js';
import { Chrome } from '../chrome.js';
import { problemOf } from '../problem.js';

const SERVICE_LABELS: Record<string, string> = { core: 'Platforma', cms: 'CMS' };

type Draft = { name: string; label: string; permissions: string[]; existing: boolean };

const blank: Draft = { name: '', label: '', permissions: [], existing: false };

function groupByService(permissions: PermissionEntry[]): [string, PermissionEntry[]][] {
    const groups = new Map<string, PermissionEntry[]>();
    for (const permission of permissions) {
        groups.set(permission.service, [...(groups.get(permission.service) ?? []), permission]);
    }

    return [...groups.entries()].sort(([a], [b]) =>
        a === 'core' ? -1 : b === 'core' ? 1 : a.localeCompare(b),
    );
}

function permissionCount(n: number): string {
    const tens = n % 100;
    const ones = n % 10;
    const word =
        n === 1
            ? 'uprawnienie'
            : ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)
              ? 'uprawnienia'
              : 'uprawnień';

    return `${n} ${word}`;
}

export function AdminRolesPage() {
    const { roles, permissions, loading, create, update, remove } = useAdminRoles();
    const { hasPermission } = useAuth();
    const [draft, setDraft] = useState<Draft | null>(null);
    const [busy, setBusy] = useState(false);

    const groups = groupByService(permissions);
    const labelOf = (name: string) => permissions.find((p) => p.name === name)?.label ?? name;
    const summary = (role: Role): string => {
        if (role.permissions.length === 0) return 'Bez uprawnień';
        const parts = groups
            .map(([service, entries]) => {
                const held = entries.filter((p) => role.permissions.includes(p.name)).length;
                return held === 0 ? null : `${SERVICE_LABELS[service] ?? service} ${held}/${entries.length}`;
            })
            .filter((part): part is string => part !== null);

        return [permissionCount(role.permissions.length), ...parts].join(' · ');
    };

    const run = async (action: () => Promise<void>, done: string) => {
        setBusy(true);
        try {
            await action();
            toast({ title: done });
            setDraft(null);
        } catch (err) {
            const problem = problemOf(err);
            toast({
                title: problem?.title ?? 'Nie udało się zapisać roli',
                description: problem?.detail,
            });
        } finally {
            setBusy(false);
        }
    };

    const save = (event: FormEvent) => {
        event.preventDefault();
        if (!draft) return;
        const input = { label: draft.label, permissions: draft.permissions };
        void run(
            () =>
                draft.existing ? update(draft.name, input) : create({ ...input, name: draft.name }),
            draft.existing ? 'Rola zapisana' : 'Rola utworzona',
        );
    };

    const toggle = (name: string, on: boolean) =>
        setDraft((d) =>
            d
                ? {
                      ...d,
                      permissions: on
                          ? [...d.permissions, name]
                          : d.permissions.filter((p) => p !== name),
                  }
                : d,
        );

    const edit = (role: Role) =>
        setDraft({
            name: role.name,
            label: role.label ?? role.name,
            permissions: role.permissions,
            existing: true,
        });

    return (
        <Chrome>
            <div className="space-y-4 max-w-5xl">
                <PageHeader
                    title="Role"
                    description="Rola to zestaw uprawnień, który przypisujesz użytkownikom. Zmiana roli działa u wszystkich, którzy ją mają; odebranie uprawnienia kończy ich sesje."
                    actions={
                        !draft && (
                            <Button size="sm" onClick={() => setDraft(blank)} disabled={loading}>
                                Nowa rola
                            </Button>
                        )
                    }
                />

                {draft && (
                    <form
                        onSubmit={save}
                        aria-label={draft.existing ? `Edycja roli ${draft.name}` : 'Nowa rola'}
                        className="space-y-4 rounded-lg border bg-card p-4"
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field id="role-label" label="Nazwa">
                                <Input
                                    compact
                                    id="role-label"
                                    required
                                    maxLength={120}
                                    value={draft.label}
                                    onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                                />
                            </Field>
                            <Field id="role-name" label="Identyfikator">
                                <Input
                                    compact
                                    id="role-name"
                                    required
                                    disabled={draft.existing}
                                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                                    maxLength={64}
                                    placeholder="np. redakcja"
                                    value={draft.name}
                                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                                />
                            </Field>
                        </div>
                        {groups.map(([service, entries]) => (
                            <fieldset key={service} className="space-y-2">
                                <legend className="text-sm font-medium">
                                    {SERVICE_LABELS[service] ?? service}{' '}
                                    <span className="font-normal text-muted-foreground">
                                        ({entries.filter((p) => draft.permissions.includes(p.name)).length}/
                                        {entries.length})
                                    </span>
                                </legend>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {entries.map((p) => {
                                        const held = hasPermission(p.name);
                                        return (
                                            <label
                                                key={p.name}
                                                className="flex items-start gap-2 text-sm"
                                                title={
                                                    held
                                                        ? p.name
                                                        : 'Nie masz tego uprawnienia, więc nie możesz go nadać'
                                                }
                                            >
                                                <input
                                                    type="checkbox"
                                                    className="mt-0.5 h-4 w-4 accent-primary"
                                                    checked={draft.permissions.includes(p.name)}
                                                    disabled={
                                                        !held && !draft.permissions.includes(p.name)
                                                    }
                                                    onChange={(e) =>
                                                        toggle(p.name, e.target.checked)
                                                    }
                                                    aria-label={p.label}
                                                />
                                                <span>{p.label}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </fieldset>
                        ))}
                        <div className="flex gap-2">
                            <Button type="submit" disabled={busy}>
                                Zapisz
                            </Button>
                            <Button type="button" variant="outline" onClick={() => setDraft(null)}>
                                Anuluj
                            </Button>
                        </div>
                    </form>
                )}

                {loading && roles.length === 0 ? (
                    <PageSkeleton label="Wczytywanie ról…" rows={3} />
                ) : roles.length === 0 ? (
                    <EmptyState title="Brak ról" description="Ta organizacja nie ma jeszcze ról." />
                ) : (
                    <ul className="divide-y rounded-lg border bg-card">
                        {roles.map((role) => (
                            <li
                                key={role.name}
                                className="flex items-center gap-3 px-3 py-2 hover:bg-muted/40"
                            >
                                <button
                                    type="button"
                                    className="min-w-0 flex-1 text-left"
                                    onClick={() => edit(role)}
                                >
                                    <span className="flex items-center gap-2">
                                        <span className="text-sm font-medium hover:underline">
                                            {role.label ?? role.name}
                                        </span>
                                        <span className="font-mono text-xs text-muted-foreground">
                                            {role.name}
                                        </span>
                                        {role.system && (
                                            <Badge
                                                variant="outline"
                                                className="px-1.5 py-0 text-2xs font-normal"
                                            >
                                                systemowa
                                            </Badge>
                                        )}
                                    </span>
                                    <span
                                        className="block text-xs text-muted-foreground"
                                        title={role.permissions.map(labelOf).join('\n')}
                                    >
                                        {summary(role)}
                                    </span>
                                </button>
                                <div className="flex shrink-0 items-center">
                                    <RowActions
                                        edit={{ label: 'Edytuj', onClick: () => edit(role) }}
                                        actions={
                                            role.system
                                                ? []
                                                : [
                                                      {
                                                          label: 'Usuń',
                                                          variant: 'danger',
                                                          disabled: busy,
                                                          onClick: () =>
                                                              void run(
                                                                  () => remove(role.name),
                                                                  'Rola usunięta',
                                                              ),
                                                      },
                                                  ]
                                        }
                                    />
                                    {role.system && <span aria-hidden className="w-[1.875rem]" />}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </Chrome>
    );
}
