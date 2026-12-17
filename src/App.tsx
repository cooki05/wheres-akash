import { AnimatePresence } from 'framer-motion'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { BottomNav } from './components/BottomNav'
import { Page } from './components/Page'
import { DataProvider, usePublicData } from './lib/data'
import Home from './pages/Home'

const Calendar = lazy(() => import('./pages/Calendar'))
const Trips = lazy(() => import('./pages/Trips'))
const HangOut = lazy(() => import('./pages/HangOut'))
const AdminApp = lazy(() => import('./admin/AdminApp'))

function SampleBanner() {
  const { usingSample } = usePublicData()
  const { pathname } = useLocation()
  if (!usingSample || pathname.startsWith('/admin')) return null
  return <div className="bg-lime px-4 py-1.5 text-center text-xs font-semibold text-ink pt-safe">Preview mode · showing sample events</div>
}

function Nav() {
  const { pathname } = useLocation()
  return pathname.startsWith('/admin') ? null : <BottomNav />
}

function NotFound() {
  return (
    <Page>
      <div className="mt-24 text-center">
        <div className="text-5xl">🧭</div>
        <h1 className="mt-4 font-display text-2xl font-bold">Lost the trail</h1>
        <p className="mt-2 text-muted">This page doesn’t exist.</p>
        <Link to="/" className="btn-lime mt-6">Back home</Link>
      </div>
    </Page>
  )
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<div className="h-screen" />}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Home />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/hang-out" element={<HangOut />} />
          <Route path="/admin" element={<AdminApp />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <DataProvider>
      <BrowserRouter>
        <SampleBanner />
        <AnimatedRoutes />
        <Nav />
      </BrowserRouter>
    </DataProvider>
  )
}
