import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Safety } from './components/Safety'
import { UpdateNote } from './components/UpdateNote'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UpdateNote />
    <Safety><App /></Safety>
  </StrictMode>,
)
