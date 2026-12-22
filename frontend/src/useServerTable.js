import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { errorMessage } from './i18n/errors.js'

const TYPING_DELAY_MS = 300

const sameFilters = (a, b) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].every((k) => (a[k] ?? '') === (b[k] ?? ''))
}

/**
 * State of a list that the backend filters, sorts and pages (a POST .../search endpoint).
 *
 *   const t = useServerTable({ url: '/api/audit/search', size: 15, initialSort: { key: 'createdAt', dir: 'desc' } })
 *   <input value={t.filters.keyword || ''} onChange={(e) => t.setFilter('keyword', e.target.value)} />
 *   <DataTable columns={...} rows={t.rows} server={t.server} />
 *
 * - setFilter(name, value): text boxes wait a moment after the last key press before asking the backend.
 *   Pass `true` as the third argument (selects, chips, dates) to ask at once.
 * - Changing a filter or the sort goes back to page 0.
 * - The previous rows stay on screen while a new page loads, so the table does not flash.
 * - `loading` is only true until the first answer arrives.
 */
export function useServerTable({ url, size = 10, initialFilters = {}, initialSort = { key: 'id', dir: 'desc' } }) {
  const initial = useRef(initialFilters)
  const [filters, setFilters] = useState(initialFilters) // what the inputs show
  const [applied, setApplied] = useState(initialFilters) // what was sent to the backend
  const appliedRef = useRef(initialFilters)
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState(initialSort)
  const [result, setResult] = useState({ data: null, loading: true, error: '' })
  const [tick, setTick] = useState(0)

  // Send the typed filters after a short pause
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!sameFilters(appliedRef.current, filters)) {
        appliedRef.current = filters
        setApplied(filters)
        setPage(0)
      }
    }, TYPING_DELAY_MS)
    return () => clearTimeout(timer)
  }, [filters])

  useEffect(() => {
    let cancelled = false
    setResult((r) => ({ ...r, loading: r.data === null, error: '' }))
    api
      .search(url, applied, { page, size, sortBy: sort.key, direction: sort.dir })
      .then((data) => {
        if (!cancelled) setResult({ data, loading: false, error: '' })
      })
      .catch((e) => {
        if (!cancelled) setResult((r) => ({ ...r, loading: false, error: errorMessage(e) }))
      })
    return () => {
      cancelled = true // an older answer must not replace a newer one
    }
  }, [url, applied, page, size, sort, tick])

  const setFilter = useCallback((name, value, immediate = false) => {
    setFilters((f) => ({ ...f, [name]: value }))
    if (immediate) {
      const next = { ...appliedRef.current, [name]: value }
      appliedRef.current = next
      setApplied(next)
      setPage(0)
    }
  }, [])

  const clearFilters = useCallback(() => {
    setFilters(initial.current)
    appliedRef.current = initial.current
    setApplied(initial.current)
    setPage(0)
  }, [])

  const changeSort = useCallback((key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
    setPage(0)
  }, [])

  const reload = useCallback(() => setTick((t) => t + 1), [])

  const { data, loading, error } = result
  return {
    rows: data ? data.content : [],
    data,
    loading,
    error,
    reload,
    filters,
    applied, // the filters that were really sent to the backend (inputs minus the typing delay)
    setFilter,
    clearFilters,
    hasFilters: !sameFilters(filters, initial.current),
    page,
    setPage,
    // pass this to <DataTable server={...}>
    server: data && {
      page: data.page,
      size: data.size,
      totalElements: data.totalElements,
      totalPages: data.totalPages,
      onPageChange: setPage,
      sort,
      onSortChange: changeSort,
    },
  }
}
