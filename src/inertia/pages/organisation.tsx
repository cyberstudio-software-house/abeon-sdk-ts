import { useEffect, useState, type FormEvent } from 'react';
import { useApi, useTenant } from '@abeon/sdk-ts/react';
import {
    AccentPicker,
    Button,
    Field,
    Input,
    PageSkeleton,
    isAccent,
    toast,
    toastError,
    type AccentName,
} from '@cyberstudio-software-house/ui';
import { PageHeader } from '../page-header.js';
import { Chrome } from '../chrome.js';
import { fieldErrorsOf, problemOf } from '../problem.js';

interface Organisation {
    id: number;
    name: string;
    slug: string;
    logo_url: string | null;
    accent: AccentName | null;
}

const PATH = '/api/v1/auth/admin/organisation';

export function AdminOrganisationPage() {
    const api = useApi();
    const tenant = useTenant();
    const [draft, setDraft] = useState<Organisation | null>(null);
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        api.get<{ data: Organisation }>(PATH)
            .then((response) =>
                setDraft({
                    ...response.data,
                    accent: isAccent(response.data.accent) ? response.data.accent : null,
                }),
            )
            .catch((err: unknown) =>
                toastError(
                    problemOf(err)?.title ?? 'Nie wczytano organizacji',
                    problemOf(err)?.detail ?? undefined,
                ),
            );
    }, [api]);

    const save = async (event: FormEvent) => {
        event.preventDefault();
        if (!draft) return;
        setBusy(true);
        setErrors({});
        try {
            await api.patch(PATH, {
                name: draft.name,
                logo_url: draft.logo_url || null,
                accent: draft.accent,
            });
            await tenant.refresh();
            toast({ title: 'Zapisano ustawienia organizacji' });
        } catch (err) {
            setErrors(fieldErrorsOf(err));
            toastError(
                problemOf(err)?.title ?? 'Nie zapisano ustawień organizacji',
                problemOf(err)?.detail ?? undefined,
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <Chrome>
            <div className="p-6 space-y-4 max-w-3xl">
                <PageHeader
                    title="Organizacja"
                    description="Nazwa, logo i profil motywu wspólne dla wszystkich aplikacji organizacji."
                />

                {!draft ? (
                    <PageSkeleton label="Wczytywanie organizacji…" rows={3} />
                ) : (
                    <form
                        onSubmit={save}
                        aria-label="Organizacja"
                        className="space-y-4 rounded-lg border bg-card p-4"
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field id="org-name" label="Nazwa" error={errors.name}>
                                <Input
                                    id="org-name"
                                    compact
                                    required
                                    maxLength={255}
                                    value={draft.name}
                                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                                />
                            </Field>
                            <Field
                                id="org-logo"
                                label="Adres logo"
                                hint="Opcjonalnie, https://…"
                                error={errors.logo_url}
                            >
                                <Input
                                    id="org-logo"
                                    compact
                                    type="url"
                                    value={draft.logo_url ?? ''}
                                    onChange={(e) =>
                                        setDraft({ ...draft, logo_url: e.target.value })
                                    }
                                />
                            </Field>
                        </div>
                        <div className="space-y-2">
                            <p className="text-body font-medium">Profil motywu</p>
                            <p className="text-caption text-muted-foreground">
                                Dla wszystkich w organizacji; każdy może go zmienić dla siebie w
                                Ustawieniach.
                            </p>
                            {errors.accent && (
                                <p role="alert" className="text-caption text-danger">
                                    {errors.accent}
                                </p>
                            )}
                            <AccentPicker
                                label="Profil motywu"
                                disabled={busy}
                                value={draft.accent ?? 'cyberstudio'}
                                onChange={(accent) =>
                                    setDraft({
                                        ...draft,
                                        accent: accent === 'cyberstudio' ? null : accent,
                                    })
                                }
                            />
                        </div>
                        <Button type="submit" size="sm" disabled={busy}>
                            Zapisz
                        </Button>
                    </form>
                )}
            </div>
        </Chrome>
    );
}
