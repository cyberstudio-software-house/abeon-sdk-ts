import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PageHeader } from '../../src/inertia/page-header.js';

vi.mock('@inertiajs/react', () => ({
    Head: ({ title }: { title: string }) => {
        document.title = `${title} · Abeon`;
        return null;
    },
}));

describe('PageHeader', () => {
    it('names the browser tab after the page heading', () => {
        render(<PageHeader title="Strony" />);

        expect(screen.getByRole('heading', { level: 1, name: 'Strony' })).toBeInTheDocument();
        expect(document.title).toBe('Strony · Abeon');
    });
});
