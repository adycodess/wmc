import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, ExternalLink, LogOut, ShieldCheck, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getMemberHistory,
  saveUserProfile,
  uploadMediaFile,
} from '../lib/firestoreService';
import type {
  AuditionSubmission,
  CertificateRecord,
  DonationRecord,
  FarewellContribution,
  PageRoute,
  WinterFestivalRegistration,
} from '../lib/types';
import { formatTimestamp, safeUrl } from '../lib/utils';

export const ProfilePage: React.FC<{ onNavigate: (route: PageRoute) => void }> = ({
  onNavigate,
}) => {
  const { user, profile, authReady, isAdmin, openAuthModal, refreshProfile, signOut } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [college, setCollege] = useState('Scottish Church College');
  const [department, setDepartment] = useState('');
  const [yearSemester, setYearSemester] = useState('');
  const [instrument, setInstrument] = useState('');
  const [genres, setGenres] = useState('');
  const [bio, setBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [publicOptIn, setPublicOptIn] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [historyLoading, setHistoryLoading] = useState(true);
  const [history, setHistory] = useState<{
    auditions: AuditionSubmission[];
    farewell: FarewellContribution[];
    winterFestival: WinterFestivalRegistration[];
    certificates: CertificateRecord[];
    donations: DonationRecord[];
  }>({
    auditions: [],
    farewell: [],
    winterFestival: [],
    certificates: [],
    donations: [],
  });

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setEmail(profile.email || user?.email || '');
      setPhone(profile.phone || user?.phoneNumber || '');
      setCollege(profile.college || 'Scottish Church College');
      setDepartment(profile.department || '');
      setYearSemester(profile.yearSemester || '');
      setInstrument(profile.instrument || '');
      setGenres(profile.genres || '');
      setBio(profile.bio || '');
      setPhotoUrl(profile.photoUrl || user?.photoURL || '');
      setPublicOptIn(Boolean(profile.publicDirectoryOptIn));
    }
  }, [profile, user]);

  useEffect(() => {
    if (!user) {
      setHistoryLoading(false);
      return;
    }
    setHistoryLoading(true);
    void getMemberHistory(user.uid, user.phoneNumber || profile?.phone).then((res) => {
      setHistory(res);
      setHistoryLoading(false);
    });
  }, [user, profile?.phone]);

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-5 py-20 text-center text-sm text-ink-muted">
        Loading your profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center reveal-in">
        <p className="text-xs uppercase tracking-[0.14em] text-plum mb-3">Member Portal</p>
        <h1 className="font-serif text-4xl text-violet mb-4">Your Club Profile</h1>
        <p className="text-sm sm:text-base text-ink-muted leading-relaxed mb-8">
          Sign in with your verified mobile number (or Google account) to view your audition records, Farewell contribution, Winter Music Festival registration, and issued certificates in one private timeline.
        </p>
        <button
          onClick={openAuthModal}
          className="px-6 py-3 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await saveUserProfile(
        user.uid,
        {
          fullName,
          email,
          phone,
          phoneVerified: Boolean(user.phoneNumber),
          college,
          department,
          yearSemester,
          instrument,
          genres,
          bio,
          photoUrl,
          publicDirectoryOptIn: publicOptIn,
        },
        Boolean(user.phoneNumber),
      );
      await refreshProfile();
      setSavedMsg('Profile saved.');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch {
      setSavedMsg('Could not save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 5 * 1024 * 1024) return;
    try {
      const url = await uploadMediaFile(file, 'profiles');
      setPhotoUrl(url);
    } catch {
      // keep existing avatar if storage is unavailable
    }
  };

  const vocalHistory = history.auditions.filter(
    (a) => a.sourceDatabase === 'vocal_auditions_2026' || a.track === 'vocal',
  );
  const bandHistory = history.auditions.filter(
    (a) => a.sourceDatabase === 'band_auditions_2026' || a.track === 'band',
  );
  const hasAnyActivity =
    vocalHistory.length > 0 ||
    bandHistory.length > 0 ||
    history.farewell.length > 0 ||
    history.winterFestival.length > 0 ||
    history.donations.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 reveal-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-hairline mb-10">
        <div className="flex items-center gap-4">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={fullName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-hairline"
            />
          ) : (
            <div className="w-16 h-16 rounded-full violet-dusk-gradient text-champagne font-serif text-2xl flex items-center justify-center shrink-0">
              {(fullName || 'M').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-violet">
              {fullName || 'Club Member'}
            </h1>
            <p className="text-xs text-ink-subtle mt-1 flex flex-wrap items-center gap-2">
              {user.phoneNumber ? (
                <span className="inline-flex items-center gap-1 text-plum font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Phone Verified ({user.phoneNumber})
                </span>
              ) : (
                <span>{user.email}</span>
              )}
              {isAdmin && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    onClick={() => onNavigate('admin')}
                    className="text-violet font-semibold underline underline-offset-4 cursor-pointer"
                  >
                    Open Admin Dashboard
                  </button>
                </>
              )}
            </p>
          </div>
        </div>

        <button
          onClick={() => void signOut()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-ink-muted hover:text-violet rounded-md cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Editable Profile Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-ivory-surface border border-hairline rounded-lg p-7 space-y-4 h-fit"
        >
          <h2 className="font-serif text-2xl text-violet">Personal Details</h2>
          {savedMsg && (
            <p className="text-xs text-violet bg-champagne/40 border border-champagne-muted rounded-md px-3 py-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {savedMsg}
            </p>
          )}

          <div>
            <label className="block text-xs font-medium text-ink mb-1">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 bg-ivory border border-hairline rounded-md text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={Boolean(user.phoneNumber)}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 bg-ivory border border-hairline rounded-md text-sm tabular-nums disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-ivory border border-hairline rounded-md text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">College</label>
              <input
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full px-3 py-2 bg-ivory border border-hairline rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Department</label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 bg-ivory border border-hairline rounded-md text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Year / Semester</label>
              <input
                value={yearSemester}
                onChange={(e) => setYearSemester(e.target.value)}
                placeholder="e.g., 3rd Semester"
                className="w-full px-3 py-2 bg-ivory border border-hairline rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Voice / Instrument</label>
              <input
                value={instrument}
                onChange={(e) => setInstrument(e.target.value)}
                placeholder="Vocals, Guitar, Keys..."
                className="w-full px-3 py-2 bg-ivory border border-hairline rounded-md text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1">Preferred Genres</label>
            <input
              value={genres}
              onChange={(e) => setGenres(e.target.value)}
              placeholder="Indie, Rock, Jazz, Acoustic..."
              className="w-full px-3 py-2 bg-ivory border border-hairline rounded-md text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1">Short Bio (optional)</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 bg-ivory border border-hairline rounded-md text-sm"
            />
          </div>

          <div>
            <label className="inline-flex items-center gap-2 text-xs text-violet cursor-pointer hover:text-plum">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload profile photo (max 5 MB)</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          <label className="flex items-start gap-2.5 pt-2 text-xs text-ink-muted cursor-pointer">
            <input
              type="checkbox"
              checked={publicOptIn}
              onChange={(e) => setPublicOptIn(e.target.checked)}
              className="mt-0.5 accent-violet"
            />
            <span>
              List my name, department, and instrument in the public Members Directory (phone number and email remain strictly private).
            </span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Involvement Timeline & Certificates */}
        <div className="lg:col-span-7 space-y-10">
          {/* Certificates */}
          <section className="bg-ivory-surface border border-hairline rounded-lg p-7">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl text-violet">Certificates & Recognitions</h2>
              <button
                onClick={() => onNavigate('certificates')}
                className="text-xs font-medium text-plum hover:text-violet cursor-pointer"
              >
                Verify by ID →
              </button>
            </div>
            {history.certificates.length === 0 ? (
              <p className="text-sm text-ink-muted">
                No certificates linked to this account yet. Issued certificates appear here once approved by club administrators.
              </p>
            ) : (
              <div className="divide-y divide-hairline">
                {history.certificates.map((c) => (
                  <div key={c.certificateId} className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-serif text-lg text-violet">{c.eventTitle}</p>
                      <p className="text-xs text-ink-subtle capitalize">
                        {c.recognitionType.replace('_', ' ')} ·{' '}
                        <span className="font-mono tabular-nums">{c.certificateId}</span>
                      </p>
                    </div>
                    <a
                      href={`/?cert=${encodeURIComponent(c.certificateId)}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-plum hover:text-violet shrink-0"
                    >
                      <Award className="w-3.5 h-3.5" />
                      Open
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Conditional Club Involvement History (only renders applicable sections) */}
          <section className="bg-ivory-surface border border-hairline rounded-lg p-7 space-y-6">
            <h2 className="font-serif text-2xl text-violet">Club Involvement History</h2>
            {historyLoading ? (
              <p className="text-sm text-ink-muted">Loading your activity history...</p>
            ) : !hasAnyActivity ? (
              <div className="py-4 text-sm text-ink-muted space-y-3">
                <p>No linked event submissions or auditions found under this account yet.</p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => onNavigate('winter-festival')}
                    className="px-4 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep cursor-pointer"
                  >
                    Register for Winter Festival
                  </button>
                  <button
                    onClick={() => onNavigate('auditions')}
                    className="px-4 py-2 bg-ivory border border-hairline text-violet text-xs font-medium rounded-md hover:bg-ivory-warm cursor-pointer"
                  >
                    Explore Auditions
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {vocalHistory.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-plum font-medium border-b border-hairline pb-1.5">
                      Vocal Audition History ({vocalHistory.length})
                    </p>
                    {vocalHistory.map((v) => (
                      <div key={v.id} className="bg-ivory border border-hairline rounded-md p-4 text-xs space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-serif text-lg text-violet">{v.song || 'Vocal Audition Submission'}</p>
                          <span className="capitalize font-medium text-plum shrink-0">{v.status.replace('_', ' ')}</span>
                        </div>
                        <p className="text-ink-subtle tabular-nums">
                          {v.originalTimestamp || formatTimestamp(v.createdAt)} · {v.auditionMode || '—'} · {v.preferredDate || '—'} {v.preferredTimeReadable || v.preferredTime || ''}
                        </p>
                        <p className="text-ink-muted">
                          {[v.preferredGenre, v.vocalRange ? `Range: ${v.vocalRange}` : ''].filter(Boolean).join(' · ') || '—'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {bandHistory.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-plum font-medium border-b border-hairline pb-1.5">
                      Band Audition History ({bandHistory.length})
                    </p>
                    {bandHistory.map((b) => {
                      const videoHref = safeUrl(b.videoLink);
                      return (
                        <div key={b.id} className="bg-ivory border border-hairline rounded-md p-4 text-xs space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-serif text-lg text-violet">{b.instrument || 'Band Audition Submission'}</p>
                            <span className="capitalize font-medium text-plum shrink-0">{b.status.replace('_', ' ')}</span>
                          </div>
                          <p className="text-ink-subtle tabular-nums">
                            {b.originalTimestamp || formatTimestamp(b.createdAt)} · Experience: {b.yearsOfExperience || '—'} yrs
                          </p>
                          <p className="text-ink-muted">
                            {[b.preferredGenre, b.otherInstruments ? `Other: ${b.otherInstruments}` : ''].filter(Boolean).join(' · ') || '—'}
                          </p>
                          {videoHref && (
                            <a
                              href={videoHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-plum underline underline-offset-4 pt-1"
                            >
                              View submitted video <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {history.farewell.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-plum font-medium border-b border-hairline pb-1.5">
                      Farewell Contribution History ({history.farewell.length})
                    </p>
                    {history.farewell.map((f) => (
                      <div key={f.id} className="bg-ivory border border-hairline rounded-md p-4 text-xs space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-serif text-lg text-violet tabular-nums">₹{f.amountInr} · The Final Encore</p>
                          <span className="capitalize font-medium text-plum shrink-0">{f.status.replace('_', ' ')}</span>
                        </div>
                        <p className="font-mono text-[11px] text-ink-muted">
                          Receipt: {f.receiptId || '—'}
                        </p>
                        <p className="text-ink-subtle tabular-nums">
                          {f.originalTimestamp || formatTimestamp(f.createdAt)} · UPI: {f.upiId || f.paidToUpi || '—'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {history.winterFestival.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-plum font-medium border-b border-hairline pb-1.5">
                      Winter Music Festival ({history.winterFestival.length})
                    </p>
                    {history.winterFestival.map((w) => (
                      <div key={w.id} className="bg-ivory border border-hairline rounded-md p-4 text-xs space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-serif text-lg text-violet">{w.singingCategory}</p>
                          <span className="capitalize font-medium text-plum shrink-0">{w.status.replace('_', ' ')}</span>
                        </div>
                        <p className="font-mono text-[11px] text-ink-muted">{w.registrationId}</p>
                      </div>
                    ))}
                  </div>
                )}

                {history.donations.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-plum font-medium border-b border-hairline pb-1.5">
                      Club Donations ({history.donations.length})
                    </p>
                    {history.donations.map((d) => (
                      <div key={d.id} className="bg-ivory border border-hairline rounded-md p-4 text-xs flex items-center justify-between gap-2">
                        <div>
                          <p className="font-medium text-violet tabular-nums">₹{d.amountInr} · {d.purpose}</p>
                          <p className="font-mono text-[11px] text-ink-subtle">{d.receiptNumber || '—'}</p>
                        </div>
                        <span className="capitalize font-medium text-plum shrink-0">{d.status.replace('_', ' ')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
