import { useCallback, useMemo } from 'react';
import {
    ToastAction,
    toast,
    type PinItemPayload,
    type PinnedArrangement,
} from '@cyberstudio-software-house/ui';
import type { AppDescriptor, PinnedItem, PinnedSection } from '@abeon/sdk-ts';
import { useApps, useCurrentApp, usePinnedItems } from '@abeon/sdk-ts/react';
import {
    addPin,
    addSection,
    arrangePins,
    isPinnedIn,
    pinId,
    removePin,
    removeSection,
    renameSection,
    resolvePins,
    resolveSections,
    toSidebarPins,
    type ResolvedPin,
    type SidebarPin,
} from '@abeon/sdk-ts/client';
import { DEFAULT_SECTION_LABEL, PIN_TOASTS } from './labels.js';

export function appLabel(name: string, apps: readonly AppDescriptor[]): string {
    return apps.find((a) => a.name === name)?.label ?? name;
}

export function captionFor(
    pin: Pick<ResolvedPin, 'app'>,
    currentApp: string,
    apps: readonly AppDescriptor[],
): string | null {
    return pin.app === currentApp ? null : appLabel(pin.app, apps);
}

interface PinState {
    pinned: PinnedItem[];
    sections: PinnedSection[];
}

export function usePinActions() {
    const { pinned, sections, busy, savePins } = usePinnedItems();
    const { apps } = useApps();
    const currentApp = useCurrentApp() ?? 'app';

    const visibleSections = useMemo(
        () => resolveSections(sections, DEFAULT_SECTION_LABEL),
        [sections],
    );

    const save = useCallback(
        (
            next: Partial<PinState>,
            message: { title: string; description?: string },
            undoable = true,
        ) => {
            const before: PinState = { pinned, sections };
            void savePins(next);
            toast({
                title: message.title,
                description: message.description,
                action: undoable ? (
                    <ToastAction
                        altText={PIN_TOASTS.undo}
                        onClick={() => {
                            void savePins(before);
                            toast({ title: PIN_TOASTS.undone });
                        }}
                    >
                        {PIN_TOASTS.undo}
                    </ToastAction>
                ) : undefined,
            });
        },
        [pinned, sections, savePins],
    );

    const unpin = useCallback(
        (id: string) => {
            const pin = pinned.find((p) => p.id === id);
            save(
                { pinned: removePin(pinned, id) },
                { title: PIN_TOASTS.unpinned, description: pin?.label },
            );
        },
        [pinned, save],
    );

    return {
        pinned,
        busy,
        currentApp,
        sections: visibleSections,
        isPinned: (itemId: string) => isPinnedIn(pinned, currentApp, itemId),
        pin: (payload: PinItemPayload) =>
            save(
                { pinned: addPin(pinned, payload, currentApp) },
                { title: PIN_TOASTS.pinned, description: payload.label },
            ),
        unpin,
        unpinItem: (itemId: string) => unpin(pinId(currentApp, itemId)),
        arrange: (arrangement: PinnedArrangement[]) =>
            void savePins({ pinned: arrangePins(pinned, arrangement) }),
        addSection: (label: string) =>
            save(
                { sections: addSection(sections, label) },
                { title: PIN_TOASTS.sectionAdded, description: label },
                false,
            ),
        renameSection: (id: string, label: string) =>
            void savePins({ sections: renameSection(sections, id, label) }),
        removeSection: (id: string) => {
            const label = visibleSections.find((s) => s.id === id)?.label ?? '';
            save(removeSection(sections, pinned, id), {
                title: PIN_TOASTS.sectionRemoved,
                description: PIN_TOASTS.sectionRemovedDetail(label),
            });
        },
        sidebarPins: (isActive: (href: string) => boolean): SidebarPin[] =>
            toSidebarPins(resolvePins(pinned, currentApp, apps), isActive, (pin) =>
                captionFor(pin, currentApp, apps),
            ),
    };
}
