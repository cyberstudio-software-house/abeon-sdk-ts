import { useState } from 'react';
import {
    Avatar,
    AvatarFallback,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    toast,
    toastError,
} from '@cyberstudio-software-house/ui';
import { useTenant } from '@abeon/sdk-ts/react';
import { basePath } from './base-path.js';

interface TenantSwitcherProps {
    compact?: boolean;
}

function initials(name: string): string {
    return name
        .split(/\s+/)
        .map((s) => s.charAt(0))
        .slice(0, 2)
        .join('')
        .toUpperCase();
}

export function useOrganisationSwitch(): (orgId: number, name: string) => Promise<void> {
    const { tenants, currentTenant, switchTenant } = useTenant();

    return async (orgId: number, name: string) => {
        if (!currentTenant || orgId === currentTenant.id) {
            return;
        }

        const target = tenants.find((tenant) => tenant.id === orgId);

        if (target?.host !== undefined && target.host !== window.location.hostname) {
            window.location.assign(
                `${window.location.protocol}//${target.host}${window.location.port ? ':' + window.location.port : ''}${basePath() || '/'}`,
            );

            return;
        }
        try {
            await switchTenant(orgId);
            toast({ title: 'Zmieniono organizację', description: name });
        } catch {
            toastError('Nie zmieniono organizacji', `Nie masz już dostępu do: ${name}.`);
        }
    };
}

export function TenantSwitcher({ compact = false }: TenantSwitcherProps) {
    const { tenants, currentTenant, canSwitch, switching } = useTenant();
    const [open, setOpen] = useState(false);
    const switchOrganisation = useOrganisationSwitch();

    if (!currentTenant) {
        return null;
    }

    const badge = (
        <Avatar className="h-6 w-6 shrink-0">
            <AvatarFallback className="bg-sidebar-primary text-2xs font-semibold text-sidebar-primary-foreground">
                {initials(currentTenant.name)}
            </AvatarFallback>
        </Avatar>
    );

    if (!canSwitch) {
        return (
            <div
                className="flex items-center gap-2 min-w-0"
                title={currentTenant.name}
                data-testid="tenant-label"
            >
                {badge}
                {!compact && (
                    <span className="truncate text-body font-medium">{currentTenant.name}</span>
                )}
            </div>
        );
    }

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className="flex items-center gap-2 min-w-0 rounded-md px-1 py-1 -mx-1 hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:opacity-60"
                    disabled={switching}
                    aria-label={`Bieżąca organizacja: ${currentTenant.name}. Zmień organizację.`}
                    data-testid="tenant-switcher"
                >
                    {badge}
                    {!compact && (
                        <span className="truncate text-body font-medium">{currentTenant.name}</span>
                    )}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60">
                <DropdownMenuLabel>Organizacje</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {tenants.map((tenant) => (
                    <DropdownMenuItem
                        key={tenant.id}
                        onSelect={(event) => {
                            event.preventDefault();
                            setOpen(false);
                            void switchOrganisation(tenant.id, tenant.name);
                        }}
                        className="gap-2"
                        data-testid={`tenant-option-${tenant.slug}`}
                    >
                        <Avatar className="h-5 w-5 shrink-0">
                            <AvatarFallback className="text-2xs font-semibold">
                                {initials(tenant.name)}
                            </AvatarFallback>
                        </Avatar>
                        <span className="truncate">{tenant.name}</span>
                        {tenant.current && (
                            <span className="ml-auto text-caption text-muted-foreground">bieżąca</span>
                        )}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
