import { createContext, useContext, useEffect } from 'react';

export interface ChromePageState {
    title: string | null;
    actionsSlot: HTMLElement | null;
}

export interface ChromePageSetters {
    setTitle: (title: string | null) => void;
    setActionsSlot: (slot: HTMLElement | null) => void;
}

export const ChromePageContext = createContext<ChromePageState>({ title: null, actionsSlot: null });
export const ChromePageSettersContext = createContext<ChromePageSetters | null>(null);

export function useChromeTitle(title: string | null): void {
    const setters = useContext(ChromePageSettersContext);

    useEffect(() => {
        setters?.setTitle(title);
        return () => setters?.setTitle(null);
    }, [setters, title]);
}

export function useChromeActionsSlot(): HTMLElement | null {
    return useContext(ChromePageContext).actionsSlot;
}
