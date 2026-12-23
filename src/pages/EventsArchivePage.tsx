import React, { useMemo, useState } from 'react';
import { ArrowLeft, Calendar, MapPin, Users } from 'lucide-react';
import { safeUrl } from '../lib/utils';
import type { ClubEvent, EventCategory, PageRoute } from '../lib/types';

interface EventsArchivePageProps {
  mode: 'events' | 'past-events';
  events: ClubEvent[];
  selectedEvent: ClubEvent | null;
  onSelectEvent: (evt: ClubEvent | null) => void;
  onNavigate: (route: PageRoute) => void;
}

const CATEGORIES: { value: 'all' | EventCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'competition', label: 'Competition' },
  { value: 'audition', label: 'Auditions' },
  { value: 'farewell', label: 'Farewell' },
  { value: 'workshop', label: 'Workshops' },
  { value: 'collaboration', label: 'Collaborations' },
  { value: 'other', label: 'Other' },
];

export const EventsArchivePage: React.FC<EventsArchivePageProps> = ({
  mode,
  events,
  selectedEvent,
  onSelectEvent,
  onNavigate,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | EventCategory>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');

  const years = useMemo(() => {
    const set = new Set(events.map((e) => String(e.year)));
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [events]);

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (yearFilter !== 'all' && String(e.year) !== yearFilter) return false;
      return true;
    });
  }, [events, categoryFilter, yearFilter]);

  if (selectedEvent) {
    const realPoster = safeUrl(selectedEvent.coverImage);
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 lg:py-20 reveal-in">
        <button
          onClick={() => onSelectEvent(null)}
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-violet mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {mode === 'past-events' ? 'archive' : 'events'}</span>
        </button>

        <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-3">
          {selectedEvent.category} · {selectedEvent.year}
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-violet mb-5 leading-tight">
          {selectedEvent.title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-subtle pb-8 mb-8 border-b border-hairline">
          {selectedEvent.dateLabel && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-plum" />
              {selectedEvent.dateLabel}
            </span>
          )}
          {selectedEvent.venue && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-plum" />
              {selectedEvent.venue}
            </span>
          )}
          {selectedEvent.collaboration && (
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-plum" />
              {selectedEvent.collaboration}
            </span>
          )}
        </div>

        {/* Show photograph strictly if an authentic event photo URL was uploaded */}
        {realPoster && (
          <div className="aspect-[16/9] rounded-lg overflow-hidden border border-hairline mb-10">
            <img
              src={realPoster}
              alt={selectedEvent.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-6">
            <p className="text-base text-ink leading-relaxed">
              {selectedEvent.description || selectedEvent.shortSummary}
            </p>

            {selectedEvent.highlights && selectedEvent.highlights.length > 0 && (
              <div className="pt-6 border-t border-hairline">
                <h2 className="font-serif text-2xl text-violet mb-4">Highlights</h2>
                <ul className="space-y-2.5 text-sm text-ink-muted">
                  {selectedEvent.highlights.map((h) => (
                    <li key={h} className="pb-2.5 border-b border-hairline/60 last:border-b-0">
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedEvent.results && selectedEvent.results.length > 0 && (
              <div className="pt-6 border-t border-hairline">
                <h2 className="font-serif text-2xl text-violet mb-4">Results & Winners</h2>
                <ul className="space-y-2 text-sm text-ink-muted">
                  {selectedEvent.results.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-5 bg-ivory-surface border border-hairline rounded-lg p-6 h-fit">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle mb-1">
                Archive Source
              </p>
              <p className="font-mono text-xs text-violet break-all">
                {selectedEvent.sourceSystem || 'Live Portal'}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle mb-1">
                Registration Status
              </p>
              <p className="text-sm font-medium text-ink">
                {selectedEvent.registrationOpen ? 'Open for Registration' : 'Archived / Closed'}
              </p>
            </div>
            {selectedEvent.id === 'winter-music-festival-2026' && (
              <button
                onClick={() => onNavigate('winter-festival')}
                className="w-full py-2.5 px-4 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep cursor-pointer"
              >
                Go to Registration Portal
              </button>
            )}
            <button
              onClick={() => onNavigate('certificates')}
              className="w-full py-2.5 px-4 bg-ivory border border-hairline text-violet text-sm font-medium rounded-md hover:bg-ivory-warm cursor-pointer"
            >
              Verify Event Certificate
            </button>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 reveal-in">
      <div className="max-w-3xl mb-10">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
          {mode === 'past-events' ? 'Club History' : 'Club Calendar'}
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-violet mb-4">
          {mode === 'past-events' ? 'Past Events Archive' : 'Events'}
        </h1>
        <p className="text-base text-ink-muted leading-relaxed">
          Every chapter of the Western Music Club. Real event photographs appear on entries once uploaded by club administrators.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-hairline mb-10">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-ivory-warm rounded-md w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategoryFilter(cat.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === cat.value
                  ? 'bg-violet text-ivory'
                  : 'text-ink-muted hover:text-violet'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="archive-year" className="text-xs text-ink-subtle">
            Year
          </label>
          <select
            id="archive-year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-3 py-1.5 bg-ivory-surface border border-hairline rounded-md text-xs text-violet tabular-nums"
          >
            <option value="all">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center bg-ivory-surface border border-hairline rounded-lg">
          <p className="font-serif text-xl text-violet mb-2">No matching archive entries</p>
          <p className="text-sm text-ink-muted">Adjust the category or year filter to browse other events.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((evt) => {
            const realPoster = safeUrl(evt.coverImage);
            return (
              <article
                key={evt.id}
                onClick={() => onSelectEvent(evt)}
                className="group cursor-pointer bg-ivory-surface border border-hairline rounded-lg overflow-hidden flex flex-col hover:border-plum/40 transition-colors"
              >
                {realPoster && (
                  <div className="aspect-[16/10] overflow-hidden bg-violet-deep">
                    <img
                      src={realPoster}
                      alt={evt.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-7 flex flex-col flex-1">
                  <p className="text-xs text-ink-subtle mb-2">
                    <span className="capitalize">{evt.category}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="tabular-nums">{evt.year}</span>
                    {evt.registrationOpen && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-plum font-medium">Open</span>
                      </>
                    )}
                  </p>
                  <h2 className="font-serif text-2xl text-violet mb-2 group-hover:text-plum transition-colors">
                    {evt.title}
                  </h2>
                  <p className="text-sm text-ink-muted leading-relaxed mb-5 flex-1">
                    {evt.shortSummary}
                  </p>
                  <p className="mt-auto text-xs font-medium text-violet border-t border-hairline pt-4 flex items-center justify-between gap-2">
                    <span className="truncate text-ink-subtle font-normal">
                      {evt.dateLabel || evt.venue || 'Archive entry'}
                    </span>
                    <span className="text-plum shrink-0">Open →</span>
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
