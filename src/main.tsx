import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import '@fontsource/cormorant-garamond/400.css'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/great-vibes/400.css'
import '@fontsource/montserrat/400.css'
import '@fontsource/montserrat/500.css'
import './index.css'
import App from './App'
import Admin from './components/Admin'

const Vista = new URLSearchParams(location.search).has('admin') ? Admin : App

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <Vista />
  </MotionConfig>,
)
