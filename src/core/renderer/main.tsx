import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { App } from './App'
import { steadyCss } from './motion/css'

steadyCss()

createRoot(document.getElementById('root')!).render(<App />)
