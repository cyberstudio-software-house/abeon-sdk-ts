import type {
    DataTableLabels,
    IconPickerLabels,
    NavItemActionsLabels,
    PinItemDialogLabels,
    SidebarPinnedSectionsLabels,
} from '@cyberstudio-software-house/ui';

export const DEFAULT_SECTION_LABEL = 'Przypięte';

export const ICON_PICKER_LABELS: Required<IconPickerLabels> = {
    trigger: 'Wybierz ikonę',
    searchPlaceholder: 'Szukaj ikony...',
    searchLabel: 'Szukaj ikony',
    empty: 'Nie znaleziono ikon',
};

export const PIN_DIALOG_LABELS: Required<PinItemDialogLabels> = {
    title: 'Przypnij do menu',
    description:
        'Pozycja pojawi się w przypiętej części menu, we wszystkich aplikacjach tej organizacji.',
    nameLabel: 'Nazwa',
    namePlaceholder: 'Nazwa pozycji',
    iconLabel: 'Ikona',
    changeIconButton: 'Zmień ikonę',
    sectionLabel: 'Sekcja',
    cancel: 'Anuluj',
    confirm: 'Przypnij',
    iconPicker: ICON_PICKER_LABELS,
};

export const NAV_ITEM_LABELS: Required<NavItemActionsLabels> = {
    triggerLabel: 'Akcje',
    pinAction: 'Przypnij do menu',
    unpinAction: 'Odepnij',
    pinDialog: PIN_DIALOG_LABELS,
};

export const PINNED_SECTIONS_LABELS: Required<SidebarPinnedSectionsLabels> = {
    unpin: 'Odepnij',
    dragHandle: 'Przeciągnij',
    renameSection: 'Zmień nazwę sekcji',
    removeSection: 'Usuń sekcję',
    save: 'Zapisz',
    cancel: 'Anuluj',
    addSection: 'Dodaj sekcję',
    newSectionPlaceholder: 'Nazwa sekcji',
    emptySectionHint: 'Przypnij pozycję z menu ⋯ albo przeciągnij tu pinezkę',
    emptyHint: 'Przypnij stronę z menu ⋯',
    dragInstructions:
        'Aby podnieść pinezkę, naciśnij spację lub Enter. Strzałkami przesuwasz ją, także do innej sekcji. Spacja lub Enter upuszcza, Escape anuluje.',
    moveMenu: 'Przenieś',
    moveUp: 'Przenieś wyżej',
    moveDown: 'Przenieś niżej',
    moveToSection: 'Przenieś do sekcji',
};

export const PIN_TOASTS = {
    pinned: 'Przypięto',
    unpinned: 'Odpięto',
    moved: 'Przeniesiono',
    sectionAdded: 'Dodano sekcję',
    sectionRemoved: 'Usunięto sekcję',
    sectionRemovedDetail: (label: string) =>
        `${label} — pinezki trafiły do „${DEFAULT_SECTION_LABEL}”`,
    undo: 'Cofnij',
    undone: 'Cofnięto',
    failed: 'Nie udało się zapisać',
} as const;

export const DATA_TABLE_LABELS: Required<DataTableLabels> = {
    selectedCount: (count) => `Zaznaczono: ${count}`,
    columnsTooltip: 'Kolumny',
    densityCompact: 'Gęsto',
    densityNormal: 'Normalnie',
    densityComfortable: 'Luźno',
    actionsHeader: 'Akcje',
    emptyState: 'Brak danych',
    pageSizeLabel: 'Pokaż:',
    pageSizeSeparator: 'z',
    prevPageTooltip: 'Poprzednia strona',
    nextPageTooltip: 'Następna strona',
    selectAllLabel: 'Zaznacz wszystko',
    selectRowLabel: (id) => `Zaznacz wiersz ${id}`,
    filterPlaceholder: 'filtruj…',
    densityLabel: 'Gęstość',
    filterLabel: (header) => `Filtruj: ${header}`,
    rowActionsLabel: (id) => `Więcej akcji: wiersz ${id}`,
    pageLabel: (page) => `Strona ${page}`,
    pageStatus: (page, totalPages) => `Strona ${page} z ${totalPages}`,
    sortStatus: (header, direction) =>
        `Sortowanie: ${header}, ${direction === 'asc' ? 'rosnąco' : 'malejąco'}`,
    resultsStatus: (count) => `Wyniki: ${count}`,
};

export function groupMenuLabel(label: string, count: number): string {
    const lastTwo = count % 100;
    const lastOne = count % 10;
    const noun =
        count === 1
            ? 'pozycja'
            : lastOne >= 2 && lastOne <= 4 && (lastTwo < 12 || lastTwo > 14)
              ? 'pozycje'
              : 'pozycji';

    return `${label} · ${count} ${noun}`;
}
