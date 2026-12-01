import { useMemo, useState } from 'react';
import { useStore, useTenant } from '@abeon/sdk-ts/react';
import type { AppDescriptor } from '@abeon/sdk-ts';
import {
    PageSkeleton,
    Badge,
    Button,
    Card,
    CardContent,
    ConfirmDialog,
    EmptyState,
    SearchInput,
    cn,
    toast,
    toastError,
} from '@cyberstudio-software-house/ui';
import { PageHeader } from '../page-header.js';
import { Chrome } from '../chrome.js';
import { resolveIcon } from '../chrome-mappers.js';

type StatusFilter = 'all' | 'enabled' | 'available';

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: 'Wszystkie' },
    { id: 'enabled', label: 'Włączone' },
    { id: 'available', label: 'Dostępne' },
];

export function StorePage() {
    const { catalog, loading, error, setEnabled } = useStore();
    const { currentTenant } = useTenant();
    const [pending, setPending] = useState<Record<string, boolean>>({});
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState<StatusFilter>('all');
    const [category, setCategory] = useState('all');
    const [disabling, setDisabling] = useState<{ name: string; label: string } | null>(null);

    const categories = useMemo(
        () =>
            Array.from(
                new Set(catalog.map((app) => app.category).filter((c): c is string => !!c)),
            ).sort(),
        [catalog],
    );

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return catalog.filter((app) => {
            const enabled = app.enabled === true;
            if (status === 'enabled' && !enabled) return false;
            if (status === 'available' && enabled) return false;
            if (category !== 'all' && app.category !== category) return false;
            if (!q) return true;
            return [app.label, app.name, app.category]
                .filter(Boolean)
                .some((v) => v!.toLowerCase().includes(q));
        });
    }, [catalog, query, status, category]);

    const toggle = async (name: string, label: string, next: boolean) => {
        setPending((p) => ({ ...p, [name]: true }));
        try {
            await setEnabled(name, next);
            toast({
                title: `${next ? 'Włączono' : 'Wyłączono'} aplikację ${label}`,
                description: currentTenant?.name,
            });
        } catch {
            toastError(
                `Nie ${next ? 'włączono' : 'wyłączono'} aplikacji ${label}`,
                'Spróbuj ponownie za chwilę.',
            );
        } finally {
            setPending((p) => ({ ...p, [name]: false }));
        }
    };

    return (
        <Chrome>
            <div className="space-y-6">
                <PageHeader
                    title="Sklep z aplikacjami"
                    description={
                        currentTenant
                            ? `Zarządzasz aplikacjami organizacji ${currentTenant.name}. Dodana aplikacja pojawia się w przełączniku użytkowników tej organizacji, którzy mają do niej uprawnienia.`
                            : 'Dodaj aplikacje do swojej organizacji. Dodana aplikacja pojawia się w przełączniku dla użytkowników, którzy mają do niej uprawnienia.'
                    }
                />

                {loading && catalog.length === 0 ? (
                    <PageSkeleton label="Ładowanie katalogu…" rows={4} />
                ) : error ? (
                    <EmptyState
                        title="Nie udało się wczytać katalogu"
                        description={error.problem.detail ?? 'Spróbuj ponownie później.'}
                    />
                ) : catalog.length === 0 ? (
                    <EmptyState title="Brak aplikacji w katalogu" />
                ) : (
                    <>
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <SearchInput
                                    placeholder="Szukaj aplikacji…"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    onClear={() => setQuery('')}
                                    className="sm:w-80"
                                />
                                <div className="flex gap-2">
                                    {STATUS_FILTERS.map((f) => (
                                        <Button
                                            key={f.id}
                                            variant={status === f.id ? 'secondary' : 'ghost'}
                                            aria-pressed={status === f.id}
                                            size="sm"
                                            onClick={() => setStatus(f.id)}
                                        >
                                            {f.label}
                                        </Button>
                                    ))}
                                </div>
                            </div>

                            {categories.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        variant={category === 'all' ? 'secondary' : 'ghost'}
                                        aria-pressed={category === 'all'}
                                        size="sm"
                                        className="text-xs"
                                        onClick={() => setCategory('all')}
                                    >
                                        Wszystkie kategorie
                                    </Button>
                                    {categories.map((cat) => (
                                        <Button
                                            key={cat}
                                            variant={category === cat ? 'secondary' : 'ghost'}
                                            aria-pressed={category === cat}
                                            size="sm"
                                            className="text-xs"
                                            onClick={() => setCategory(cat)}
                                        >
                                            {cat}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {filtered.length === 0 ? (
                            <div className="py-16 text-center text-muted-foreground">
                                <p className="text-lg font-medium">Brak wyników</p>
                                <p className="text-sm">Spróbuj zmienić filtry lub wyszukiwanie.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {filtered.map((app) => (
                                    <AppCard
                                        key={app.name}
                                        app={app}
                                        busy={pending[app.name] ?? false}
                                        onToggle={(name, label, next) =>
                                            next
                                                ? void toggle(name, label, true)
                                                : setDisabling({ name, label })
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
            <ConfirmDialog
                open={disabling !== null}
                onOpenChange={(open) => !open && setDisabling(null)}
                variant="destructive"
                title={`Wyłączyć aplikację ${disabling?.label ?? ''}?`}
                description="Aplikacja zniknie z przełącznika wszystkich osób w organizacji. Dane zostają."
                confirmLabel="Wyłącz aplikację"
                onConfirm={() => {
                    if (disabling) void toggle(disabling.name, disabling.label, false);
                }}
            />
        </Chrome>
    );
}

function AppCard({
    app,
    busy,
    onToggle,
}: {
    app: AppDescriptor;
    busy: boolean;
    onToggle: (name: string, label: string, next: boolean) => void;
}) {
    const Icon = resolveIcon(app.icon);
    const enabled = app.enabled === true;
    const label = app.label ?? app.name;

    return (
        <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
            <CardContent className="flex flex-1 flex-col gap-4 pt-6">
                <div className="flex items-start gap-3">
                    <div
                        className={cn(
                            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                            enabled
                                ? 'bg-success-muted text-success-muted-foreground'
                                : 'bg-primary/10 text-primary',
                        )}
                    >
                        {Icon ? <Icon className="h-5 w-5" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold truncate">{label}</h3>
                        {app.category && (
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {app.category}
                            </p>
                        )}
                    </div>
                    <Badge variant={enabled ? 'success' : 'secondary'}>
                        {enabled ? 'Włączona' : 'Dostępna'}
                    </Badge>
                </div>

                <div className="mt-auto border-t pt-3">
                    <Button
                        variant="outline"
                        className="w-full"
                        disabled={busy}
                        onClick={() => onToggle(app.name, label, !enabled)}
                    >
                        {busy ? '…' : enabled ? 'Wyłącz' : 'Włącz'}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
