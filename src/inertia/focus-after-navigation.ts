import { router } from '@inertiajs/react';

export function focusMainAfterNavigation(): () => void {
    let initial = true;

    return router.on('navigate', () => {
        if (initial) {
            initial = false;
            return;
        }
        requestAnimationFrame(() => {
            const active = document.activeElement;
            if (active && active !== document.body && active.isConnected) return;
            document.getElementById('main-content')?.focus({ preventScroll: true });
        });
    });
}
