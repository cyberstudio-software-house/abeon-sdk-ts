/**
 * One entry of the permission catalogue (FR-20), as `GET /api/v1/auth/admin/permissions`
 * returns it: what a role in the current organisation may be built from.
 */
export interface PermissionEntry {
    /** `{app}.{resource}.{action}`, e.g. `cms.pages.publish`. */
    name: string;
    /** What the grant allows, for a screen. */
    label: string;
    /** The application that declared it, or `core` for Auth's own. */
    service: string;
}
