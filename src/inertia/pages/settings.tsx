import {
    AccentPicker,
    Button,
    Heading,
    Switch,
    ToggleGroup,
    ToggleGroupItem,
    toast,
} from '@cyberstudio-software-house/ui';
import type { ThemePreference } from '@abeon/sdk-ts';
import { useApps, usePreferences } from '@abeon/sdk-ts/react';
import { Chrome } from '../chrome.js';
import { THEME_LABELS } from '../theme-toggle.js';
import { appLabel, usePinActions } from '../use-pin-actions.js';
import { PageHeader } from '../page-header.js';
import { useUserAccent } from '../use-accent.js';

export function SettingsPage() {
    const { preferences, update, saving } = usePreferences();
    const userAccent = useUserAccent();
    const pins = usePinActions();
    const { apps } = useApps();

    const sidebarCollapsed = preferences.chrome?.sidebarCollapsed ?? false;
    const theme: ThemePreference = preferences.chrome?.theme ?? 'system';
    const shortcuts = preferences.chrome?.shortcuts !== false;
    const nextUi = preferences.chrome?.nextUi === true;

    const toggleSidebarDefault = (next: boolean) => {
        void update({ chrome: { sidebarCollapsed: next } });
        toast({ title: next ? 'Menu startuje zwinięte' : 'Menu startuje rozwinięte' });
    };

    const grouped = pins.sections.map((section) => ({
        section,
        items: pins.pinned
            .filter(
                (p) =>
                    p.sectionId === section.id ||
                    (section.id === 'default' && !pins.sections.some((s) => s.id === p.sectionId)),
            )
            .sort((a, b) => a.order - b.order),
    }));

    return (
        <Chrome>
            <div className="space-y-4 max-w-3xl">
                <PageHeader
                    className="mb-0"
                    title="Moje preferencje"
                    description="Zapisywane dla Ciebie w tej organizacji i wspólne dla wszystkich jej aplikacji."
                />

                <section className="space-y-2">
                    <Heading level={2} size="lg">
                        Wygląd
                    </Heading>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium">Motyw</p>
                            <p className="text-body text-muted-foreground">
                                Jasny, ciemny albo zgodny z systemem.
                            </p>
                        </div>
                        <ToggleGroup
                            type="single"
                            variant="outline"
                            size="sm"
                            aria-label="Motyw"
                            disabled={saving}
                            value={theme}
                            onValueChange={(next) =>
                                next && void update({ chrome: { theme: next as ThemePreference } })
                            }
                        >
                            {THEME_LABELS.map(([value, { icon: Icon, text }]) => (
                                <ToggleGroupItem key={value} value={value} className="gap-1.5">
                                    <Icon className="h-4 w-4" aria-hidden />
                                    {text}
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>
                    </div>
                    <div className="space-y-2">
                        <div>
                            <p className="font-medium">Profil motywu</p>
                            <p className="text-body text-muted-foreground">
                                Twój wybór zastępuje kolor ustawiony dla organizacji.
                            </p>
                        </div>
                        <AccentPicker
                            label="Profil motywu"
                            disabled={saving}
                            value={userAccent}
                            inheritLabel="Jak organizacja"
                            onChange={(accent) => void update({ chrome: { accent } })}
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium">Nowy wygląd (beta)</p>
                            <p className="text-body text-muted-foreground">
                                Nowy układ pulpitu, list i edytora. Możesz wrócić w każdej chwili.
                            </p>
                        </div>
                        <Switch
                            checked={nextUi}
                            disabled={saving}
                            onCheckedChange={(next) => void update({ chrome: { nextUi: next } })}
                            aria-label="Nowy wygląd (beta)"
                        />
                    </div>
                </section>

                <section className="space-y-2">
                    <Heading level={2} size="lg">
                        Menu boczne
                    </Heading>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium">Zaczynaj zwinięte</p>
                            <p className="text-body text-muted-foreground">
                                Menu otwiera się jako pasek z ikonami.
                            </p>
                        </div>
                        <Switch
                            checked={sidebarCollapsed}
                            disabled={saving}
                            onCheckedChange={toggleSidebarDefault}
                            aria-label="Zaczynaj z zwiniętym menu"
                        />
                    </div>
                </section>

                <section className="space-y-2">
                    <Heading level={2} size="lg">
                        Klawiatura
                    </Heading>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-medium">Skróty klawiszowe (np. g p)</p>
                            <p className="text-body text-muted-foreground">
                                Litery wpisane poza polem tekstowym przenoszą do stron. Wyłącz,
                                jeśli korzystasz z czytnika ekranu lub sterowania głosem.
                            </p>
                        </div>
                        <Switch
                            checked={shortcuts}
                            disabled={saving}
                            onCheckedChange={(next) => void update({ chrome: { shortcuts: next } })}
                            aria-label="Skróty klawiszowe (np. g p)"
                        />
                    </div>
                </section>

                <section className="space-y-4">
                    <Heading level={2} size="lg">
                        Przypięte
                    </Heading>
                    {pins.pinned.length === 0 ? (
                        <p className="text-body text-muted-foreground">
                            Nic jeszcze nie przypięto. Najedź na pozycję menu i wybierz ⋯ → Przypnij
                            do menu.
                        </p>
                    ) : (
                        grouped.map(({ section, items }) => (
                            <div key={section.id} className="space-y-2">
                                <p className="text-label font-medium uppercase tracking-wider text-muted-foreground">
                                    {section.label}
                                </p>
                                {items.length === 0 ? (
                                    <p className="text-body text-muted-foreground">Pusta sekcja.</p>
                                ) : (
                                    <ul className="divide-y rounded-md border">
                                        {items.map((p) => (
                                            <li
                                                key={p.id}
                                                className="flex items-center justify-between p-3"
                                            >
                                                <div>
                                                    <p className="font-medium">{p.label}</p>
                                                    <p className="text-caption text-muted-foreground">
                                                        {p.app
                                                            ? appLabel(p.app, apps)
                                                            : 'nieznana aplikacja'}{' '}
                                                        · {p.href}
                                                    </p>
                                                </div>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => pins.unpin(p.id)}
                                                >
                                                    Odepnij
                                                </Button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        ))
                    )}
                </section>
            </div>
        </Chrome>
    );
}
