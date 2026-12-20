import { useCallback, useEffect, useState } from 'react'

/** Loads data when the page opens and gives back { data, loading, error, reload }. */
export function useApi(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })

  const load = useCallback(async () => {
    try {
      const data = await loader()
      setState({ data, loading: false, error: null })
    } catch (e) {
      setState((s) => ({ data: s.data, loading: false, error: e.message }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    load()
  }, [load])

  return { ...state, reload: load }
}
