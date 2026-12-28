import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { UpdateNote } from './components/UpdateNote'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UpdateNote />
    <App />
  </StrictMode>,
)
