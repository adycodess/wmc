import React from 'react';
import { ArrowLeft, Calendar, ChevronDown, Clock, Mail, MapPin } from 'lucide-react';
import { DecemberCountdown } from '../components/DecemberCountdown';
import {
  DECEMBER_EVENT_CONFIG,
  formatIstDateTime,
  getDisplayEventTitle,
  getVerifiedSubmissionUrl,
  hasVerifiedValue,
  type EventFaqItem,
} from '../lib/decemberEvent';
import { safeUrl } from '../lib/utils';
import type { PageRoute, SiteContent } from '../lib/types';

interface DecemberEventPageProps {
  siteContent: SiteContent | null;
  onNavigate: (route: PageRoute) => void;
}

export const DecemberEventPage: React.FC<DecemberEventPageProps> = ({
  siteContent,
  onNavigate,
}) => {
  const cfg = DECEMBER_EVENT_CONFIG;
  const eventTitle = getDisplayEventTitle(cfg);
  const opensFormatted = formatIstDateTime(cfg.opensIso);
  const closesFormatted = formatIstDateTime(cfg.closesIso, { includeNoonLabel: true });
  const submissionUrl = getVerifiedSubmissionUrl(cfg.submissionFormUrl);

  const wmcLogo = safeUrl(cfg.wmcLogoUrl);
  const emcLogo = safeUrl(cfg.emcLogoUrl);
  const showLogos = Boolean(wmcLogo || emcLogo);

  const hasAboutEvent = hasVerifiedValue(cfg.themeDetails) || hasVerifiedValue(cfg.formatDetails);
  const verifiedCategories = cfg.categories.filter((c) => hasVerifiedValue(c));
  const hasEligibilitySection =
    hasVerifiedValue(cfg.eligibility) || hasVerifiedValue(cfg.entryFee);

  const ruleRows = [
    { label: 'File Format', value: cfg.submissionRules.fileFormat },
    { label: 'Minimum Duration', value: cfg.submissionRules.minDuration },
    { label: 'Maximum Duration', value: cfg.submissionRules.maxDuration },
    { label: 'Maximum File Size', value: cfg.submissionRules.maxFileSize },
    { label: 'File Naming', value: cfg.submissionRules.fileNaming },
    { label: 'Backing Track / Karaoke', value: cfg.submissionRules.backingTrack },
    { label: 'Originality & Plagiarism', value: cfg.submissionRules.originality },
    { label: 'Disqualification Criteria', value: cfg.submissionRules.disqualification },
  ].filter((r) => hasVerifiedValue(r.value));

  const timelineItems = [
    {
      label: 'Submissions Open',
      dateText: opensFormatted,
      detail: 'Submission window begins across all devices using India Standard Time (Asia/Kolkata).',
    },
    {
      label: 'Submission Deadline',
      dateText: closesFormatted,
      detail: 'Final cutoff for entries. Submissions close automatically at noon IST.',
    },
    ...(hasVerifiedValue(cfg.resultAnnouncementDate)
      ? [
          {
            label: 'Result Announcement',
            dateText: cfg.resultAnnouncementDate,
            detail: 'Official results announced by the organising clubs.',
          },
        ]
      : []),
  ];

  const verifiedJudges = cfg.judges.filter((j) => hasVerifiedValue(j));
  const hasJudgingSection = hasVerifiedValue(cfg.judgingCriteria) || verifiedJudges.length > 0;
  const hasPrizesSection = hasVerifiedValue(cfg.prizes) || hasVerifiedValue(cfg.certificates);

  const wmcInstagram = hasVerifiedValue(siteContent?.instagramHandle)
    ? siteContent!.instagramHandle!.trim()
    : '';

  const hasEmcContact =
    hasVerifiedValue(cfg.emcContact.representativeNames) ||
    hasVerifiedValue(cfg.emcContact.email) ||
    hasVerifiedValue(cfg.emcContact.phone) ||
    hasVerifiedValue(cfg.emcContact.socialHandle);

  const faqs: EventFaqItem[] = [
    {
      question: 'When do submissions open?',
      answer: `Submissions open on ${opensFormatted} (Asia/Kolkata timezone).`,
    },
    {
      question: 'What is the submission deadline?',
      answer: `The submission deadline is ${closesFormatted} (Asia/Kolkata timezone).`,
    },
    {
      question: 'Which clubs are collaborating on this event?',
      answer:
        'This December 2026 event is organised jointly by the Western Music Club and the Eastern Music Club of Scottish Church College.',
    },
    {
      question: 'Is the countdown accurate if I am in another timezone?',
      answer:
        'Yes. All opening and closing times and the live countdown are computed directly against India Standard Time (Asia/Kolkata, UTC+05:30), independent of your device timezone.',
    },
    {
      question: 'How can I contact the Western Music Club for queries?',
      answer: `You can email the Western Music Club at ${cfg.wmcContact.email} or use the Contact page on this website.`,
    },
  ];

  return (
    <div className="bg-ivory">
      {/* Festive December Violet Dusk Hero Header — Zero Fake Logos or Images */}
      <section className="relative overflow-hidden violet-dusk-gradient text-ivory">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-44 staff-lines-dark pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 tempo-dot-pattern-dark opacity-60 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute right-12 top-6 font-serif text-[15rem] leading-none text-champagne/[0.06] select-none pointer-events-none"
        >
          &#119070;
        </div>

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-22">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-champagne/85 hover:text-ivory mb-8 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-medium tracking-[0.18em] uppercase text-champagne flex items-center gap-3">
                <span aria-hidden="true" className="inline-block w-8 h-px bg-champagne/60" />
                <span>{cfg.collaborationLabel}</span>
              </p>

              <h1 className="font-serif text-[clamp(2.35rem,4.8vw,4.1rem)] leading-[1.06] tracking-tight text-ivory">
                {eventTitle}
              </h1>

              <p className="font-serif italic text-xl sm:text-2xl text-champagne/90 leading-snug">
                {cfg.collaborationTagline}
              </p>

              {showLogos && (
                <div className="flex flex-wrap items-center gap-6 pt-2">
                  {wmcLogo && (
                    <img
                      src={wmcLogo}
                      alt="Western Music Club logo"
                      className="h-14 w-auto object-contain"
                    />
                  )}
                  {emcLogo && (
                    <img
                      src={emcLogo}
                      alt="Eastern Music Club logo"
                      className="h-14 w-auto object-contain"
                    />
                  )}
                </div>
              )}

              <div className="pt-3 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 text-xs sm:text-sm text-ivory/90 border-t border-champagne/20">
                <span className="inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-champagne shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-champagne">Opens:</strong>{' '}
                    {opensFormatted}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Clock className="w-4 h-4 text-champagne shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-champagne">Deadline:</strong>{' '}
                    {closesFormatted}
                  </span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-violet-night/50 border border-champagne/20 rounded-lg p-6 sm:p-7 backdrop-blur-sm">
              <DecemberCountdown variant="page" theme="dark" showSubmitAction />
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 lg:py-20 space-y-16">
        {/* About the Event — Rendered strictly when theme/format details are verified */}
        {hasAboutEvent && (
          <section aria-labelledby="about-event-heading" className="pb-12 border-b border-hairline">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Overview
            </p>
            <h2 id="about-event-heading" className="font-serif text-3xl text-violet mb-5">
              About the Event
            </h2>
            <div className="space-y-4 text-base text-ink-muted leading-relaxed">
              {hasVerifiedValue(cfg.themeDetails) && <p>{cfg.themeDetails}</p>}
              {hasVerifiedValue(cfg.formatDetails) && <p>{cfg.formatDetails}</p>}
            </div>
          </section>
        )}

        {/* About the Clubs and Collaboration */}
        <section aria-labelledby="about-collab-heading" className="pb-12 border-b border-hairline">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
            Joint Initiative
          </p>
          <h2 id="about-collab-heading" className="font-serif text-3xl text-violet mb-6">
            About the Clubs &amp; Collaboration
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-ivory-surface border border-hairline rounded-lg p-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-plum mb-2">
                Host Collective
              </p>
              <h3 className="font-serif text-2xl text-violet mb-3">Western Music Club</h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                A student-run music collective at Scottish Church College, Kolkata, bringing together vocalists and instrumentalists through live performances, open auditions, collaborative showcases, and enduring campus records.
              </p>
            </div>
            <div className="bg-ivory-surface border border-hairline rounded-lg p-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-plum mb-2">
                Collaborating Society
              </p>
              <h3 className="font-serif text-2xl text-violet mb-3">Eastern Music Club</h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Partnering with the Western Music Club to jointly present this December 2026 event at Scottish Church College under the banner{' '}
                <strong className="font-medium text-violet">{cfg.collaborationLabel}</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* Categories — Hidden until verified */}
        {verifiedCategories.length > 0 && (
          <section aria-labelledby="categories-heading" className="pb-12 border-b border-hairline">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Performance Tracks
            </p>
            <h2 id="categories-heading" className="font-serif text-3xl text-violet mb-5">
              Categories
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {verifiedCategories.map((cat) => (
                <li
                  key={cat}
                  className="bg-ivory-surface border border-hairline rounded-lg px-5 py-4 font-serif text-lg text-violet"
                >
                  {cat}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Eligibility & Entry Fee — Hidden until verified */}
        {hasEligibilitySection && (
          <section aria-labelledby="eligibility-heading" className="pb-12 border-b border-hairline">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Participation Terms
            </p>
            <h2 id="eligibility-heading" className="font-serif text-3xl text-violet mb-5">
              Eligibility &amp; Entry Fee
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {hasVerifiedValue(cfg.eligibility) && (
                <div className="bg-ivory-surface border border-hairline rounded-lg p-6">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle mb-2">
                    Eligibility
                  </p>
                  <p className="text-sm text-ink leading-relaxed">{cfg.eligibility}</p>
                </div>
              )}
              {hasVerifiedValue(cfg.entryFee) && (
                <div className="bg-ivory-surface border border-hairline rounded-lg p-6">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle mb-2">
                    Entry Fee
                  </p>
                  <p className="text-sm text-ink leading-relaxed">{cfg.entryFee}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Event Timeline */}
        <section aria-labelledby="timeline-heading" className="pb-12 border-b border-hairline">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
            Schedule · IST (Asia/Kolkata)
          </p>
          <h2 id="timeline-heading" className="font-serif text-3xl text-violet mb-6">
            Event Timeline
          </h2>
          <ol className="space-y-4">
            {timelineItems.map((item, idx) => (
              <li
                key={item.label}
                className="bg-ivory-surface border border-hairline rounded-lg p-6 flex flex-col sm:flex-row sm:items-baseline gap-4"
              >
                <span className="font-mono text-xs font-semibold text-plum tabular-nums shrink-0 w-10">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4 mb-1.5">
                    <h3 className="font-serif text-xl text-violet">{item.label}</h3>
                    <span className="font-mono text-xs font-medium text-plum">
                      {item.dateText}
                    </span>
                  </div>
                  <p className="text-sm text-ink-muted leading-relaxed">{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* How to Participate — Factual window notice only */}
        <section aria-labelledby="participate-heading" className="pb-12 border-b border-hairline">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
            Submission Window
          </p>
          <h2 id="participate-heading" className="font-serif text-3xl text-violet mb-4">
            How to Participate
          </h2>
          <div className="bg-ivory-warm/60 border border-hairline rounded-lg p-7 space-y-5">
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
              The submission window opens on{' '}
              <strong className="font-semibold text-violet">{opensFormatted}</strong> and closes
              on <strong className="font-semibold text-violet">{closesFormatted}</strong>. All
              timing is enforced in India Standard Time (Asia/Kolkata).
            </p>
            {submissionUrl && <DecemberCountdown variant="hero" theme="light" showSubmitAction />}
          </div>
        </section>

        {/* Submission Rules — Hidden until at least one rule is verified */}
        {ruleRows.length > 0 && (
          <section aria-labelledby="rules-heading" className="pb-12 border-b border-hairline">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Guidelines
            </p>
            <h2 id="rules-heading" className="font-serif text-3xl text-violet mb-6">
              Submission Rules
            </h2>
            <dl className="bg-ivory-surface border border-hairline rounded-lg divide-y divide-hairline">
              {ruleRows.map((row) => (
                <div key={row.label} className="p-5 grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <dt className="sm:col-span-4 text-xs uppercase tracking-[0.1em] text-ink-subtle font-medium">
                    {row.label}
                  </dt>
                  <dd className="sm:col-span-8 text-sm text-ink leading-relaxed">{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Judging Criteria & Judges — Hidden until verified */}
        {hasJudgingSection && (
          <section aria-labelledby="judging-heading" className="pb-12 border-b border-hairline">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Evaluation
            </p>
            <h2 id="judging-heading" className="font-serif text-3xl text-violet mb-5">
              Judging Criteria &amp; Judges
            </h2>
            <div className="space-y-4 text-sm text-ink-muted leading-relaxed">
              {hasVerifiedValue(cfg.judgingCriteria) && <p>{cfg.judgingCriteria}</p>}
              {verifiedJudges.length > 0 && (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {verifiedJudges.map((j) => (
                    <li
                      key={j}
                      className="bg-ivory-surface border border-hairline rounded-lg px-5 py-3 text-violet font-medium"
                    >
                      {j}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {/* Prizes & Certificates — Hidden until verified */}
        {hasPrizesSection && (
          <section aria-labelledby="prizes-heading" className="pb-12 border-b border-hairline">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Recognition
            </p>
            <h2 id="prizes-heading" className="font-serif text-3xl text-violet mb-5">
              Prizes &amp; Certificates
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {hasVerifiedValue(cfg.prizes) && (
                <div className="bg-ivory-surface border border-hairline rounded-lg p-6">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle mb-2">
                    Prizes
                  </p>
                  <p className="text-sm text-ink leading-relaxed">{cfg.prizes}</p>
                </div>
              )}
              {hasVerifiedValue(cfg.certificates) && (
                <div className="bg-ivory-surface border border-hairline rounded-lg p-6">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle mb-2">
                    Certificates
                  </p>
                  <p className="text-sm text-ink leading-relaxed">{cfg.certificates}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Frequently Asked Questions — Strictly verified facts */}
        <section aria-labelledby="faq-heading" className="pb-12 border-b border-hairline">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
            Quick Answers
          </p>
          <h2 id="faq-heading" className="font-serif text-3xl text-violet mb-6">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-hairline bg-ivory-surface border border-hairline rounded-lg">
            {faqs.map((faq) => (
              <details key={faq.question} className="group">
                <summary className="px-6 py-4 flex items-center justify-between gap-4 cursor-pointer list-none font-serif text-lg text-violet hover:text-plum transition-colors">
                  <span>{faq.question}</span>
                  <ChevronDown
                    className="w-4 h-4 text-plum shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-6 pb-5 text-sm text-ink-muted leading-relaxed">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* Contact Information — Verified WMC info only; omits unprovided EMC & rep fields */}
        <section aria-labelledby="contact-heading">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
            Enquiries
          </p>
          <h2 id="contact-heading" className="font-serif text-3xl text-violet mb-6">
            Contact Information
          </h2>
          <div className={`grid grid-cols-1 ${hasEmcContact ? 'md:grid-cols-2' : ''} gap-6`}>
            <div className="bg-ivory-surface border border-hairline rounded-lg p-7 space-y-4">
              <h3 className="font-serif text-2xl text-violet">Western Music Club</h3>
              <ul className="space-y-3 text-sm text-ink-muted">
                <li className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-plum shrink-0 mt-0.5" aria-hidden="true" />
                  <a
                    href={`mailto:${cfg.wmcContact.email}`}
                    className="text-violet hover:text-plum underline underline-offset-4 break-all"
                  >
                    {cfg.wmcContact.email}
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-plum shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{cfg.wmcContact.address}</span>
                </li>
                {wmcInstagram && (
                  <li className="text-xs text-ink-subtle pl-6">
                    Instagram: <span className="font-mono text-violet">{wmcInstagram}</span>
                  </li>
                )}
                {hasVerifiedValue(cfg.wmcContact.representativeNames) && (
                  <li className="text-xs text-ink-subtle pl-6">
                    Coordinators: {cfg.wmcContact.representativeNames}
                  </li>
                )}
                {hasVerifiedValue(cfg.wmcContact.phone) && (
                  <li className="text-xs text-ink-subtle pl-6">
                    Phone: {cfg.wmcContact.phone}
                  </li>
                )}
              </ul>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="px-4 py-2 text-xs font-medium bg-violet text-ivory rounded-md hover:bg-violet-deep transition-colors cursor-pointer"
                >
                  Open Contact Page
                </button>
              </div>
            </div>

            {hasEmcContact && (
              <div className="bg-ivory-surface border border-hairline rounded-lg p-7 space-y-4">
                <h3 className="font-serif text-2xl text-violet">Eastern Music Club</h3>
                <ul className="space-y-2.5 text-sm text-ink-muted">
                  {hasVerifiedValue(cfg.emcContact.representativeNames) && (
                    <li>Coordinators: {cfg.emcContact.representativeNames}</li>
                  )}
                  {hasVerifiedValue(cfg.emcContact.email) && (
                    <li>
                      <a
                        href={`mailto:${cfg.emcContact.email}`}
                        className="text-violet hover:text-plum underline underline-offset-4 break-all"
                      >
                        {cfg.emcContact.email}
                      </a>
                    </li>
                  )}
                  {hasVerifiedValue(cfg.emcContact.phone) && (
                    <li>Phone: {cfg.emcContact.phone}</li>
                  )}
                  {hasVerifiedValue(cfg.emcContact.socialHandle) && (
                    <li className="font-mono text-xs text-violet">
                      {cfg.emcContact.socialHandle}
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
