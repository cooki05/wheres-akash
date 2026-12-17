import { motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { useAdminAuth } from '../admin/useAdminAuth'
import { CalendarIcon, GearIcon, HomeIcon, PlaneIcon, WaveIcon } from './Icons'

const tabs = [
  { to: '/', label: 'Home', Icon: HomeIcon },
  { to: '/calendar', label: 'Calendar', Icon: CalendarIcon },
  { to: '/trips', label: 'Trips', Icon: PlaneIcon },
  { to: '/hang-out', label: 'Hang Out', Icon: WaveIcon },
]

export function BottomNav() {
  const { isAdmin } = useAdminAuth()
  const items = isAdmin ? [...tabs, { to: '/admin', label: 'Admin', Icon: GearIcon }] : tabs
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-ink/85 backdrop-blur-xl pb-safe">
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-2">
        {items.map(({ to, label, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink to={to} end={to === '/'} className="relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium">
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span layoutId="nav-pill" className="absolute top-1.5 h-8 w-14 rounded-full bg-lime/15" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
                  )}
                  <Icon className={`relative h-6 w-6 transition-colors ${isActive ? 'text-lime' : 'text-muted'}`} />
                  <span className={isActive ? 'text-white' : 'text-muted'}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
