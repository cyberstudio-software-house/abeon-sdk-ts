import { useEffect, useRef } from 'react';
import type { Command } from './command-registry.js';

const SEQUENCE_TIMEOUT_MS = 1000;

export function isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;

    return (
        target.isContentEditable ||
        target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]') !==
            null
    );
}

export function isModalOpen(): boolean {
    return document.querySelector('[aria-modal="true"], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [role="menu"][data-state="open"]') !== null;
}

export function useCommandShortcuts(commands: readonly Command[], enabled = true): void {
    const latest = useRef(commands);
    latest.current = commands;

    useEffect(() => {
        if (!enabled) return;

        let pressed: string[] = [];
        let timer: ReturnType<typeof setTimeout> | undefined;

        const reset = () => {
            pressed = [];
            clearTimeout(timer);
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (
                event.defaultPrevented ||
                event.isComposing ||
                event.ctrlKey ||
                event.metaKey ||
                event.altKey ||
                event.key.length !== 1 ||
                isEditableTarget(event.target) ||
                isModalOpen()
            ) {
                reset();
                return;
            }

            const bound = latest.current.filter((command) => command.shortcut && command.run);
            const match = (keys: string[]) => {
                const typed = keys.join(' ');
                return {
                    command: bound.find((command) => command.shortcut?.toLowerCase() === typed),
                    pending: bound.some((command) =>
                        command.shortcut?.toLowerCase().startsWith(typed + ' '),
                    ),
                };
            };

            const key = event.key.toLowerCase();
            let keys = [...pressed, key];
            let found = match(keys);
            if (!found.command && !found.pending && pressed.length > 0) {
                keys = [key];
                found = match(keys);
            }

            reset();
            if (found.command) {
                event.preventDefault();
                void found.command.run?.({ close: () => undefined });
            } else if (found.pending) {
                pressed = keys;
                timer = setTimeout(reset, SEQUENCE_TIMEOUT_MS);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => {
            reset();
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [enabled]);
}
