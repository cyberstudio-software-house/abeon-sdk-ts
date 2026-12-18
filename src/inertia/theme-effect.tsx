import { useEffect } from 'react';
import { usePreferences } from '@abeon/sdk-ts/react';
import type { ThemePreference } from '@abeon/sdk-ts';

export function ThemeEffect(): null {
    const { preferences } = usePreferences();
    const theme: ThemePreference = preferences.chrome?.theme ?? 'system';
    const nextUi = preferences.chrome?.nextUi !== false;

    useEffect(() => {
        const root = document.documentElement;
        if (nextUi) root.setAttribute('data-ui', 'next');
        else root.removeAttribute('data-ui');
    }, [nextUi]);

    useEffect(() => {
        const root = document.documentElement;
        const apply = (mode: 'light' | 'dark') => {
            root.classList.toggle('dark', mode === 'dark');
            const meta = document.querySelector('meta[name="theme-color"]');
            const background = getComputedStyle(root).getPropertyValue('--background').trim();
            if (meta && background) meta.setAttribute('content', `hsl(${background})`);
        };

        if (theme === 'light' || theme === 'dark') {
            apply(theme);
            return;
        }

        const mql = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => apply(mql.matches ? 'dark' : 'light');
        onChange();
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, [theme]);

    return null;
}

export function useNextUi(): boolean {
    return usePreferences().preferences.chrome?.nextUi !== false;
}
