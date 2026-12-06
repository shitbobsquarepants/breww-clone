"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROLE_PERMISSIONS = void 0;
exports.getPermissionsForRole = getPermissionsForRole;
exports.hasPermission = hasPermission;
exports.ROLE_PERMISSIONS = {
    owner: ['*'],
    brewer: [
        'recipes.read', 'recipes.write',
        'batches.read', 'batches.write', 'batches.package',
        'vessels.read', 'vessels.write',
        'stock.read', 'stock.write',
        'maintenance.read', 'maintenance.write',
        'qa.read', 'qa.write',
    ],
    sales: [
        'customers.read', 'customers.write',
        'orders.read', 'orders.write',
        'price-lists.read', 'price-lists.write',
        'leads.read', 'leads.write',
        'deals.read', 'deals.write',
    ],
    finance: [
        'invoices.read', 'invoices.write',
        'payments.read', 'payments.write',
        'credit-notes.read', 'credit-notes.write',
        'duty.read', 'duty.write',
        'batch-cost.read',
        'reports.read',
    ],
    distribution: [
        'delivery-runs.read', 'delivery-runs.write',
        'deliveries.read', 'deliveries.write',
        'containers.read', 'containers.write',
        'containers.scan',
        'returns.read', 'returns.write',
    ],
    taproom: [
        'orders.read', 'orders.write',
        'containers.read', 'containers.scan',
        'payments.read', 'payments.write',
    ],
};
function getPermissionsForRole(role) {
    return exports.ROLE_PERMISSIONS[role] ?? [];
}
function hasPermission(role, permission) {
    const perms = getPermissionsForRole(role);
    if (perms.includes('*'))
        return true;
    return perms.includes(permission);
}
//# sourceMappingURL=tenant.js.map