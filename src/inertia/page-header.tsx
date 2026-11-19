import type { ComponentProps } from 'react';
import { Head } from '@inertiajs/react';
import { PageHeader as BasePageHeader } from '@cyberstudio-software-house/ui';

export function PageHeader(props: ComponentProps<typeof BasePageHeader>) {
    return (
        <>
            {typeof props.title === 'string' && <Head title={props.title} />}
            <BasePageHeader {...props} />
        </>
    );
}
