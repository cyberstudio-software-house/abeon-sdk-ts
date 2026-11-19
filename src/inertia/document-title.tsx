import { Head } from '@inertiajs/react';

export function DocumentTitle({ title }: { title: string }) {
    return <Head title={title} />;
}
