import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { DEFAULT_LANGUAGE, LANGUAGES } from './index.js'

const localeOf = (lng) => (LANGUAGES[lng] || LANGUAGES[DEFAULT_LANGUAGE]).locale

/**
 * Dates and numbers in the active language:
 *   const fmt = useFormat()
 *   fmt.number(1234)        // "1,234"    | "١٬٢٣٤"
 *   fmt.signedNumber(5)     // "+5"       | "‎+٥"   (zero has no sign)
 *   fmt.dateTime(isoString) // "Dec 21, 2026, 1:18 AM" | "٢١ ديسمبر ٢٠٢٦، ١:١٨ ص"
 *   fmt.date(isoString)
 * The backend sends dates without a time zone ("2026-12-21T01:18:00.915"): they are shown as the same wall-clock time.
 */
export function useFormat() {
  const { i18n } = useTranslation()
  const locale = localeOf(i18n.language)

  return useMemo(() => {
    const number = new Intl.NumberFormat(locale)
    const signed = new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' })
    const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })

    const formatDate = (value, formatter) => {
      if (value === null || value === undefined || value === '') return ''
      // Java sends up to 9 fraction digits; JavaScript reads 3
      const parsed = value instanceof Date ? value : new Date(String(value).replace(/(\.\d{3})\d+/, '$1'))
      return Number.isNaN(parsed.getTime()) ? String(value) : formatter.format(parsed)
    }
    const formatNumber = (formatter) => (n) => (n === null || n === undefined || n === '' ? '' : formatter.format(n))

    return {
      locale,
      number: formatNumber(number),
      signedNumber: formatNumber(signed),
      date: (value) => formatDate(value, date),
      dateTime: (value) => formatDate(value, dateTime),
    }
  }, [locale])
}
