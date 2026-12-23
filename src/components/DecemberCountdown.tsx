import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Clock } from 'lucide-react';
import {
  DECEMBER_EVENT_CONFIG,
  formatIstDateTime,
  getEventCountdown,
  getVerifiedSubmissionUrl,
  type EventSubmissionPhase,
} from '../lib/decemberEvent';

interface DecemberCountdownProps {
  variant?: 'hero' | 'page';
  theme?: 'dark' | 'light';
  showSubmitAction?: boolean;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export const DecemberCountdown: React.FC<DecemberCountdownProps> = ({
  variant = 'hero',
  theme = 'dark',
  showSubmitAction = true,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const countdown = getEventCountdown(
    nowMs,
    DECEMBER_EVENT_CONFIG.opensIso,
    DECEMBER_EVENT_CONFIG.closesIso,
  );
  const prevPhaseRef = useRef<EventSubmissionPhase>(countdown.phase);
  const [liveMessage, setLiveMessage] = useState<string>(countdown.phaseAnnouncement);

  useEffect(() => {
    if (countdown.phase === 'closed') return;

    const tick = () => setNowMs(Date.now());
    const intervalId = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [countdown.phase]);

  // Announce ONLY phase transitions to assistive technologies, never every second
  useEffect(() => {
    if (prevPhaseRef.current !== countdown.phase) {
      prevPhaseRef.current = countdown.phase;
      setLiveMessage(countdown.phaseAnnouncement);
    }
  }, [countdown.phase, countdown.phaseAnnouncement]);

  const submissionUrl = getVerifiedSubmissionUrl(DECEMBER_EVENT_CONFIG.submissionFormUrl);
  const isDark = theme === 'dark';

  const units = [
    { label: 'Days', value: pad2(countdown.days) },
    { label: 'Hours', value: pad2(countdown.hours) },
    { label: 'Minutes', value: pad2(countdown.minutes) },
    { label: 'Seconds', value: pad2(countdown.seconds) },
  ];

  const cardClasses = isDark
    ? 'bg-violet-night/55 border border-champagne/25 text-ivory'
    : 'bg-ivory-surface border border-hairline text-violet';

  const labelClasses = isDark ? 'text-champagne/75' : 'text-ink-subtle';
  const headingClasses = isDark ? 'text-champagne' : 'text-plum';
  const noteClasses = isDark ? 'text-ivory/80' : 'text-ink-muted';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className={`inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] ${headingClasses}`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{countdown.heading}</span>
        </p>
        <span className={`font-mono text-[11px] uppercase tracking-[0.12em] ${labelClasses}`}>
          IST (Asia/Kolkata)
        </span>
      </div>

      {/* Screen-reader-only polite status region that updates strictly on phase change */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </p>

      {countdown.phase === 'closed' ? (
        <div
          className={`rounded-lg px-5 py-4 border ${
            isDark
              ? 'bg-violet-night/55 border-champagne/25 text-ivory'
              : 'bg-ivory-warm/70 border-hairline text-ink'
          }`}
        >
          <p className={`font-serif text-xl sm:text-2xl ${isDark ? 'text-champagne' : 'text-violet'}`}>
            Submissions closed
          </p>
          <p className={`text-sm mt-1 ${noteClasses}`}>
            The submission window ended on{' '}
            {formatIstDateTime(DECEMBER_EVENT_CONFIG.closesIso, { includeNoonLabel: true })}.
          </p>
        </div>
      ) : (
        <div
          className={`grid grid-cols-4 gap-2.5 sm:gap-3 ${
            variant === 'page' ? 'max-w-lg' : 'max-w-md'
          }`}
          role="timer"
          aria-label={`${countdown.heading} ${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds`}
        >
          {units.map((u) => (
            <div
              key={u.label}
              className={`${cardClasses} rounded-lg px-2.5 sm:px-3.5 py-3 text-center`}
            >
              <p
                className={`font-serif tabular-nums leading-none ${
                  variant === 'page'
                    ? 'text-3xl sm:text-4xl'
                    : 'text-2xl sm:text-3xl'
                } ${isDark ? 'text-champagne' : 'text-violet'}`}
              >
                {u.value}
              </p>
              <p
                className={`mt-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.12em] ${labelClasses}`}
              >
                {u.label}
              </p>
            </div>
          ))}
        </div>
      )}

      {countdown.phase !== 'closed' && (
        <p className={`text-xs sm:text-sm leading-relaxed ${noteClasses}`}>
          {countdown.statusNote}
        </p>
      )}

      {showSubmitAction && submissionUrl && (
        <div className="pt-1">
          {countdown.phase === 'open' ? (
            <a
              href={submissionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md transition-colors ${
                isDark
                  ? 'bg-champagne text-violet-deep hover:bg-ivory'
                  : 'bg-plum text-ivory hover:bg-violet'
              }`}
            >
              <span>Submit Entry</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md opacity-60 cursor-not-allowed ${
                isDark
                  ? 'bg-ivory/15 text-ivory border border-champagne/25'
                  : 'bg-ivory-warm text-ink-muted border border-hairline'
              }`}
            >
              <span>
                {countdown.phase === 'before'
                  ? 'Submissions Not Yet Open'
                  : 'Submissions Closed'}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
