import React, { useEffect, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  DECEMBER_EVENT_CONFIG,
  formatIstShortDateTime,
  getEventCountdown,
} from '../lib/decemberEvent';
import { CLUB_CONTACT_EMAIL } from '../lib/firebase';
import type { PageRoute } from '../lib/types';

interface LayoutProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  children: React.ReactNode;
}

const PRIMARY_NAV: { route: PageRoute; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'december-event', label: 'Dec Event' },
  { route: 'about', label: 'About WMC' },
  { route: 'events', label: 'Events' },
  { route: 'auditions', label: 'Auditions' },
  { route: 'members', label: 'Profiles' },
  { route: 'donate', label: 'Donate Us' },
];

const FULL_DIRECTORY_LINKS: { route: PageRoute; label: string; group: string }[] = [
  { route: 'home', label: 'Home', group: 'Club' },
  { route: 'about', label: 'About WMC', group: 'Club' },
  { route: 'members', label: 'Participant Profiles', group: 'Club' },
  { route: 'contact', label: 'Contact', group: 'Club' },
  { route: 'december-event', label: 'December 2026 Event (WMC × EMC)', group: 'Programs' },
  { route: 'events', label: 'All Events', group: 'Programs' },
  { route: 'winter-festival', label: 'Winter Music Festival', group: 'Programs' },
  { route: 'auditions', label: 'Auditions', group: 'Programs' },
  { route: 'past-events', label: 'Past Events Archive', group: 'Programs' },
  { route: 'certificates', label: 'Certificates & Verification', group: 'Services' },
  { route: 'donate', label: 'Donate Us', group: 'Services' },
  { route: 'profile', label: 'My Profile', group: 'Services' },
  { route: 'admin', label: 'Admin Dashboard', group: 'Services' },
];

const DEADLINE_SHORT_IST = formatIstShortDateTime(DECEMBER_EVENT_CONFIG.closesIso);

export const Layout: React.FC<LayoutProps> = ({ currentRoute, onNavigate, children }) => {
  const { user, isAdmin, openAuthModal } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const countdown = getEventCountdown(
    nowMs,
    DECEMBER_EVENT_CONFIG.opensIso,
    DECEMBER_EVENT_CONFIG.closesIso,
  );

  useEffect(() => {
    if (countdown.phase === 'closed') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, [countdown.phase]);

  const handleGo = (route: PageRoute) => {
    setMenuOpen(false);
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      {/* Sticky Header + Deadline Announcement Bar */}
      <header className="sticky top-0 z-40 bg-ivory/95 backdrop-blur-md border-b border-hairline no-print">
        <div
          role="region"
          aria-label="December 2026 event submission deadline"
          className="bg-violet-deep text-ivory border-b border-champagne/20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] sm:text-xs">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-ivory/90 min-w-0">
              <span className="font-mono uppercase tracking-[0.12em] text-champagne font-semibold shrink-0">
                WMC × EMC
              </span>
              <span className="text-champagne/40 hidden sm:inline" aria-hidden="true">
                |
              </span>
              <span className="truncate">
                Submission Deadline:{' '}
                <strong className="font-semibold text-ivory">{DEADLINE_SHORT_IST}</strong>
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-champagne/85 border-l border-champagne/25 pl-2 shrink-0">
                {countdown.shortBadge}
              </span>
            </p>
            <button
              type="button"
              onClick={() => handleGo('december-event')}
              className="inline-flex items-center gap-1 font-medium text-champagne hover:text-ivory underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Event Details</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            onClick={() => handleGo('home')}
            className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-violet whitespace-nowrap shrink-0 cursor-pointer"
          >
            Western Music Club
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7" aria-label="Primary">
            {PRIMARY_NAV.map((item) => {
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  onClick={() => handleGo(item.route)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                    active
                      ? 'text-violet border-b border-plum'
                      : 'text-ink-muted hover:text-violet'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + compact mobile/index trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => (user ? handleGo('profile') : openAuthModal())}
              className="px-4 py-2 text-xs font-medium bg-violet text-ivory rounded-md hover:bg-violet-deep transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? 'My Profile' : 'Sign In'}
            </button>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="p-2 text-violet hover:bg-ivory-warm rounded-md transition-colors cursor-pointer"
              aria-label="Open full site navigation"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Full site navigation drawer */}
        {menuOpen && (
          <div className="border-t border-hairline bg-ivory-surface shadow-lg reveal-in">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 grid grid-cols-1 sm:grid-cols-3 gap-8">
              {['Club', 'Programs', 'Services'].map((group) => (
                <div key={group}>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-ink-subtle font-medium mb-3">
                    {group}
                  </p>
                  <ul className="space-y-2.5">
                    {FULL_DIRECTORY_LINKS.filter((l) => l.group === group).map((link) => {
                      if (link.route === 'admin' && !isAdmin && !user) {
                        return (
                          <li key={link.route}>
                            <button
                              onClick={() => {
                                setMenuOpen(false);
                                openAuthModal();
                              }}
                              className="text-sm text-ink-muted hover:text-violet transition-colors cursor-pointer"
                            >
                              {link.label}
                            </button>
                          </li>
                        );
                      }
                      return (
                        <li key={link.route}>
                          <button
                            onClick={() => handleGo(link.route)}
                            className={`text-sm transition-colors cursor-pointer ${
                              currentRoute === link.route
                                ? 'text-plum font-semibold'
                                : 'text-ink hover:text-violet'
                            }`}
                          >
                            {link.label}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Editorial Deep Violet Footer */}
      <footer className="bg-violet-deep text-ivory no-print mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-hairline-light">
            <div className="md:col-span-5">
              <p className="font-serif text-2xl sm:text-3xl text-champagne mb-3">
                Western Music Club
              </p>
              <p className="text-sm text-ivory/75 max-w-sm leading-relaxed mb-5">
                Scottish Church College, Kolkata. A student-run collective uniting contemporary performance, collaborative festivals, open auditions, and archival memory.
              </p>
              <a
                href={`mailto:${CLUB_CONTACT_EMAIL}`}
                className="text-sm text-champagne underline underline-offset-4 hover:text-ivory transition-colors"
              >
                {CLUB_CONTACT_EMAIL}
              </a>
            </div>

            <div className="md:col-span-3">
              <p className="text-[11px] uppercase tracking-[0.14em] text-champagne/70 mb-4">
                Navigate
              </p>
              <ul className="space-y-2.5 text-sm text-ivory/80">
                <li><button onClick={() => handleGo('december-event')} className="hover:text-champagne cursor-pointer">December 2026 Event</button></li>
                <li><button onClick={() => handleGo('about')} className="hover:text-champagne cursor-pointer">About Us</button></li>
                <li><button onClick={() => handleGo('events')} className="hover:text-champagne cursor-pointer">Events</button></li>
                <li><button onClick={() => handleGo('winter-festival')} className="hover:text-champagne cursor-pointer">Winter Music Festival</button></li>
                <li><button onClick={() => handleGo('auditions')} className="hover:text-champagne cursor-pointer">Auditions</button></li>
                <li><button onClick={() => handleGo('past-events')} className="hover:text-champagne cursor-pointer">Past Events</button></li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-champagne/70 mb-4">
                Community & Portal
              </p>
              <ul className="space-y-2.5 text-sm text-ivory/80">
                <li><button onClick={() => handleGo('members')} className="hover:text-champagne cursor-pointer">Members & Participants</button></li>
                <li><button onClick={() => handleGo('certificates')} className="hover:text-champagne cursor-pointer">Certificates & Verification</button></li>
                <li><button onClick={() => handleGo('donate')} className="hover:text-champagne cursor-pointer">Donate Us</button></li>
                <li><button onClick={() => handleGo('contact')} className="hover:text-champagne cursor-pointer">Contact</button></li>
                <li><button onClick={() => handleGo('admin')} className="hover:text-champagne cursor-pointer">Admin Dashboard</button></li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-ivory/60">
            <span>© {new Date().getFullYear()} Western Music Club · Scottish Church College, Kolkata</span>
            <span>In collaboration with Eastern Music Club for the Winter Music Festival</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
