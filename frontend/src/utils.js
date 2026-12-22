// Display texts do not live here: they are in i18n/locales (status.*, movementType.*, auditActions.*, roles.*).
// This file only holds codes, colours and small helpers.

export const poNumber = (id) => `PO-${id}`

export const STATUS_TONE = { PENDING: 'amber', APPROVED: 'blue', SENT: 'blue', RECEIVED: 'green', REJECTED: 'red' }
export const MOVE_TONE = { IN: 'green', OUT: 'red', ADJUST: 'amber', TRANSFER_IN: 'blue', TRANSFER_OUT: 'blue' }
export const MOVE_TYPES = ['IN', 'OUT', 'ADJUST', 'TRANSFER_IN', 'TRANSFER_OUT']

/** Every action the backend writes to the audit log (the label is auditActions.<code> in the translation files). */
export const AUDIT_ACTION_CODES = [
  'LOGIN',
  'LOGOUT',
  'USER_ADDED',
  'USER_DELETED',
  'PRODUCT_ADDED',
  'MIN_STOCK_SET',
  'SUPPLIER_ADDED',
  'WAREHOUSE_ADDED',
  'STOCK_IN',
  'STOCK_OUT',
  'STOCK_ADJUST',
  'STOCK_TRANSFER_OUT',
  'STOCK_TRANSFER_IN',
  'PO_CREATED',
  'PO_APPROVED',
  'PO_REJECTED',
  'PO_SENT',
  'PO_RECEIVED',
]

/** Total quantity of every product over all warehouses: { productId: total } */
export function totalsByProduct(levels) {
  const t = {}
  levels.forEach((l) => {
    t[l.product.id] = (t[l.product.id] || 0) + l.quantity
  })
  return t
}
