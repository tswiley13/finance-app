import { StrictMode, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { useRegisterSW } from 'virtual:pwa-register/react'
import './index.css'
import App from './App.jsx'

// How long the app must have been backgrounded before we're allowed to apply a
// pending update (which reloads the page). A quick app-switch — glancing at a
// text, copying a number from another app — is far shorter than this, so coming
// right back NEVER reloads and you keep your place. Leaving the app for a while
// (or a cold start) is when a new build actually gets picked up.
const UPDATE_APPLY_AFTER_HIDDEN_MS = 15 * 60 * 1000 // 15 minutes

// Update strategy (why this is deferred, not immediate):
//   - We still want to avoid the stale-cached-build problem (an old layout or
//     old pay-period logic lingering after a deploy).
//   - But reloading the instant a new build is detected reloaded the page on
//     every single app-switch, losing the user's place. So: detect updates in
//     the background, but only APPLY (reload) when it won't interrupt — i.e.
//     when the app regains focus after being hidden long enough, or on a cold
//     start. registerType is 'prompt', so nothing reloads unless we say so.
function PwaAutoUpdate() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      const check = () => registration.update().catch(() => {})
      // Re-check for a newer build hourly (iOS PWAs don't reliably check on
      // their own). This only DETECTS; it never reloads on its own.
      setInterval(check, 60 * 60 * 1000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
    },
  })

  const hiddenAtRef = useRef(null)
  const needRefreshRef = useRef(false)
  needRefreshRef.current = needRefresh

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now()
        return
      }
      // Became visible. Apply a pending update only if we were away long enough
      // that a reload won't feel like we interrupted the user.
      const hiddenFor = hiddenAtRef.current ? Date.now() - hiddenAtRef.current : 0
      hiddenAtRef.current = null
      if (needRefreshRef.current && hiddenFor >= UPDATE_APPLY_AFTER_HIDDEN_MS) {
        updateServiceWorker(true) // posts SKIP_WAITING, then reloads to new build
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [updateServiceWorker])

  return null
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <PwaAutoUpdate />
      <App />
    </BrowserRouter>
  </StrictMode>,
)
