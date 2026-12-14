import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import App from './App.jsx'
import { initClarity, clarityConsent } from './analytics/clarity.js'
import { initGA } from './analytics/ga.js'
import { initLinkedIn } from './analytics/linkedin.js'
import { initRB2B } from './analytics/rb2b.js'
// Keeps which channel sent this visitor (UTM links → first + latest touch) in
// the browser, so the quiz on the same domain can send it to the RPV
// dashboard and Kit. Runs when this module loads; never throws.
import { persistUtm } from './analytics/utmSource.js'
import { startConsent, getConsentSnapshot } from './consent/consent.js'
import CookieBanner from './consent/CookieBanner.jsx'

// Trackers load through the cookie banner: straight away for visitors outside
// the EU/EEA/UK/Switzerland (as before), only after "Accept" inside it.
// Same logic as the quiz (src/consent/consent.js is shared, keep equal).
// Each tracker starts on its own, so one failing never stops the others.
const run = (fn) => {
  try {
    fn()
  } catch {
    /* a tracker failed to start: the page and the other trackers carry on */
  }
}
startConsent({
  load() {
    run(initClarity) // Microsoft Clarity — heatmaps + recordings (same project as the quiz)
    if (getConsentSnapshot().consentRegion) run(() => clarityConsent(true))
    run(initGA) // GA4 — page views + traffic sources (same property as the quiz)
    run(initLinkedIn) // LinkedIn Insight Tag
    run(initRB2B) // RB2B visitor identification
    run(persistUtm) // keep this visit's UTM source for the quiz → dashboard + Kit
  },
  revoke() {
    run(() => clarityConsent(false))
  },
})

// Dev-only on-device DevTools (Eruda) — adds a floating inspector button,
// handy for inspecting/tweaking on a real phone over the LAN. The DEV
// guard + dynamic import means it's fully stripped from production builds.
if (import.meta.env.DEV) {
  import('eruda').then(({ default: eruda }) => eruda.init())
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <CookieBanner />
  </StrictMode>,
)
