export const ROLE_PERMISSIONS = {
  'Super Admin': ['*'],
  'Hotel Owner': ['*'],
  'Hotel Manager': [
    'overview', 'front_office', 'billing', 'operations', 'inventory', 'finance', 'hr', 'reports', 'admin_limited',
  ],
  'Receptionist': ['overview', 'front_office', 'billing_view', 'operations_view'],
  'Billing Operator': ['overview', 'front_office_view', 'billing', 'finance_cash', 'reports_sales'],
  'Restaurant Cashier': ['overview', 'pos', 'tables', 'kds', 'billing_pos'],
  'Kitchen Staff': ['kds', 'operations_kitchen', 'inventory_view'],
  'Housekeeping Staff': ['overview', 'housekeeping', 'laundry', 'maintenance_view'],
  'Accountant': ['overview', 'billing', 'finance', 'reports', 'inventory_view'],
  'Inventory Manager': ['overview', 'inventory', 'operations_kitchen', 'reports_inventory'],
};

export const canAccessSection = (role, sectionKey) => {
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role] || [];
  if (perms.includes('*')) return true;
  return perms.includes(sectionKey);
};

export const getDefaultRouteForRole = (role) => {
  switch (role) {
    case 'Kitchen Staff':
      return '/operations/kitchen';
    case 'Restaurant Cashier':
      return '/billing/restaurant-pos';
    case 'Housekeeping Staff':
      return '/operations/housekeeping';
    default:
      return '/dashboard';
  }
};
