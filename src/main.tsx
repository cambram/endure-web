import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import '@fontsource/cinzel/500.css'
import '@fontsource/cinzel/700.css'
import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/700.css'
import './index.css'
import { AppShell } from './AppShell.tsx'
import { HomePage } from './HomePage.tsx'
import { LoginPage, RegisterPage, RequireAuth } from './AuthPages.tsx'
import { CampaignSetupPage } from './CampaignSetupPage.tsx'

const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      {
        element: <RequireAuth />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'campaign/new', element: <CampaignSetupPage /> },
        ],
      },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
