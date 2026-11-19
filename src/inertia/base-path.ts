let base = '';

export function setBasePath(value: string | null | undefined): void {
    base = (value ?? '').replace(/\/+$/, '');
}

export function basePath(): string {
    return base;
}

export function withBase(path: string): string {
    if (base === '' || path === base || path.startsWith(base + '/')) {
        return path;
    }

    return path === '/' ? base : base + path;
}

export function stripBase(path: string): string {
    if (base === '' || (path !== base && !path.startsWith(base + '/'))) {
        return path;
    }

    return path.slice(base.length) || '/';
}

export function prefixVisitUrl(url: URL, origin: string): void {
    if (
        base === '' ||
        url.origin !== origin ||
        url.pathname === base ||
        url.pathname.startsWith(base + '/')
    ) {
        return;
    }

    url.pathname = base + url.pathname;
}
