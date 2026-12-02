import type { PaletteCommand } from '@cyberstudio-software-house/ui';
import type { AppDescriptor, ThemePreference } from '@abeon/sdk-ts';
import type { PinTarget, ResolvedPin, ResolvedRecent } from '@abeon/sdk-ts/client';
import {
    buildAppCommands,
    buildNavCommands,
    buildPinnedCommands,
    type Command,
    type NavCommandItem,
} from '@abeon/sdk-ts/react';
import { resolveIcon } from './chrome-mappers.js';

export interface ChromeCommandSources {
    pins: readonly ResolvedPin[];
    navItems: NavCommandItem[];
    apps: readonly AppDescriptor[];
    organisations?: readonly { id: number; name: string; current?: boolean | null }[];
    recents?: readonly ResolvedRecent[];
}

export interface ChromeCommandTargets {
    visit: (href: string) => void;
    assign: (url: string) => void;
    setTheme?: (theme: ThemePreference) => void;
    switchOrganisation?: (id: number, name: string) => void;
}

const THEMES: [ThemePreference, string][] = [
    ['light', 'Motyw jasny'],
    ['dark', 'Motyw ciemny'],
    ['system', 'Motyw systemowy'],
];

function buildSettingsCommands(
    sources: ChromeCommandSources,
    targets: ChromeCommandTargets,
): Command[] {
    const { setTheme, switchOrganisation } = targets;

    const hasSettings = sources.navItems.some((item) => item.href === '/settings');

    return [
        ...(hasSettings
            ? []
            : [
                  {
                      id: 'chrome.settings',
                      title: 'Ustawienia',
                      group: 'Ustawienia',
                      icon: 'settings',
                      keywords: ['preferencje', 'konto'],
                      run: ({ close }) => {
                          close();
                          targets.visit('/settings');
                      },
                  } satisfies Command,
              ]),
        ...(setTheme
            ? THEMES.map(
                  ([theme, title]): Command => ({
                      id: `chrome.theme.${theme}`,
                      title,
                      group: 'Ustawienia',
                      icon: 'palette',
                      keywords: ['przełącz motyw', 'tryb', 'ciemny', 'jasny'],
                      run: ({ close }) => {
                          close();
                          setTheme(theme);
                      },
                  }),
              )
            : []),
        ...(switchOrganisation
            ? (sources.organisations ?? [])
                  .filter((organisation) => !organisation.current)
                  .map(
                      (organisation): Command => ({
                          id: `chrome.organisation.${organisation.id}`,
                          title: `Zmień organizację na ${organisation.name}`,
                          group: 'Organizacje',
                          icon: 'building-2',
                          keywords: ['organizacja', 'zmień organizację'],
                          run: ({ close }) => {
                              close();
                              switchOrganisation(organisation.id, organisation.name);
                          },
                      }),
                  )
            : []),
    ];
}

export function buildChromeCommands(
    sources: ChromeCommandSources,
    targets: ChromeCommandTargets,
): Command[] {
    const follow = (target: PinTarget): void =>
        target.kind === 'visit' ? targets.visit(target.href) : targets.assign(target.href);

    const recents = (sources.recents ?? []).map(
        (recent): Command => ({
            id: `recent.${recent.id}`,
            title: recent.title,
            group: 'Ostatnie',
            icon: 'clock',
            run: ({ close }) => {
                close();
                follow(recent.target);
            },
        }),
    );

    return [
        ...recents,
        ...buildPinnedCommands(sources.pins, (_href, pin) => follow(pin.target)),
        ...buildNavCommands(sources.navItems, targets.visit),
        ...buildAppCommands(sources.apps, targets.assign),
        ...buildSettingsCommands(sources, targets),
    ];
}

export function toPaletteCommand(command: Command, close: () => void): PaletteCommand {
    const provider = command.provider;

    return {
        id: command.id,
        title: command.title,
        subtitle: command.subtitle,
        group: command.group,
        icon: command.icon ? resolveIcon(command.icon) : null,
        keywords: command.keywords,
        shortcut: command.shortcut,
        score: command.score,
        run: command.run ? () => command.run?.({ close }) : undefined,
        provider: provider
            ? async (query: string) =>
                  (await provider(query)).map((c) => toPaletteCommand(c, close))
            : undefined,
    };
}
