import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { startLoader } from './lib/loader.js'

startLoader()

// The pinned burn is built after first paint; a browser-restored scroll
// position mid-pin would make it snap into place. Always start at the top
// (done here, before anything paints, instead of in the lazy scroll.js).
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
