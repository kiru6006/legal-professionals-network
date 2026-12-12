import React, { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  Compass,
  Users,
  Briefcase,
  MessageSquare,
  Activity,
  User,
  ShieldCheck,
  Scale,
  Menu,
  X,
  Palette,
  Smartphone,
  Monitor
} from 'lucide-react'

export const AppLayout: React.FC = () => {
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobilePreview, setMobilePreview] = useState(false)

  const navItems = [
    { label: 'Discover', path: '/discover', icon: <Compass className="w-4 h-4 mr-2" /> },
    { label: 'Directory', path: '/directory', icon: <Scale className="w-4 h-4 mr-2" /> },
    { label: 'Network', path: '/network', icon: <Users className="w-4 h-4 mr-2" /> },
    { label: 'Services', path: '/services', icon: <Briefcase className="w-4 h-4 mr-2" /> },
    { label: 'Messages', path: '/messages', icon: <MessageSquare className="w-4 h-4 mr-2" /> },
    { label: 'AI Activity', path: '/activity', icon: <Activity className="w-4 h-4 mr-2" /> },
    { label: 'Design System', path: '/design-system', icon: <Palette className="w-4 h-4 mr-2 text-[#C70234]" /> },
  ]

  const mobileTabs = [
    { label: 'Discover', path: '/discover', icon: Compass },
    { label: 'Directory', path: '/directory', icon: Scale },
    { label: 'Network', path: '/network', icon: Users },
    { label: 'Services', path: '/services', icon: Briefcase },
    { label: 'Profile', path: '/profile', icon: User },
  ]

  const isPathActive = (path: string) =>
    location.pathname === path ||
    (path === '/discover' && (location.pathname === '/' || location.pathname === '/search'))

  return (
    <div
      className={
        mobilePreview
          ? 'min-h-screen bg-[#1E222A] py-4 px-2 flex flex-col items-center justify-start font-sans text-[#202124]'
          : 'min-h-screen bg-[#F5F7FB] flex flex-col font-sans text-[#202124]'
      }
    >
      {/* Desktop Mobile-Preview Bar */}
      {mobilePreview && (
        <div className="mb-3 flex items-center gap-3 text-xs text-slate-200 bg-slate-800/90 px-4 py-2 rounded-full border border-slate-700 shadow-md">
          <Smartphone className="w-3.5 h-3.5 text-[#FBBC05]" />
          <span className="font-medium">Mobile App Preview (430px · PWA / Capacitor Ready)</span>
          <button
            type="button"
            onClick={() => setMobilePreview(false)}
            className="ml-2 inline-flex items-center gap-1 bg-white text-slate-900 font-semibold px-2.5 py-1 rounded-full hover:bg-slate-100 transition-colors"
          >
            <Monitor className="w-3.5 h-3.5" />
            Exit Mobile View
          </button>
        </div>
      )}

      <div
        className={
          mobilePreview
            ? 'w-full max-w-[430px] h-[844px] bg-[#F5F7FB] rounded-[36px] border-[8px] border-slate-900 shadow-2xl overflow-hidden flex flex-col relative'
            : 'flex-1 flex flex-col w-full'
        }
      >
      {/* Top Crimson Editorial Accent Bar */}
      <div className="h-1 bg-gradient-to-r from-[#C70234] via-[#EA4335] to-[#FBBC05] w-full sticky top-0 z-50 shrink-0" />

      {/* Primary Navigation */}
      <header className="bg-white border-b border-[#DADCE0] sticky top-1 z-40 shadow-[0_1px_3px_rgba(60,64,67,0.06)] safe-top shrink-0">
        <div className={`max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 ${mobilePreview ? 'h-14' : 'h-14 md:h-16'} flex items-center justify-between`}>
          <div className="flex items-center space-x-2.5 sm:space-x-8">
            {/* Hamburger button for mobile & tablet */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`${mobilePreview ? '' : 'md:hidden'} p-2 rounded-lg text-[#5F6368] hover:text-[#202124] hover:bg-[#F1F3F4] transition-colors`}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link to="/discover" className="flex items-center space-x-2 group">
              <div className="w-8 h-8 rounded-lg bg-[#C70234] text-white flex items-center justify-center font-bold text-sm shadow-xs group-hover:bg-[#B6263A] transition-colors shrink-0">
                ⚖
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-sm sm:text-base tracking-tight text-[#202124] whitespace-nowrap">
                  LEGAL NETWORK
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C70234] -mt-0.5">
                  Tamil Nadu Bar
                </span>
              </div>
            </Link>

            {!mobilePreview && (
              <nav className="hidden md:flex space-x-1">
                {navItems.map((item) => {
                  const isActive = isPathActive(item.path)
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center px-3 py-1.5 rounded-lg text-xs lg:text-sm font-medium transition-colors ${isActive
                          ? 'bg-[#E8F0FE] text-[#1A73E8] font-semibold shadow-xs'
                          : 'text-[#5F6368] hover:text-[#202124] hover:bg-[#F1F3F4]'
                        }`}
                    >
                      {item.icon}
                      {item.label}
                    </Link>
                  )
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center space-x-1.5 sm:space-x-2.5">
            {/* Mobile quick icons for Messages & AI Activity */}
            <Link
              to="/messages"
              className={`${mobilePreview ? 'inline-flex' : 'inline-flex md:hidden'} p-2 rounded-lg text-[#5F6368] hover:bg-[#F1F3F4] ${location.pathname === '/messages' ? 'text-[#1A73E8] bg-[#E8F0FE]' : ''}`}
              aria-label="Messages"
            >
              <MessageSquare className="w-4 h-4" />
            </Link>
            <Link
              to="/activity"
              className={`${mobilePreview ? 'inline-flex' : 'inline-flex md:hidden'} p-2 rounded-lg text-[#5F6368] hover:bg-[#F1F3F4] ${location.pathname === '/activity' ? 'text-[#1A73E8] bg-[#E8F0FE]' : ''}`}
              aria-label="AI Activity"
            >
              <Activity className="w-4 h-4" />
            </Link>

            {/* Desktop Mobile App Preview Toggle */}
            {!mobilePreview && (
              <button
                type="button"
                onClick={() => setMobilePreview(true)}
                className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-[#5F6368] bg-[#F1F3F4] hover:bg-[#E8EAED] border border-[#DADCE0] px-2.5 py-1.5 rounded-lg transition-colors"
                title="Preview Mobile App View"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#C70234]" />
                <span>Mobile View</span>
              </button>
            )}

            {!mobilePreview && (
              <Link
                to="/directory"
                className="hidden sm:inline-flex items-center text-xs font-semibold text-[#188038] bg-[#E6F4EA] border border-[#34A853]/30 px-3 py-1.5 rounded-lg hover:bg-[#D4EDDA] transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 mr-1 text-[#34A853]" />
                Claim Profile
              </Link>
            )}

            {!mobilePreview && (
              <Link
                to="/profile"
                className={`hidden sm:flex items-center space-x-1.5 sm:space-x-2 text-xs font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border transition-colors ${location.pathname === '/profile'
                    ? 'border-[#1A73E8] text-[#1A73E8] bg-[#E8F0FE]'
                    : 'border-[#DADCE0] text-[#202124] bg-white hover:bg-[#F1F3F4]'
                  }`}
              >
                <User className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                <span className="truncate max-w-[100px] sm:max-w-none font-medium">Adv. Kirubakaran</span>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className={`${mobilePreview ? '' : 'md:hidden'} border-t border-[#DADCE0] bg-white px-4 pt-2 pb-4 space-y-1 shadow-sm`}>
            {navItems.map((item) => {
              const isActive = isPathActive(item.path)
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors ${isActive
                      ? 'bg-[#E8F0FE] text-[#1A73E8] font-semibold'
                      : 'text-[#5F6368] hover:bg-[#F1F3F4] hover:text-[#202124]'
                    }`}
                >
                  {item.icon}
                  {item.label}
                </Link>
              )
            })}
          </div>
        )}
      </header>

      {/* Main Container */}
      <main
        className={
          mobilePreview
            ? 'flex-1 overflow-y-auto px-3 py-4 pb-20'
            : 'flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 pb-24 md:pb-10'
        }
      >
        <Outlet />
      </main>

      {/* Desktop Footer */}
      {!mobilePreview && (
        <footer className="hidden md:block bg-white border-t border-[#DADCE0] py-6 text-xs text-[#80868B]">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>© 2026 Legal Network. Professional Network for Indian Legal Practitioners.</p>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
              <Link to="/design-system" className="text-[#5F6368] hover:text-[#C70234] flex items-center transition-colors font-semibold">
                <Palette className="w-3.5 h-3.5 mr-1 text-[#C70234]" />
                UI Design System Showcase
              </Link>
              <Link to="/activity" className="text-[#5F6368] hover:text-[#1A73E8] flex items-center transition-colors">
                <Activity className="w-3.5 h-3.5 mr-1 text-[#1A73E8]" />
                AI Activity & Transparency
              </Link>
              <Link to="/directory" className="text-[#5F6368] hover:text-[#202124] transition-colors">
                Advocate Directory
              </Link>
              <Link to="/profile" className="text-[#5F6368] hover:text-[#202124] transition-colors">
                Settings & Privacy
              </Link>
            </div>
          </div>
        </footer>
      )}

      {/* Mobile App Bottom Tab Bar (5 tabs, Capacitor/PWA-ready) */}
      <nav
        aria-label="Mobile navigation"
        className={`${
          mobilePreview
            ? 'absolute bottom-0 left-0 right-0'
            : 'md:hidden fixed bottom-0 left-0 right-0'
        } z-50 bg-white/95 backdrop-blur-md border-t border-[#DADCE0] safe-bottom shadow-[0_-2px_10px_rgba(0,0,0,0.06)]`}
      >
        <div className="grid grid-cols-5 h-16">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = isPathActive(tab.path)
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors min-h-[44px] ${
                  isActive ? 'text-[#C70234] font-semibold' : 'text-[#5F6368]'
                }`}
              >
                <span
                  className={`p-1.5 rounded-full transition-colors ${
                    isActive ? 'bg-[#FCE8EF] text-[#C70234]' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span>{tab.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
      </div>
    </div>
  )
}
