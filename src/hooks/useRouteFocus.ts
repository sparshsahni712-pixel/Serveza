import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
/** Moves focus to <main id="main"> after in-app navigation so keyboard and screen-reader users land on the new page. */
export function useRouteFocus() {
  const { pathname } = useLocation()
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    document.getElementById('main')?.focus()
  }, [pathname])
}
