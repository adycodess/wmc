import React from 'react';
import { ArrowRight, ArrowUpRight, Calendar, Clock, MapPin } from 'lucide-react';
import { DecemberCountdown } from '../components/DecemberCountdown';
import {
  DECEMBER_EVENT_CONFIG,
  formatIstDateTime,
  getDisplayEventTitle,
} from '../lib/decemberEvent';
import { safeUrl } from '../lib/utils';
import type { ClubEvent, PageRoute, SiteContent } from '../lib/types';

interface HomePageProps {
  events: ClubEvent[];
  siteContent: SiteContent | null;
  onNavigate: (route: PageRoute) => void;
  onSelectEvent: (evt: ClubEvent) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  events,
  siteContent,
  onNavigate,
  onSelectEvent,
}) => {
  const winterEvent = events.find((e) => e.id === 'winter-music-festival-2026') ?? events[0];
  const pastEvents = events.filter((e) => e.id !== 'winter-music-festival-2026').slice(0, 3);

  const decTitle = getDisplayEventTitle(DECEMBER_EVENT_CONFIG);
  const opensIst = formatIstDateTime(DECEMBER_EVENT_CONFIG.opensIso);
  const closesIst = formatIstDateTime(DECEMBER_EVENT_CONFIG.closesIso, { includeNoonLabel: true });
  const wmcLogo = safeUrl(DECEMBER_EVENT_CONFIG.wmcLogoUrl);
  const emcLogo = safeUrl(DECEMBER_EVENT_CONFIG.emcLogoUrl);
  const showLogos = Boolean(wmcLogo || emcLogo);

  return (
    <div className="bg-ivory">
      {/* December 2026 Collaboration Hero — Violet Dusk with CSS Staff Lines & Live IST Countdown */}
      <section className="relative overflow-hidden violet-dusk-gradient text-ivory">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-44 staff-lines-dark pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 tempo-dot-pattern-dark opacity-50 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute right-10 top-4 font-serif text-[19rem] leading-none text-champagne/[0.06] select-none pointer-events-none"
        >
          &#119070;
        </div>
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-end">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-medium tracking-[0.18em] uppercase text-champagne/90 flex items-center gap-3">
                <span aria-hidden="true" className="inline-block w-8 h-px bg-champagne/60" />
                <span>Scottish Church College · December 2026</span>
              </p>

              <div className="space-y-3">
                <h1 className="font-serif text-[clamp(2.3rem,4.9vw,4.35rem)] leading-[1.04] tracking-tight text-ivory">
                  {decTitle}
                </h1>
                <p className="font-serif italic text-xl sm:text-2xl text-champagne/90 leading-snug">
                  {DECEMBER_EVENT_CONFIG.collaborationTagline}
                </p>
              </div>

              {showLogos && (
                <div className="flex flex-wrap items-center gap-6 py-1">
                  {wmcLogo && (
                    <img
                      src={wmcLogo}
                      alt="Western Music Club logo"
                      className="h-12 w-auto object-contain"
                    />
                  )}
                  {emcLogo && (
                    <img
                      src={emcLogo}
                      alt="Eastern Music Club logo"
                      className="h-12 w-auto object-contain"
                    />
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-6 text-xs sm:text-sm text-ivory/85 border-y border-champagne/20 py-3">
                <span className="inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-champagne shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-champagne">Opens:</strong> {opensIst}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Clock className="w-4 h-4 text-champagne shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-champagne">Deadline:</strong> {closesIst}
                  </span>
                </span>
              </div>

              <DecemberCountdown variant="hero" theme="dark" showSubmitAction />

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  onClick={() => onNavigate('december-event')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-ivory/15 border border-champagne/40 text-ivory text-sm font-medium rounded-md hover:bg-champagne hover:text-violet-deep transition-colors cursor-pointer"
                >
                  <span>View Event Details</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate('about')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-champagne/90 underline underline-offset-4 hover:text-ivory transition-colors cursor-pointer"
                >
                  <span>About WMC</span>
                </button>
                <button
                  onClick={() => onNavigate('auditions')}
                  className="text-sm font-medium text-champagne/90 underline underline-offset-4 hover:text-ivory transition-colors cursor-pointer"
                >
                  Auditions Portal
                </button>
              </div>
            </div>

            {/* Right Column: Concert-Index Directory Block (zero placeholder images) */}
            <aside
              aria-label="Quick club navigation"
              className="lg:col-span-5 bg-violet-night/45 border border-champagne/20 rounded-lg p-6 sm:p-7 backdrop-blur-sm"
            >
              <p className="text-[11px] uppercase tracking-[0.16em] text-champagne/80 font-medium pb-3 border-b border-champagne/20 flex items-center justify-between">
                <span>Programme Index</span>
                <span aria-hidden="true" className="font-serif text-base text-champagne/70">♪</span>
              </p>
              <ul className="divide-y divide-champagne/15 text-sm">
                {[
                  ['01', 'December 2026 Event', 'WMC × EMC collaboration & live timer', 'december-event'],
                  ['02', 'About WMC', 'Identity, history & college role', 'about'],
                  ['03', 'Events & Archive', 'Festivals, showcases & farewells', 'events'],
                  ['04', 'Auditions', 'Vocal & Band intake tracks', 'auditions'],
                  ['05', 'Participant Profiles', 'Opted-in roster & Phone OTP portal', 'members'],
                  ['06', 'Certificates', 'Verify issued recognitions by ID', 'certificates'],
                  ['07', 'Donate Us', 'Support instruments & staging (₹10+)', 'donate'],
                ].map(([num, label, desc, route]) => (
                  <li key={num}>
                    <button
                      onClick={() => onNavigate(route as PageRoute)}
                      className="w-full py-3 flex items-center justify-between gap-4 text-left group cursor-pointer"
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span className="font-mono text-[11px] text-champagne/70 tabular-nums shrink-0">
                          {num}
                        </span>
                        <div className="min-w-0">
                          <p className="font-serif text-base text-ivory group-hover:text-champagne transition-colors">
                            {label}
                          </p>
                          <p className="text-[11px] text-ivory/65 truncate">{desc}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-champagne/60 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>

      {/* Latest Announcements Band */}
      <section className="bg-ivory-surface border-b border-hairline">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-sm">
          <p className="text-ink-muted flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-plum font-semibold">
              Latest Announcement
            </span>
            <span className="text-ink-subtle" aria-hidden="true">·</span>
            <span>
              {siteContent?.heroAnnouncement ||
                'Winter Music Festival 2026 registrations are open'}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-violet shrink-0">
            <button onClick={() => onNavigate('winter-festival')} className="hover:text-plum cursor-pointer">
              Register Now
            </button>
            <button onClick={() => onNavigate('certificates')} className="hover:text-plum cursor-pointer">
              Verify Certificate
            </button>
            <button onClick={() => onNavigate('donate')} className="hover:text-plum cursor-pointer">
              Donate Us
            </button>
          </div>
        </div>
      </section>

      {/* Club Activities — Typographic Four-Pillar Band */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-24 border-b border-hairline">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Club Activities
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-violet">
              Where campus vocalists and bands find their stage.
            </h2>
          </div>
          <button
            onClick={() => onNavigate('about')}
            className="text-sm font-medium text-violet hover:text-plum underline underline-offset-4 cursor-pointer shrink-0 self-start md:self-auto"
          >
            Read our full story →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            ['♩', 'Vocal Auditions', 'Annual online and offline intake supporting soloists across Pop, Rock, Indie, Folk, Soul, Playback, and Classical crossovers.', 'auditions'],
            ['♪', 'Band Auditions', 'Recruiting guitarists, keyboardists, bassists, drummers, percussionists, and beatboxers to build collaborative college ensembles.', 'auditions'],
            ['♫', 'Live Collaborations', 'Cross-society showcases including the five-day Winter Music Festival co-hosted with the Eastern Music Club.', 'winter-festival'],
            ['♬', 'Community & Memory', 'Farewell gatherings like The Final Encore, permanent event records, and verifiable digital certificates.', 'past-events'],
          ].map(([glyph, title, desc, route]) => (
            <button
              key={title}
              onClick={() => onNavigate(route as PageRoute)}
              className="text-left bg-ivory-surface border border-hairline rounded-lg p-7 flex flex-col justify-between hover:border-plum/50 transition-colors group cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-hairline">
                  <span aria-hidden="true" className="font-serif text-3xl text-plum leading-none">
                    {glyph}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-ink-subtle group-hover:text-violet transition-colors" />
                </div>
                <h3 className="font-serif text-2xl text-violet mb-3 group-hover:text-plum transition-colors">
                  {title}
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed">{desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Flagship Upcoming Event: Winter Music Festival 2026 */}
      <section className="relative staff-lines-light bg-ivory-warm/45 border-b border-hairline">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum">
                Flagship Collaboration · Five Days
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-violet leading-tight">
                {winterEvent?.title || 'Winter Music Festival 2026'}
              </h2>
              <p className="text-xs text-ink-subtle flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Five-Day Singing Competition
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  Scottish Church College
                </span>
              </p>
              <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                Presented jointly by the <strong>Western Music Club</strong> and <strong>Eastern Music Club</strong>. Performers submit singing videos across solo, duet, contemporary, classical, or fusion categories and receive a unique Registration ID linked directly to their profile.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick={() => onNavigate('winter-festival')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-plum text-ivory text-sm font-medium rounded-md hover:bg-violet transition-colors cursor-pointer"
                >
                  <span>Open Festival Portal</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 bg-ivory-surface border border-hairline rounded-lg divide-y divide-hairline">
              {[
                ['Day 01', 'Opening Overture & Acoustic Preliminaries', 'Western Solo Vocals & Unplugged'],
                ['Day 02', 'Eastern Horizons & Contemporary Voice', 'Modern, Indie & Fusion Crossover'],
                ['Day 03', 'Harmony Sessions & Duet Showcase', 'Cross-Genre Collaborative Arrangements'],
                ['Day 04', 'Semi-Finals Under the Dusk Lights', 'Shortlisted Contestants & Alumni Jam'],
                ['Day 05', 'The Grand Finale & Recognition Night', 'Championship Round & Certificates'],
              ].map(([day, title, focus]) => (
                <div key={day} className="px-6 py-4 grid grid-cols-12 gap-3 items-baseline">
                  <span className="col-span-3 sm:col-span-2 font-mono text-xs font-semibold text-plum tabular-nums">
                    {day}
                  </span>
                  <p className="col-span-9 sm:col-span-6 font-serif text-lg text-violet">
                    {title}
                  </p>
                  <p className="col-span-12 sm:col-span-4 text-xs text-ink-subtle sm:text-right">
                    {focus}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Collaborations & Campus Venues */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 border-b border-hairline">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Collaborations & Stages
            </p>
            <h2 className="font-serif text-3xl text-violet">
              Built in partnership across Urquhart Square.
            </h2>
          </div>
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              ['WMC × EMC', 'Winter Music Festival', 'Co-producing cross-tradition singing competitions bridging Western and Eastern musical expression.'],
              ['Auditorium', 'Sri Abhay Charan De Hall', 'Primary stage for showcases, workshops, auditions, and milestone club gatherings.'],
              ['Room JB 9', 'The Final Encore', 'Venue of our signature farewell evening honouring outgoing leadership and senior musicians.'],
            ].map(([tag, title, text]) => (
              <div key={title} className="border-t-2 border-violet/80 pt-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-plum mb-2">
                  {tag}
                </p>
                <h3 className="font-serif text-xl text-violet mb-2">{title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Archive Index — Clean Typographic Cards */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-hairline mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Archive Index
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-violet">
              Auditions & Past Gatherings
            </h2>
          </div>
          <button
            onClick={() => onNavigate('past-events')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-violet hover:text-plum transition-colors cursor-pointer shrink-0"
          >
            <span>View complete archive</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pastEvents.map((evt, idx) => (
            <article
              key={evt.id}
              onClick={() => onSelectEvent(evt)}
              className="group cursor-pointer bg-ivory-surface border border-hairline rounded-lg p-7 flex flex-col hover:border-plum/50 transition-colors"
            >
              <div className="flex items-center justify-between text-xs text-ink-subtle mb-5">
                <span className="font-mono text-plum tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>
                  <span className="capitalize">{evt.category}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="tabular-nums">{evt.year}</span>
                </span>
              </div>
              <h3 className="font-serif text-2xl text-violet mb-3 group-hover:text-plum transition-colors">
                {evt.title}
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed mb-5 flex-1">
                {evt.shortSummary}
              </p>
              <p className="text-xs text-ink-subtle border-t border-hairline pt-4 flex items-center justify-between gap-2">
                <span className="truncate">{evt.venue || evt.dateLabel}</span>
                <span className="text-plum font-medium shrink-0">Open →</span>
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Support the Club Band */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-8">
        <div className="relative overflow-hidden violet-dusk-gradient text-ivory rounded-lg p-10 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div aria-hidden="true" className="absolute inset-0 tempo-dot-pattern-dark pointer-events-none" />
          <div className="relative max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-champagne/85 mb-2">
              Support Student Music
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-ivory mb-3">
              Keep the stage equipped for the next batch.
            </h2>
            <p className="text-sm sm:text-base text-ivory/80 leading-relaxed">
              Contributions starting at <span className="tabular-nums font-semibold text-champagne">₹10</span> sustain instruments, microphones, cables, festival staging, and open workshops at Scottish Church College.
            </p>
          </div>
          <div className="relative flex flex-wrap items-center gap-4 shrink-0">
            <button
              onClick={() => onNavigate('donate')}
              className="px-6 py-3 bg-champagne text-violet-deep text-sm font-semibold rounded-md hover:bg-ivory transition-colors cursor-pointer"
            >
              Donate from ₹10
            </button>
            <button
              onClick={() => onNavigate('contact')}
              className="px-4 py-3 text-sm text-ivory/90 underline underline-offset-4 hover:text-champagne transition-colors cursor-pointer"
            >
              Contact Committee
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
