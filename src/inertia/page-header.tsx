import { useEffect, useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { Head } from '@inertiajs/react';
import { PageHeader as BasePageHeader } from '@cyberstudio-software-house/ui';
import { useChromeActionsSlot, useChromeTitle } from './chrome-page.js';

const WIDE = '(min-width: 768px)';

function useWide(): boolean {
    const [wide, setWide] = useState(() => window.matchMedia?.(WIDE)?.matches ?? true);

    useEffect(() => {
        const query = window.matchMedia?.(WIDE);
        if (!query) return;
        const onChange = () => setWide(query.matches);
        query.addEventListener('change', onChange);
        return () => query.removeEventListener('change', onChange);
    }, []);

    return wide;
}

export function PageHeader({ actions, ...props }: ComponentProps<typeof BasePageHeader>) {
    const slot = useChromeActionsSlot();
    const wide = useWide();
    const title = typeof props.title === 'string' ? props.title : null;
    useChromeTitle(title);
    const lifted = wide && slot !== null && actions != null;

    return (
        <>
            {title !== null && <Head title={title} />}
            <BasePageHeader {...props} actions={lifted ? undefined : actions} />
            {lifted && createPortal(actions, slot)}
        </>
    );
}
