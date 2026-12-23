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
import { ChevronsUpDown } from 'lucide-react';
import { usePage } from '@inertiajs/react';
import { useApi, useCurrentApp, useTenant } from '@abeon/sdk-ts/react';
import type { AppDescriptor } from '@abeon/sdk-ts';
import { basePath, withBase } from './base-path.js';

interface TenantSwitcherProps {
    compact?: boolean;
    variant?: 'inline' | 'block';
    subtitle?: string;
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
    const api = useApi();
    const currentAppId = useCurrentApp();
    const platformUrl = usePage<{ abeon?: { platformUrl?: string | null } }>().props.abeon
        ?.platformUrl;

    const hasCurrentApp = async (): Promise<boolean> => {
        try {
            const response = await api.get<{ data: AppDescriptor[] }>('/api/v1/auth/apps');
            return (response?.data ?? []).some(
                (app) => app.name === currentAppId && (app.status ?? 'ready') === 'ready',
            );
        } catch {
            return false;
        }
    };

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
        } catch {
            toastError('Nie zmieniono organizacji', `Nie masz już dostępu do: ${name}.`);
            return;
        }
        toast({ title: 'Zmieniono organizację', description: name });
        window.location.assign(
            (await hasCurrentApp())
                ? withBase('/')
                : platformUrl
                  ? new URL(platformUrl).origin + '/'
                  : '/',
        );
    };
}

export function TenantSwitcher({
    compact = false,
    variant = 'inline',
    subtitle,
}: TenantSwitcherProps) {
    const { tenants, currentTenant, canSwitch, switching } = useTenant();
    const [open, setOpen] = useState(false);
    const switchOrganisation = useOrganisationSwitch();

    if (!currentTenant) {
        return null;
    }

    const block = variant === 'block';
    const badge = block ? (
        <span
            aria-hidden
            className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sidebar-primary font-display text-2xs font-bold text-sidebar-primary-foreground"
        >
            {currentTenant.logo_url ? (
                <img src={currentTenant.logo_url} alt="" className="h-full w-full object-cover" />
            ) : (
                initials(currentTenant.name)
            )}
        </span>
    ) : (
        <Avatar className="h-6 w-6 shrink-0">
            <AvatarFallback className="bg-sidebar-primary text-2xs font-semibold text-sidebar-primary-foreground">
                {initials(currentTenant.name)}
            </AvatarFallback>
        </Avatar>
    );
    const label = block ? (
        <span className="flex min-w-0 flex-1 flex-col text-left">
            <span className="truncate text-body font-semibold leading-tight text-sidebar-accent-foreground">
                {currentTenant.name}
            </span>
            {subtitle && (
                <span className="truncate text-caption text-sidebar-muted">{subtitle}</span>
            )}
        </span>
    ) : (
        <span className="truncate text-body font-medium">{currentTenant.name}</span>
    );
    const blockClass = 'flex w-full items-center gap-2.5 min-w-0 rounded-lg p-2';

    if (!canSwitch) {
        return (
            <div
                className={block ? blockClass : 'flex items-center gap-2 min-w-0'}
                title={currentTenant.name}
                data-testid="tenant-label"
            >
                {badge}
                {!compact && label}
            </div>
        );
    }

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    className={
                        block
                            ? `${blockClass} hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:opacity-60`
                            : 'flex items-center gap-2 min-w-0 rounded-md px-1 py-1 -mx-1 hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:opacity-60'
                    }
                    disabled={switching}
                    aria-label={`Bieżąca organizacja: ${currentTenant.name}. Zmień organizację.`}
                    data-testid="tenant-switcher"
                >
                    {badge}
                    {!compact && label}
                    {block && !compact && (
                        <ChevronsUpDown
                            className="h-3.5 w-3.5 shrink-0 text-sidebar-muted"
                            aria-hidden
                        />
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
                            <span className="ml-auto text-caption text-muted-foreground">
                                bieżąca
                            </span>
                        )}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
