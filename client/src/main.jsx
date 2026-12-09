// client/src/main.jsx
// App yahin se start hota hai. Teen "wrapper" lage hain:
//   BrowserRouter = routing (pages) ka system
//   AuthProvider  = login ka data (token) poore app ko dena
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
