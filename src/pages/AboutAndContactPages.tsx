import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, MapPin } from 'lucide-react';
import { CLUB_CONTACT_EMAIL } from '../lib/firebase';
import { submitContactMessage } from '../lib/firestoreService';
import type { PageRoute } from '../lib/types';

export const AboutPage: React.FC<{ onNavigate: (route: PageRoute) => void }> = ({ onNavigate }) => {
  const departments = [
    'Commerce (B.Com)',
    'History',
    'English',
    'Political Science',
    'Mathematics',
    'Chemistry',
    'Zoology',
    'Computer Science',
    'Economics',
    'Botany',
    'BBA',
  ];

  const milestones = [
    [
      'Origins',
      'Campus Collective & Ensemble Culture',
      'Formed by students of Scottish Church College to cultivate contemporary Western vocals, acoustic sessions, rock bands, and shared stagecraft across departments.',
    ],
    [
      'Live Stages',
      'Inter-College Festivals & Band Culture',
      'Club musicians and alumni routinely take part in major Kolkata collegiate music stages including Umang, Xavotsav, Srijan, and campus showcases.',
    ],
    [
      '2026 Cycle',
      'Dual-Track Open Auditions',
      'Structured separate Vocal and Band audition pipelines welcoming self-taught newcomers alongside trained choir and instrumental performers across online and offline slots.',
    ],
    [
      'Sep 2026',
      'The Final Encore — Farewell at JB 9',
      'A heartfelt musical farewell celebrating outgoing club leadership with transparent, receipt-tracked community contributions.',
    ],
    [
      'Collaboration',
      'Winter Music Festival with Eastern Music Club',
      'A five-day flagship competition bridging Western and Eastern musical traditions under one shared college stage with video-backed submissions.',
    ],
    [
      'Digital Home',
      'Unified Profiles & Permanent Archive',
      'Consolidating auditions, event contributions, participant records, and verifiable certificates into one enduring institutional platform.',
    ],
  ];

  return (
    <div className="bg-ivory">
      {/* Editorial Header Band */}
      <section className="relative overflow-hidden violet-dusk-gradient text-ivory">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-32 staff-lines-dark pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute right-14 top-6 font-serif text-[14rem] leading-none text-champagne/[0.06] select-none pointer-events-none"
        >
          &#119074;
        </div>
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-24">
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-champagne/85 mb-4 flex items-center gap-3">
            <span aria-hidden="true" className="inline-block w-8 h-px bg-champagne/60" />
            About WMC · Scottish Church College
          </p>
          <h1 className="font-serif text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.06] max-w-4xl text-ivory mb-6">
            Identity, craft &amp; community in Western music.
          </h1>
          <p className="text-base sm:text-lg text-ivory/80 max-w-2xl leading-relaxed">
            The Western Music Club is a student-run collective uniting vocalists, instrumentalists, arrangers, songwriters, and organisers across Scottish Church College, Kolkata.
          </p>
        </div>
      </section>

      {/* Identity & Purpose */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 border-b border-hairline">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum">
              Purpose &amp; Role in College
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-violet leading-tight">
              A shared rehearsal room, stage, and archive for every batch.
            </h2>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
              Within a historic campus known for academic depth and cultural vibrancy, WMC gives students a dedicated home to explore contemporary Western music — from rock, blues, grunge, jazz, pop, soul, and R&amp;B to unplugged folk, choral harmonies, and original songwriting.
            </p>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
              Rather than operating only as a short-lived event committee, the club fosters mentorship between seniors and newcomers, prepares musicians for inter-college competitions, preserves contribution transparency, and builds a lasting record of participation for every member.
            </p>
          </div>
          <blockquote className="lg:col-span-5 bg-ivory-surface border-l-4 border-plum border-y border-r border-hairline rounded-r-lg p-8 space-y-4">
            <p aria-hidden="true" className="font-serif text-3xl text-plum leading-none">♫</p>
            <p className="font-serif italic text-xl sm:text-2xl text-violet leading-snug">
              Self-taught beginners, school-band veterans, and conservatory-trained vocalists stand on the same stage here.
            </p>
            <div className="staff-bar-divider" aria-hidden="true" />
            <p className="text-xs uppercase tracking-[0.12em] text-ink-subtle font-medium">
              Western Music Club · Est. at Urquhart Square
            </p>
          </blockquote>
        </div>
      </section>

      {/* What We Do — Core Activities */}
      <section className="bg-ivory-warm/45 border-b border-hairline py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Activities &amp; Tracks
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-violet">
              Six pillars of club life.
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              ['01', 'Vocal Auditions', 'Dual-mode online and offline auditions capturing vocal range, preferred genres, backing-track needs, and individual song choices.'],
              ['02', 'Band & Instrumental Intake', 'Structured assessment across guitar, keyboard/piano, bass, drums, cajón, percussion, ukulele, and beatboxing to form cohesive ensembles.'],
              ['03', 'Winter Music Festival', 'Flagship five-day singing competition co-organised with the Eastern Music Club celebrating vocal diversity across genres.'],
              ['04', 'Workshops & Jam Culture', 'Collaborative practice sessions pairing experienced instrumentalists with newer members to strengthen live performance confidence.'],
              ['05', 'Farewells & Club Gatherings', 'Memorable campus events such as The Final Encore, backed by transparent receipt tracking and community participation.'],
              ['06', 'Verified Certificates & Archive', 'Permanent institutional records connecting audition histories, contributions, and publicly verifiable recognition certificates.'],
            ].map(([num, title, desc]) => (
              <div key={num} className="bg-ivory-surface border border-hairline rounded-lg p-7">
                <p className="font-mono text-xs text-plum font-semibold mb-4 pb-3 border-b border-hairline tabular-nums">
                  {num}
                </p>
                <h3 className="font-serif text-2xl text-violet mb-2">{title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* History & Evolution Timeline */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20 border-b border-hairline">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              History &amp; Achievements
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-violet mb-4">
              How our collective has grown.
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              Every chapter adds new voices, instruments, collaborations, and documented milestones to Scottish Church College&rsquo;s musical heritage.
            </p>
          </div>
          <div className="lg:col-span-8 divide-y divide-hairline border-t border-b border-hairline">
            {milestones.map(([label, heading, body]) => (
              <div key={heading} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3 items-baseline">
                <p className="sm:col-span-3 font-mono text-xs uppercase tracking-wider text-plum font-medium">
                  {label}
                </p>
                <div className="sm:col-span-9 space-y-1.5">
                  <h3 className="font-serif text-xl sm:text-2xl text-violet">{heading}</h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Community Across Departments (no fabricated numbers, grounded in actual roster) */}
      <section className="relative tempo-dot-pattern py-20 border-b border-hairline">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="bg-ivory-surface border border-hairline rounded-lg p-8 sm:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
                  Our Community
                </p>
                <h2 className="font-serif text-3xl text-violet mb-4">
                  Musicians from every corner of campus.
                </h2>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Our audition and event records bring together students spanning humanities, commerce, management, and pure sciences — proving music belongs across every academic discipline at Scottish Church College.
                </p>
              </div>
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                {departments.map((dept) => (
                  <div key={dept} className="border-b border-hairline pb-2.5 flex items-center gap-2 text-violet">
                    <span aria-hidden="true" className="text-plum text-xs">♪</span>
                    <span className="font-medium">{dept}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
        <div className="violet-dusk-gradient text-ivory rounded-lg p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h2 className="font-serif text-3xl text-ivory mb-2">
              Be part of the next chapter.
            </h2>
            <p className="text-sm text-ivory/80 max-w-xl">
              Explore upcoming programmes, check audition tracks, connect your Phone OTP profile, or support club equipment from ₹10.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              onClick={() => onNavigate('events')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-champagne text-violet-deep text-sm font-semibold rounded-md hover:bg-ivory cursor-pointer"
            >
              <span>Events</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('auditions')}
              className="px-5 py-2.5 border border-champagne/40 text-ivory text-sm font-medium rounded-md hover:bg-ivory/10 cursor-pointer"
            >
              Auditions
            </button>
            <button
              onClick={() => onNavigate('members')}
              className="px-5 py-2.5 border border-champagne/40 text-ivory text-sm font-medium rounded-md hover:bg-ivory/10 cursor-pointer"
            >
              Profiles
            </button>
            <button
              onClick={() => onNavigate('donate')}
              className="px-5 py-2.5 text-champagne text-sm font-medium underline underline-offset-4 hover:text-ivory cursor-pointer"
            >
              Donate Us
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await submitContactMessage({ name, email, phone, subject, message });
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Could not send your message right now. Please email us directly.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 reveal-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-8">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
              Reach the Committee
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-violet mb-4">
              Contact Us
            </h1>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
              Questions regarding auditions, Winter Music Festival submissions, certificate corrections, collaborations, or supporting the club? Reach out directly.
            </p>
          </div>

          <div className="space-y-5 pt-6 border-t border-hairline text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-plum mt-1 shrink-0" />
              <div>
                <p className="font-medium text-violet">Official Email</p>
                <a
                  href={`mailto:${CLUB_CONTACT_EMAIL}`}
                  className="text-ink-muted hover:text-plum underline underline-offset-4"
                >
                  {CLUB_CONTACT_EMAIL}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-plum mt-1 shrink-0" />
              <div>
                <p className="font-medium text-violet">Campus Venues</p>
                <p className="text-ink-muted leading-relaxed">
                  Scottish Church College<br />
                  1 &amp; 3 Urquhart Square, Kolkata 700006<br />
                  Sri Abhay Charan De Seminar Hall · Room JB 9
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-ivory-surface border border-hairline rounded-lg p-8 sm:p-10">
          {submitted ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-10 h-10 text-plum mx-auto mb-3" />
              <h2 className="font-serif text-2xl text-violet mb-2">Message received</h2>
              <p className="text-sm text-ink-muted mb-6">
                Thank you for writing to the Western Music Club. Our committee will respond via email shortly.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="px-5 py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <h2 className="font-serif text-2xl text-violet mb-1">Write to us</h2>
              {error && (
                <p className="text-xs text-plum bg-plum/10 border border-plum/30 rounded-md p-3">
                  {error}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-medium text-ink mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-medium text-ink mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-phone" className="block text-xs font-medium text-ink mb-1.5">
                    Phone Number (optional)
                  </label>
                  <input
                    id="c-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="c-subject" className="block text-xs font-medium text-ink mb-1.5">
                    Subject
                  </label>
                  <input
                    id="c-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="c-message" className="block text-xs font-medium text-ink mb-1.5">
                  Message
                </label>
                <textarea
                  id="c-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm resize-y"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep transition-colors disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
