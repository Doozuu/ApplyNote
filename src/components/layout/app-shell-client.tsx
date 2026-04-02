'use client'

import { useEffect, useState } from 'react'
import { AppSidebar } from './app-sidebar'
import { SidebarDrawerProvider } from './sidebar-drawer-context'

interface AppShellClientProps {
  children: React.ReactNode
  userName?: string | null
  userEmail?: string | null
}

export function AppShellClient({ children, userName, userEmail }: AppShellClientProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  useEffect(() => {
    if (!isSidebarOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSidebarOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSidebarOpen])

  return (
    <SidebarDrawerProvider
      value={{
        isSidebarOpen,
        toggleSidebar: () => setIsSidebarOpen((prev) => !prev),
        closeSidebar: () => setIsSidebarOpen(false),
      }}
    >
      <div className="flex h-screen overflow-hidden bg-[var(--color-surface)]">
        <div className="hidden md:flex">
          <AppSidebar userName={userName} userEmail={userEmail} />
        </div>

        {isSidebarOpen ? (
          <>
            <div
              className="fixed inset-0 z-[79] bg-[rgba(15,17,23,0.45)] md:hidden"
              onClick={() => setIsSidebarOpen(false)}
              aria-hidden="true"
            />
            <div className="fixed inset-y-0 left-0 z-[80] w-[240px] max-w-[82vw] md:hidden">
              <AppSidebar
                userName={userName}
                userEmail={userEmail}
                mobile
                onNavigate={() => setIsSidebarOpen(false)}
              />
            </div>
          </>
        ) : null}

        <main className="flex min-w-0 flex-1 flex-col overflow-auto">{children}</main>
      </div>
    </SidebarDrawerProvider>
  )
}
