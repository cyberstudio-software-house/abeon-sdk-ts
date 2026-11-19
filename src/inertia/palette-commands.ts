import type { PaletteCommand } from '@cyberstudio-software-house/ui';
import type { AppDescriptor } from '@abeon/sdk-ts';
import type { ResolvedPin } from '@abeon/sdk-ts/client';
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
}

export interface ChromeCommandTargets {
    visit: (href: string) => void;
    assign: (url: string) => void;
}

export function buildChromeCommands(
    sources: ChromeCommandSources,
    targets: ChromeCommandTargets,
): Command[] {
    const follow = (_href: string, pin: ResolvedPin): void =>
        pin.target.kind === 'visit'
            ? targets.visit(pin.target.href)
            : targets.assign(pin.target.href);

    return [
        ...buildPinnedCommands(sources.pins, follow),
        ...buildNavCommands(sources.navItems, targets.visit),
        ...buildAppCommands(sources.apps, targets.assign),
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
