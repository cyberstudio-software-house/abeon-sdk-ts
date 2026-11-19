import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const src = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
    resolve: {
        alias: [
            { find: /^@abeon\/sdk-ts$/, replacement: `${src}/index.ts` },
            { find: /^@abeon\/sdk-ts\/(client|server|react|inertia)$/, replacement: `${src}/$1/index.ts` },
        ],
    },
    test: {
        environment: 'node',
        environmentMatchGlobs: [['tests/inertia/**', 'jsdom']],
        setupFiles: ['./tests/setup.ts'],
        include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'html'],
            include: ['src/**/*.ts', 'src/**/*.tsx'],
            exclude: ['src/**/index.ts', 'dist/**'],
        },
    },
});
