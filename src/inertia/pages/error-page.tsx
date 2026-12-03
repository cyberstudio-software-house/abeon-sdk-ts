import type { ReactNode } from 'react';
import { Button, Heading } from '@cyberstudio-software-house/ui';
import { Link } from '../link.js';
import { DocumentTitle } from '../document-title.js';

interface ErrorPageProps {
    code: string;
    title: string;
    description: ReactNode;
}

export function ErrorPage({ code, title, description }: ErrorPageProps) {
    return (
        <div className="min-h-screen flex items-center justify-center p-8 bg-background text-foreground">
            <DocumentTitle title={title} />
            <div className="max-w-md text-center space-y-4">
                <p className="text-body font-mono text-muted-foreground tracking-widest">{code}</p>
                <Heading level={1}>{title}</Heading>
                <p className="text-muted-foreground">{description}</p>
                <div className="pt-2">
                    <Button asChild>
                        <Link href="/">Wróć na stronę główną</Link>
                    </Button>
                </div>
            </div>
        </div>
    );
}

export function ForbiddenPage() {
    return (
        <ErrorPage
            code="403"
            title="Nie masz tu dostępu"
            description="Twoje konto nie ma uprawnień do tej strony. Jeśli to pomyłka, poproś administratora o nadanie dostępu."
        />
    );
}

export function NotFoundPage() {
    return (
        <ErrorPage
            code="404"
            title="Nie ma takiej strony"
            description="Strona, której szukasz, nie istnieje albo została przeniesiona."
        />
    );
}

export function ServerErrorPage() {
    return (
        <ErrorPage
            code="500"
            title="Coś poszło nie tak"
            description="Serwer napotkał nieoczekiwany błąd. Zespół został powiadomiony — spróbuj ponownie za chwilę."
        />
    );
}
