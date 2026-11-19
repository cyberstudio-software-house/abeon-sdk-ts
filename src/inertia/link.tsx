import type { ComponentProps } from 'react';
import { Link as InertiaLink } from '@inertiajs/react';
import { withBase } from './base-path.js';

export function Link({ href, ...props }: ComponentProps<typeof InertiaLink>) {
    return (
        <InertiaLink
            href={typeof href === 'string' && href.startsWith('/') ? withBase(href) : href}
            {...props}
        />
    );
}
