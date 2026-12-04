import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PublicRoute } from '../types/careerfit';
import { PWAInstallButton } from './PWAStatus';
import { ThemeToggleButton } from './ThemeToggleButton';

interface PublicNavbarProps {
  currentRoute: PublicRoute;
  onNavigate: (route: PublicRoute) => void;
  onEnterWorkspace: () => void;
}

export const PublicNavbar: React.FC<PublicNavbarProps> = ({
  currentRoute,
  onNavigate,
  onEnterWorkspace,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: { label: string; route: PublicRoute }[] = [
    { label: 'AI Builder', route: '/builder' },
    { label: 'Features', route: '/features' },
    { label: 'AI ATS Score', route: '/ats-checker' },
    { label: 'Resources', route: '/resources' },
  ];

  const handleNav = (route: PublicRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: CareerFit Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#5B46F6] rounded"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="6" fill="#2563EB" />
            <path
              d="M7.5 12.2L10.4 15.1L16.8 8.7"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="flex flex-col">
            <span className="font-display font-black text-lg tracking-tight text-[#111827] leading-tight">
              MicroRoadMap
            </span>
            <span className="text-[11px] font-bold text-[#2563EB] tracking-wide leading-none">
              CareerFit
            </span>
          </div>
        </button>

        {/* Zone 2: 5 Clean Public Navigation Links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          {navLinks.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  active
                    ? 'text-[#5B46F6] border-[#5B46F6]'
                    : 'text-[#4B5563] border-transparent hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + PWA Install (when available) + Primary CTA */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <ThemeToggleButton />
          <PWAInstallButton />
          <button
            type="button"
            onClick={onEnterWorkspace}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#5B46F6] hover:bg-[#4935E2] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Get Started Free →
          </button>
        </div>

        {/* Mobile theme toggle + menu trigger */}
        <div className="md:hidden flex items-center gap-2 shrink-0">
          <ThemeToggleButton />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5E7EB] bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`text-left px-3 py-2.5 min-h-[44px] rounded-lg text-sm font-medium ${
                  currentRoute === item.route
                    ? 'bg-[#F5F3FF] text-[#5B46F6]'
                    : 'text-[#374151] hover:bg-[#F9FAFB]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onEnterWorkspace();
              }}
              className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#5B46F6] rounded-lg"
            >
              Get Started Free →
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
