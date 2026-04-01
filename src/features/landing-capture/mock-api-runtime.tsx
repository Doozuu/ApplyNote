'use client'

import { applications, assetDetails, assets, dashboardOverviewResponse, dashboardTodayResponse, dashboardUpdatesResponse, eventsResponse, notificationsResponse } from './mock-data'

declare global {
  interface Window {
    __landingCaptureOriginalFetch?: typeof window.fetch
  }
}

function buildJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  })
}

export function MockApiRuntime({ children }: { children: React.ReactNode }) {
  if (typeof window !== 'undefined') {
    if (!window.__landingCaptureOriginalFetch) {
      window.__landingCaptureOriginalFetch = window.fetch.bind(window)
    }

    window.fetch = async (input, init) => {
      const requestUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const url = new URL(requestUrl, window.location.origin)

      if (url.pathname === '/api/notifications') {
        return buildJsonResponse(notificationsResponse)
      }

      if (url.pathname === '/api/applications') {
        return buildJsonResponse({
          success: true,
          data: applications,
          meta: {
            page: 1,
            pageSize: 20,
            total: applications.length,
          },
        })
      }

      if (url.pathname === '/api/assets') {
        return buildJsonResponse({
          success: true,
          data: assets,
          meta: {
            page: 1,
            pageSize: 20,
            total: assets.length,
          },
        })
      }

      if (url.pathname.startsWith('/api/assets/')) {
        const assetId = url.pathname.split('/').at(-1) ?? ''
        const detail = assetDetails[assetId]
        if (detail) {
          return buildJsonResponse({
            success: true,
            data: detail,
          })
        }
      }

      if (url.pathname === '/api/dashboard/overview') {
        return buildJsonResponse(dashboardOverviewResponse)
      }

      if (url.pathname === '/api/dashboard/today') {
        return buildJsonResponse(dashboardTodayResponse)
      }

      if (url.pathname === '/api/dashboard/updates') {
        return buildJsonResponse(dashboardUpdatesResponse)
      }

      if (url.pathname === '/api/events') {
        return buildJsonResponse(eventsResponse)
      }

      if (url.pathname === '/api/notifications/read-all' || url.pathname.endsWith('/read')) {
        return buildJsonResponse({ success: true })
      }

      if (url.pathname.startsWith('/api/assets/') || url.pathname.startsWith('/api/applications/') || url.pathname === '/api/posting-parse') {
        return buildJsonResponse({ success: true, data: {} })
      }

      return window.__landingCaptureOriginalFetch!(input, init)
    }
  }

  return <>{children}</>
}

export function CaptureFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#EEF2F7] p-8">
      <div className="mx-auto w-[1280px] overflow-hidden rounded-[28px] border border-[#D8E0EA] bg-white shadow-[0_24px_80px_rgba(15,23,42,0.14)]">
        {children}
      </div>
    </div>
  )
}
