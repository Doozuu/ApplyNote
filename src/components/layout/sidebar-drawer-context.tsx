'use client'

import { createContext, useContext } from 'react'

interface SidebarDrawerContextValue {
  isSidebarOpen: boolean
  toggleSidebar: () => void
  closeSidebar: () => void
}

const defaultValue: SidebarDrawerContextValue = {
  isSidebarOpen: false,
  toggleSidebar: () => {},
  closeSidebar: () => {},
}

const SidebarDrawerContext = createContext<SidebarDrawerContextValue>(defaultValue)

export function SidebarDrawerProvider({
  value,
  children,
}: {
  value: SidebarDrawerContextValue
  children: React.ReactNode
}) {
  return <SidebarDrawerContext.Provider value={value}>{children}</SidebarDrawerContext.Provider>
}

export function useSidebarDrawer() {
  return useContext(SidebarDrawerContext)
}
