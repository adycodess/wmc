import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitLiveAudition } from '../lib/firestoreService';
import { BAND_INSTRUMENTS } from '../lib/seedData';
import type { PageRoute } from '../lib/types';

export const AuditionsPage: React.FC<{ onNavigate: (route: PageRoute) => void }> = ({
  onNavigate,
}) => {
  const { user, profile, openAuthModal } = useAuth();
  const [track, setTrack] = useState<'vocal' | 'band'>('vocal');
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [email, setEmail] = useState(profile?.email || user?.email || '');
  const [phone, setPhone] = useState(profile?.phone || user?.phoneNumber || '');
  const [department, setDepartment] = useState(profile?.department || '');
  const [yearSemester, setYearSemester] = useState(profile?.yearSemester || '1st Semester');
  const [songOrInstrument, setSongOrInstrument] = useState('');
  const [genre, setGenre] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const [experience, setExperience] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    setError('');
    setBusy(true);
    try {
      await submitLiveAudition({
        track,
        userId: user.uid,
        fullName: fullName || profile?.fullName || 'Applicant',
        email,
        phone,
        department,
        yearSemester,
        preferredGenre: genre,
        song: track === 'vocal' ? songOrInstrument : '',
        instrument: track === 'band' ? songOrInstrument : '',
        videoLink: track === 'band' ? videoLink : '',
        previousExperience: experience,
        auditionMode: track === 'vocal' ? 'Offline / Online' : 'Video Submission',
      });
      setSubmitted(true);
    } catch {
      setError('Could not save your audition application. Please verify all fields and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 reveal-in">
      <div className="max-w-3xl mb-12">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-3">
          Annual Intake · Dual Tracks
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-violet mb-4">
          Club Auditions
        </h1>
        <p className="text-base text-ink-muted leading-relaxed">
          Separate tracks for vocalists and instrumentalists, preserving both legacy databases from{' '}
          <span className="font-mono text-xs text-violet">westernmusicclubbandauditions.netlify.app</span>.
        </p>
      </div>

      {/* Minimal Typographic Track Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-14">
        <div className="bg-ivory-surface border border-hairline rounded-lg p-8 flex flex-col">
          <p className="text-xs text-plum font-mono mb-3">Database 01 · Closed 22 Sept 2026</p>
          <h2 className="font-serif text-2xl sm:text-3xl text-violet mb-3">Vocal Auditions 2026</h2>
          <p className="text-sm text-ink-muted leading-relaxed mb-5">
            Open to 1st and 2nd Semester vocalists. One song or excerpt up to 3 minutes, any genre, with optional backing track.
          </p>
          <dl className="space-y-3 text-xs text-ink-muted border-t border-hairline pt-4 mt-auto">
            <div>
              <dt className="font-medium text-violet">1st Semester (Offline)</dt>
              <dd>Sri Abhay Charan De Seminar Hall · 21 Sept, 1:30–2:30 PM</dd>
            </div>
            <div>
              <dt className="font-medium text-violet">2nd Semester (Online / Offline)</dt>
              <dd>Google Meet (19–20 Sept, 8–10 PM) or Seminar Hall</dd>
            </div>
            <div>
              <dt className="font-medium text-violet">Preserved Schema</dt>
              <dd>21 original fields incl. Slot Request Type, Custom Time, Backing Track & private Reviews</dd>
            </div>
          </dl>
        </div>

        <div className="bg-ivory-surface border border-hairline rounded-lg p-8 flex flex-col">
          <p className="text-xs text-plum font-mono mb-3">Database 02 · Video Submission</p>
          <h2 className="font-serif text-2xl sm:text-3xl text-violet mb-3">Band Auditions 2026</h2>
          <p className="text-sm text-ink-muted leading-relaxed mb-5">
            Online video-link evaluations for instrumentalists and multi-instrumentalists across nine categories.
          </p>
          <dl className="space-y-3 text-xs text-ink-muted border-t border-hairline pt-4 mt-auto">
            <div>
              <dt className="font-medium text-violet">Instruments</dt>
              <dd className="leading-relaxed">{BAND_INSTRUMENTS.join(' · ')}</dd>
            </div>
            <div>
              <dt className="font-medium text-violet">Preserved Schema</dt>
              <dd>14 original fields incl. Experience, Video Link, Band History & Secondary Instruments</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Live Submission Form */}
      <div className="bg-ivory-surface border border-hairline rounded-lg p-8 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-hairline mb-6">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl text-violet mb-1">
              Submit for Next Audition Cycle
            </h2>
            <p className="text-sm text-ink-muted">
              Already auditioned in 2026? Sign in to check your history in{' '}
              <button
                onClick={() => onNavigate('profile')}
                className="text-plum underline underline-offset-4 cursor-pointer"
              >
                My Profile
              </button>
              .
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-ivory-warm rounded-md shrink-0">
            <button
              type="button"
              onClick={() => setTrack('vocal')}
              className={`px-4 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                track === 'vocal' ? 'bg-violet text-ivory' : 'text-ink-muted hover:text-violet'
              }`}
            >
              Vocal Track
            </button>
            <button
              type="button"
              onClick={() => setTrack('band')}
              className={`px-4 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                track === 'band' ? 'bg-violet text-ivory' : 'text-ink-muted hover:text-violet'
              }`}
            >
              Band Track
            </button>
          </div>
        </div>

        {submitted ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="w-10 h-10 text-plum mx-auto mb-3" />
            <h3 className="font-serif text-2xl text-violet mb-2">Application Saved</h3>
            <p className="text-sm text-ink-muted mb-5">
              Your {track} audition submission is saved and connected to your profile.
            </p>
            <button
              onClick={() => onNavigate('profile')}
              className="px-5 py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep cursor-pointer"
            >
              View in My Profile
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <p className="text-xs text-plum bg-plum/10 border border-plum/30 rounded-md p-3">
                {error}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">Phone Number</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">Email Address</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">Department</label>
                <input
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">Year / Semester</label>
                <select
                  value={yearSemester}
                  onChange={(e) => setYearSemester(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                >
                  <option>1st Semester</option>
                  <option>2nd Semester</option>
                  <option>3rd Semester</option>
                  <option>4th Semester</option>
                  <option>5th Semester</option>
                  <option>6th Semester</option>
                  <option>Postgraduate</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  {track === 'vocal' ? 'Prepared Song & Artist' : 'Primary Instrument'}
                </label>
                {track === 'vocal' ? (
                  <input
                    required
                    value={songOrInstrument}
                    onChange={(e) => setSongOrInstrument(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                  />
                ) : (
                  <select
                    required
                    value={songOrInstrument}
                    onChange={(e) => setSongOrInstrument(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                  >
                    <option value="">Select instrument</option>
                    {BAND_INSTRUMENTS.map((inst) => (
                      <option key={inst} value={inst}>
                        {inst}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">Preferred Genre</label>
                <input
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                />
              </div>
              {track === 'band' && (
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Audition Video Link (YouTube / Drive)
                  </label>
                  <input
                    type="url"
                    required
                    value={videoLink}
                    onChange={(e) => setVideoLink(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Previous Performance Experience (optional)
              </label>
              <textarea
                rows={3}
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep transition-colors disabled:opacity-60 cursor-pointer"
            >
              {user ? (busy ? 'Submitting...' : 'Submit Audition Application') : 'Sign In to Apply'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
