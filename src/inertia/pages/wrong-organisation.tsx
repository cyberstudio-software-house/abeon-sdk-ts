import { useEffect, useState } from 'react';
import { Button, Heading, Spinner } from '@cyberstudio-software-house/ui';
import { DocumentTitle } from '../document-title.js';
import { withBase } from '../base-path.js';

interface Organisation {
    id: number;
    name: string;
    current?: boolean | null;
}

export interface WrongOrganisationProps {
    organisationId: number | null;
}

type State =
    | { kind: 'loading' }
    | { kind: 'member'; target: Organisation; current: Organisation | undefined }
    | { kind: 'outsider'; current: Organisation | undefined }
    | { kind: 'switching'; target: Organisation }
    | { kind: 'failed' };

function xsrf(): string {
    return decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '');
}

export function WrongOrganisationPage({ organisationId }: WrongOrganisationProps) {
    const [state, setState] = useState<State>({ kind: 'loading' });

    useEffect(() => {
        let cancelled = false;
        fetch(withBase('/api/v1/auth/tenants'), {
            credentials: 'include',
            headers: { Accept: 'application/json' },
        })
            .then((response) =>
                response.ok ? response.json() : Promise.reject(new Error(String(response.status))),
            )
            .then((body: { data: Organisation[] }) => {
                if (cancelled) return;
                const current = body.data.find((organisation) => organisation.current);
                const target = body.data.find((organisation) => organisation.id === organisationId);
                setState(
                    target ? { kind: 'member', target, current } : { kind: 'outsider', current },
                );
            })
            .catch(() => !cancelled && setState({ kind: 'failed' }));

        return () => {
            cancelled = true;
        };
    }, [organisationId]);

    const switchTo = async (target: Organisation) => {
        setState({ kind: 'switching', target });
        const response = await fetch(withBase('/api/v1/auth/tenant'), {
            method: 'POST',
            credentials: 'include',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': xsrf(),
            },
            body: JSON.stringify({ org_id: target.id }),
        }).catch(() => null);

        if (response?.ok) {
            window.location.reload();
        } else {
            setState({ kind: 'failed' });
        }
    };

    const currentName =
        state.kind === 'member' || state.kind === 'outsider' ? state.current?.name : undefined;

    return (
        <div className="min-h-screen flex items-center justify-center p-8 bg-background text-foreground">
            <DocumentTitle title={'Inna organizacja'} />
            <div className="max-w-md text-center space-y-4" aria-live="polite">
                <p className="text-body font-mono text-muted-foreground tracking-widest">403</p>
                {state.kind === 'loading' && (
                    <>
                        <Heading level={1}>Ta aplikacja należy do innej organizacji</Heading>
                        <Spinner className="mx-auto" />
                    </>
                )}
                {(state.kind === 'member' || state.kind === 'switching') && (
                    <>
                        <Heading level={1}>
                            Ta aplikacja należy do organizacji {state.target.name}
                        </Heading>
                        <p className="text-muted-foreground">
                            {currentName ? (
                                <>Pracujesz teraz w organizacji {currentName}. </>
                            ) : null}
                            Przełącz organizację, żeby ją otworzyć. Wrócić możesz w każdej chwili z
                            menu organizacji.
                        </p>
                        <div className="pt-2">
                            <Button
                                onClick={() => switchTo(state.target)}
                                disabled={state.kind === 'switching'}
                            >
                                {state.kind === 'switching'
                                    ? 'Przełączam…'
                                    : `Przełącz na ${state.target.name}`}
                            </Button>
                        </div>
                    </>
                )}
                {state.kind === 'outsider' && (
                    <>
                        <Heading level={1}>Ta aplikacja należy do innej organizacji</Heading>
                        <p className="text-muted-foreground">
                            {currentName ? (
                                <>
                                    Aktywna jest organizacja {currentName}, która nie ma do niej
                                    dostępu.{' '}
                                </>
                            ) : null}
                            Jeśli potrzebujesz dostępu, poproś administratora tamtej organizacji o
                            zaproszenie.
                        </p>
                    </>
                )}
                {state.kind === 'failed' && (
                    <>
                        <Heading level={1}>Ta aplikacja należy do innej organizacji</Heading>
                        <p className="text-muted-foreground">
                            Nie udało się sprawdzić Twoich organizacji. Odśwież stronę, żeby
                            spróbować ponownie.
                        </p>
                        <div className="pt-2">
                            <Button variant="outline" onClick={() => window.location.reload()}>
                                Odśwież
                            </Button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
