import {
    Badge,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    DataList,
    DataListRow,
} from '@cyberstudio-software-house/ui';
import { PageHeader } from '../page-header.js';
import { useAuth, useTenant } from '@abeon/sdk-ts/react';
import { Chrome } from '../chrome.js';

export function ProfilePage() {
    const { user } = useAuth();
    const { currentTenant } = useTenant();

    const roles = user?.roles ?? [];
    const permissions = user?.permissions ?? [];

    return (
        <Chrome>
            <div className="space-y-4 max-w-3xl">
                <PageHeader
                    title="Profil"
                    description="Tożsamość Twojego konta. Te dane należą do usługi logowania i tutaj można je tylko przeglądać."
                />

                <Card>
                    <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-lead font-semibold">Tożsamość</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                        <DataList>
                            <DataListRow label="Imię i nazwisko">{user?.name ?? '—'}</DataListRow>
                            <DataListRow label="E-mail">{user?.email ?? '—'}</DataListRow>
                            <DataListRow label="ID użytkownika">{user?.id ?? '—'}</DataListRow>
                            <DataListRow label="Organizacja">
                                {currentTenant?.name ??
                                    (user?.org_id != null ? `#${user.org_id}` : '—')}
                            </DataListRow>
                        </DataList>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-lead font-semibold">Dostęp</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 p-4 pt-0">
                        <div className="space-y-2">
                            <p className="text-body font-medium">Role</p>
                            <div className="flex flex-wrap gap-1.5">
                                {roles.length > 0 ? (
                                    roles.map((role) => (
                                        <Badge key={role} variant="secondary">
                                            {role}
                                        </Badge>
                                    ))
                                ) : (
                                    <span className="text-body text-muted-foreground">—</span>
                                )}
                            </div>
                        </div>
                        <div className="space-y-2">
                            <p className="text-body font-medium">Uprawnienia</p>
                            <div className="flex flex-wrap gap-1.5">
                                {permissions.length > 0 ? (
                                    permissions.map((perm) => (
                                        <Badge key={perm} variant="outline">
                                            {perm}
                                        </Badge>
                                    ))
                                ) : (
                                    <span className="text-body text-muted-foreground">—</span>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </Chrome>
    );
}
