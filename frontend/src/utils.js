export const fmtDate = (s) => (s ? String(s).replace('T', ' ').slice(0, 16) : '')
export const poNumber = (id) => `PO-${id}`

export const STATUS_TONE = { PENDING: 'amber', APPROVED: 'blue', SENT: 'blue', RECEIVED: 'green', REJECTED: 'red' }
export const MOVE_TONE = { IN: 'green', OUT: 'red', ADJUST: 'amber', TRANSFER_IN: 'blue', TRANSFER_OUT: 'blue' }
export const MOVE_LABEL = { IN: 'Received', OUT: 'Issued', ADJUST: 'Adjusted', TRANSFER_IN: 'Transfer in', TRANSFER_OUT: 'Transfer out' }

/** Every action the backend writes to the audit log: [value sent to the filter, label shown to the user]. */
export const AUDIT_ACTIONS = [
  ['LOGIN', 'Login'],
  ['LOGOUT', 'Logout'],
  ['USER_ADDED', 'User added'],
  ['PRODUCT_ADDED', 'Product added'],
  ['MIN_STOCK_SET', 'Minimum stock set'],
  ['SUPPLIER_ADDED', 'Supplier added'],
  ['WAREHOUSE_ADDED', 'Warehouse added'],
  ['STOCK_IN', 'Stock received'],
  ['STOCK_OUT', 'Stock issued'],
  ['STOCK_ADJUST', 'Stock adjusted'],
  ['STOCK_TRANSFER_OUT', 'Stock transfer out'],
  ['STOCK_TRANSFER_IN', 'Stock transfer in'],
  ['PO_CREATED', 'Order created'],
  ['PO_APPROVED', 'Order approved'],
  ['PO_REJECTED', 'Order rejected'],
  ['PO_SENT', 'Order sent'],
  ['PO_RECEIVED', 'Order received'],
]

/** Total quantity of every product over all warehouses: { productId: total } */
export function totalsByProduct(levels) {
  const t = {}
  levels.forEach((l) => {
    t[l.product.id] = (t[l.product.id] || 0) + l.quantity
  })
  return t
}
