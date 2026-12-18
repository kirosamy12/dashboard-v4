// ─── Roles ───────────────────────────────────────────────────────────────────

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN:       'admin',
  BRAND:       'brand',
}

export const ROLE_LABELS = {
  super_admin: { label: 'Super Admin', color: '#7c3aed', bg: '#f5f3ff' },
  admin:       { label: 'Admin',       color: '#1d4ed8', bg: '#eff6ff' },
  brand:       { label: 'Brand',       color: '#0369a1', bg: '#f0f9ff' },
}

// ─── Permissions ─────────────────────────────────────────────────────────────

export const PERMISSIONS = {
  MANAGE_USERS:         'manage_users',
  MANAGE_ROLES:         'manage_roles',
  ASSIGN_PERMISSIONS:   'assign_permissions',
  VIEW_AUDIT_LOG:       'view_audit_log',

  VIEW_ALL_ORDERS:      'view_all_orders',
  VIEW_OWN_ORDERS:      'view_own_orders',
  UPDATE_ORDER_STATUS:  'update_order_status',
  CANCEL_ORDER:         'cancel_order',
  REFUND_ORDER:         'refund_order',
  EXPORT_ORDERS:        'export_orders',
  ADD_ORDER_NOTE:       'add_order_note',

  VIEW_ALL_PRODUCTS:    'view_all_products',
  VIEW_OWN_PRODUCTS:    'view_own_products',
  CREATE_PRODUCT:       'create_product',
  EDIT_ANY_PRODUCT:     'edit_any_product',
  EDIT_OWN_PRODUCT:     'edit_own_product',
  DELETE_PRODUCT:       'delete_product',
  PUBLISH_PRODUCT:      'publish_product',
  DUPLICATE_PRODUCT:    'duplicate_product',

  VIEW_CATEGORIES:      'view_categories',
  MANAGE_CATEGORIES:    'manage_categories',

  VIEW_CUSTOMERS:       'view_customers',
  EDIT_CUSTOMER:        'edit_customer',
  BLOCK_CUSTOMER:       'block_customer',
  EXPORT_CUSTOMERS:     'export_customers',

  VIEW_INVENTORY:       'view_inventory',
  UPDATE_STOCK:         'update_stock',
  IMPORT_INVENTORY:     'import_inventory',
  EXPORT_INVENTORY:     'export_inventory',
  VIEW_STOCK_MOVEMENTS: 'view_stock_movements',

  VIEW_ALL_ANALYTICS:   'view_all_analytics',
  VIEW_OWN_ANALYTICS:   'view_own_analytics',
  EXPORT_REPORTS:       'export_reports',

  MANAGE_COUPONS:       'manage_coupons',
  VIEW_COUPONS:         'view_coupons',
  MANAGE_BANNERS:       'manage_banners',

  MANAGE_BRANDS:        'manage_brands',
  VIEW_ALL_BRANDS:      'view_all_brands',

  MANAGE_SETTINGS:      'manage_settings',
  VIEW_SETTINGS:        'view_settings',
  MANAGE_PAYMENT:       'manage_payment',
  MANAGE_SHIPPING:      'manage_shipping',
  MANAGE_MAINTENANCE:   'manage_maintenance',
}

export const ROLE_DEFAULTS = {
  super_admin: Object.values(PERMISSIONS),

  admin: [
    'view_all_orders','update_order_status','cancel_order','export_orders','add_order_note',
    'view_all_products','create_product','edit_any_product','delete_product','publish_product','duplicate_product',
    'view_categories','manage_categories',
    'view_customers','edit_customer','block_customer','export_customers',
    'view_inventory','update_stock','import_inventory','export_inventory','view_stock_movements',
    'view_all_analytics','export_reports',
    'manage_coupons','manage_banners',
    'view_all_brands',
    'view_settings',
  ],

  brand: [
    'view_own_orders','add_order_note',
    'view_own_products','create_product','edit_own_product','duplicate_product',
    'view_categories',
    'view_inventory',
    'view_own_analytics',
    'view_coupons',
  ],
}

// ─── Order Statuses ───────────────────────────────────────────────────────────

export const ORDER_STATUSES = {
  pending:   { label: 'قيد المعالجة', color: '#3b82f6', bg: '#eff6ff' },
  confirmed: { label: 'مؤكد',         color: '#7c3aed', bg: '#f5f3ff' },
  preparing: { label: 'جاري التحضير', color: '#d97706', bg: '#fffbeb' },
  shipped:   { label: 'تم الشحن',     color: '#ea580c', bg: '#fff7ed' },
  delivered: { label: 'تم التوصيل',   color: '#16a34a', bg: '#f0fdf4' },
  cancelled: { label: 'ملغي',         color: '#dc2626', bg: '#fef2f2' },
  refunded:  { label: 'مسترجع',       color: '#6b7280', bg: '#f9fafb' },
}

export const VALID_ORDER_TRANSITIONS = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['shipped',   'cancelled'],
  shipped:   ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded:  [],
}

export function canTransitionOrder(from, to) {
  return VALID_ORDER_TRANSITIONS[from]?.includes(to) ?? false
}

// ─── Product Statuses ─────────────────────────────────────────────────────────

export const PRODUCT_STATUSES = {
  active:  { label: 'نشط',   color: '#16a34a', bg: '#f0fdf4' },
  hidden:  { label: 'مخفي',  color: '#6b7280', bg: '#f9fafb' },
  draft:   { label: 'مسودة', color: '#d97706', bg: '#fffbeb' },
}

// ─── Payment Methods ──────────────────────────────────────────────────────────

export const PAYMENT_METHODS = {
  cash:       'الدفع عند الاستلام',
  card:       'بطاقة بنكية',
  wallet:     'محفظة إلكترونية',
  instalment: 'تقسيط',
}

// ─── Coupon Types ─────────────────────────────────────────────────────────────

export const COUPON_TYPES = {
  percentage:    'نسبة مئوية %',
  fixed:         'قيمة ثابتة (جم)',
  free_shipping: 'شحن مجاني',
}
