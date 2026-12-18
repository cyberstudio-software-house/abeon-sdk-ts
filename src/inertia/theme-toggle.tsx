import { Button } from '@cyberstudio-software-house/ui';
import { usePreferences } from '@abeon/sdk-ts/react';
import type { ThemePreference } from '@abeon/sdk-ts';
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';

const ORDER: ThemePreference[] = ['light', 'dark', 'system'];
const LABEL: Record<ThemePreference, { icon: LucideIcon; text: string }> = {
    light: { icon: Sun, text: 'Jasny' },
    dark: { icon: Moon, text: 'Ciemny' },
    system: { icon: Monitor, text: 'Systemowy' },
};

export const THEME_LABELS = ORDER.map((theme) => [theme, LABEL[theme]] as const);

interface ThemeToggleProps {
    compact?: boolean;
    onSidebar?: boolean;
}

export function ThemeToggle({ compact = false, onSidebar = true }: ThemeToggleProps) {
    const { preferences, update, saving } = usePreferences();
    const current: ThemePreference = preferences.chrome?.theme ?? 'system';
    const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length] as ThemePreference;

    const label = `Motyw: ${LABEL[current].text} (kliknij: ${LABEL[next].text.toLowerCase()})`;
    const Icon = LABEL[current].icon;
    const onClick = () => void update({ chrome: { theme: next } });

    if (compact) {
        return (
            <Button
                variant="ghost"
                size="icon"
                disabled={saving}
                onClick={onClick}
                aria-label={label}
                title={label}
                className={
                    onSidebar
                        ? 'focus-visible:ring-sidebar-ring focus-visible:ring-offset-sidebar'
                        : undefined
                }
            >
                <Icon className="h-4 w-4" aria-hidden />
            </Button>
        );
    }

    return (
        <Button variant="outline" disabled={saving} onClick={onClick} aria-label={label}>
            <Icon className="h-4 w-4" aria-hidden />
            <span className="ml-2">{LABEL[current].text}</span>
        </Button>
    );
}
