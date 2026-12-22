import { ApiError } from '../api.js'
import i18n, { LANGUAGES, DEFAULT_LANGUAGE } from './index.js'

/**
 * The backend answers errors with an English {"message": "..."} and the API contract must not change, so the UI
 * recognises the known messages and shows their translation (resource key apiErrors.<key>).
 * A message that is not listed here is shown as the backend wrote it: nothing is hidden.
 */
const EXACT = {
  'Wrong username or password': 'wrongLogin',
  'Please log in': 'pleaseLogin',
  'Your role is not allowed to do this': 'forbidden',
  'Your session has expired, please log in again': 'sessionExpired',
  'Invalid login token, please log in again': 'invalidToken',
  'This account no longer exists': 'accountGone',
  'User not found': 'userNotFound',
  'You cannot delete your own account': 'cannotDeleteSelf',
  'Enter a username and a password of at least 4 characters': 'userPasswordRequired',
  'Choose a valid role': 'roleRequired',
  'This username is already taken': 'usernameTaken',
  'Product code and name are required': 'productCodeNameRequired',
  'A product with this code already exists': 'productCodeExists',
  'Enter a minimum stock of 0 or more': 'minStockInvalid',
  'Minimum stock cannot be negative': 'minStockNegative',
  'Product not found': 'productNotFound',
  'Supplier name is required': 'supplierNameRequired',
  'Supplier not found': 'supplierNotFound',
  'Warehouse name is required': 'warehouseNameRequired',
  'Warehouse not found': 'warehouseNotFound',
  'Choose a product': 'chooseProduct',
  'Choose a warehouse': 'chooseWarehouse',
  'Choose a product and a warehouse': 'chooseProductAndWarehouse',
  'Choose both warehouses': 'chooseBothWarehouses',
  'Choose two different warehouses': 'differentWarehouses',
  'Quantity must be greater than 0': 'quantityPositive',
  'Counted quantity cannot be negative': 'countedNegative',
  'Write a reason for the adjustment': 'reasonRequired',
  'Purchase order not found': 'orderNotFound',
  'Choose a supplier': 'chooseSupplier',
  'Add at least one product to the order': 'orderNeedsItems',
  'Each item needs a product and a quantity above 0': 'itemNeedsProductQty',
  'Choose the warehouse that received the goods': 'chooseReceivingWarehouse',
}

/** Messages with a changing part: [pattern, key, function that turns the regex groups into translation values]. */
const PATTERNS = [
  [
    /^Not enough stock of (.+) in (.+) \(available: (\d+)\)$/,
    'notEnoughStock',
    ([product, warehouse, available]) => ({ product, warehouse, available: formatNumber(available) }),
  ],
  [
    /^This action is not allowed while the order is (\w+)$/,
    'orderStatusNotAllowed',
    ([status]) => ({ status: i18n.t(`status.${status}`, { defaultValue: status }) }),
  ],
  [/^Cannot sort by '(.+)'$/, 'cannotSortBy', ([field]) => ({ field })],
]

function formatNumber(value) {
  const locale = (LANGUAGES[i18n.language] || LANGUAGES[DEFAULT_LANGUAGE]).locale
  return new Intl.NumberFormat(locale).format(Number(value))
}

/** Translates a message that the backend sent (or leaves it as it is when it is not a known one). */
export function translateServerMessage(message) {
  if (!message) return ''
  if (EXACT[message]) return i18n.t(`apiErrors.${EXACT[message]}`)
  for (const [pattern, key, values] of PATTERNS) {
    const match = message.match(pattern)
    if (match) return i18n.t(`apiErrors.${key}`, values(match.slice(1)))
  }
  return message
}

/** The text to show for any error thrown by api.js (or anything else), in the active language. */
export function errorMessage(error) {
  if (error instanceof ApiError) {
    if (error.network) return i18n.t('errors.network')
    if (error.serverMessage) return translateServerMessage(error.serverMessage)
    return i18n.t('errors.requestFailed', { status: formatNumber(error.status) })
  }
  return i18n.t('errors.unknown')
}
