export const fmtDate = (s) => (s ? String(s).replace('T', ' ').slice(0, 16) : '')
export const poNumber = (id) => `PO-${id}`

export const STATUS_TONE = { PENDING: 'amber', APPROVED: 'blue', SENT: 'blue', RECEIVED: 'green', REJECTED: 'red' }
export const MOVE_TONE = { IN: 'green', OUT: 'red', ADJUST: 'amber', TRANSFER_IN: 'blue', TRANSFER_OUT: 'blue' }
export const MOVE_LABEL = { IN: 'Received', OUT: 'Issued', ADJUST: 'Adjusted', TRANSFER_IN: 'Transfer in', TRANSFER_OUT: 'Transfer out' }

/** Total quantity of every product over all warehouses: { productId: total } */
export function totalsByProduct(levels) {
  const t = {}
  levels.forEach((l) => {
    t[l.product.id] = (t[l.product.id] || 0) + l.quantity
  })
  return t
}
