import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useOrganisationSwitch } from '../../src/inertia/tenant-switcher.js';

const switchTenant = vi.fn();
const get = vi.fn();

vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ props: { abeon: { platformUrl: 'https://abeon.example/cms' } } }),
}));

vi.mock('@abeon/sdk-ts/react', () => ({
    useApi: () => ({ get }),
    useCurrentApp: () => 'cms',
    useTenant: () => ({
        tenants: [
            { id: 1, name: 'Veno-Med', current: true },
            { id: 4, name: 'Cyberstudio', current: false },
        ],
        currentTenant: { id: 1, name: 'Veno-Med', current: true },
        switchTenant,
    }),
}));

vi.mock('@cyberstudio-software-house/ui', () => ({ toast: vi.fn(), toastError: vi.fn() }));

const assign = vi.fn();

describe('useOrganisationSwitch', () => {
    beforeEach(() => {
        switchTenant.mockReset().mockResolvedValue(undefined);
        get.mockReset();
        assign.mockReset();
        vi.stubGlobal('location', { ...window.location, assign, hostname: 'abeon.example' });
    });

    afterEach(() => vi.unstubAllGlobals());

    it('reloads the application when the new organisation has it ready', async () => {
        get.mockResolvedValue({ data: [{ name: 'cms', status: 'ready' }] });
        const { result } = renderHook(() => useOrganisationSwitch());

        await act(() => result.current(4, 'Cyberstudio'));

        expect(switchTenant).toHaveBeenCalledWith(4);
        expect(assign).toHaveBeenCalledWith('/');
    });

    it('goes to the launcher when the new organisation has no instance of the application', async () => {
        get.mockResolvedValue({ data: [{ name: 'crm', status: 'ready' }] });
        const { result } = renderHook(() => useOrganisationSwitch());

        await act(() => result.current(4, 'Cyberstudio'));

        expect(assign).toHaveBeenCalledWith('https://abeon.example/');
    });

    it('goes to the launcher when the application list cannot be read', async () => {
        get.mockRejectedValue(new Error('404'));
        const { result } = renderHook(() => useOrganisationSwitch());

        await act(() => result.current(4, 'Cyberstudio'));

        expect(assign).toHaveBeenCalledWith('https://abeon.example/');
    });

    it('stays put when the switch is refused', async () => {
        switchTenant.mockRejectedValue(new Error('403'));
        const { result } = renderHook(() => useOrganisationSwitch());

        await act(() => result.current(4, 'Cyberstudio'));

        expect(assign).not.toHaveBeenCalled();
    });
});
