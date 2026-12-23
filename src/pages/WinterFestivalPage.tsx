import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, Upload, Link2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitWinterFestivalRegistration, uploadMediaFile } from '../lib/firestoreService';
import { WINTER_FESTIVAL_FAQS, WINTER_FESTIVAL_SCHEDULE } from '../lib/seedData';
import { isValidIndianPhone, safeUrl } from '../lib/utils';
import type { PageRoute, WinterFestivalRegistration } from '../lib/types';

const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

export const WinterFestivalPage: React.FC<{ onNavigate: (route: PageRoute) => void }> = ({
  onNavigate,
}) => {
  const { user, profile, openAuthModal } = useAuth();
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [email, setEmail] = useState(profile?.email || user?.email || '');
  const [phone, setPhone] = useState(profile?.phone || user?.phoneNumber || '');
  const [college, setCollege] = useState(profile?.college || 'Scottish Church College');
  const [department, setDepartment] = useState(profile?.department || '');
  const [singingCategory, setSingingCategory] = useState('Western Contemporary / Pop / Indie');
  const [genre, setGenre] = useState('');
  const [competitionDetails, setCompetitionDetails] = useState('');

  const [videoMode, setVideoMode] = useState<'upload' | 'link'>('upload');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoLink, setVideoLink] = useState('');
  const [uploadPct, setUploadPct] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<WinterFestivalRegistration | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) {
      setVideoFile(null);
      return;
    }
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      setError('Invalid video format. Please upload MP4, MOV, or WebM.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setError('Video file exceeds the 100 MB limit. Compress the file or share an unlisted video link.');
      e.target.value = '';
      return;
    }
    setVideoFile(file);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    setError('');
    if (!isValidIndianPhone(phone)) {
      setError('Please enter a valid mobile number so we can link your registration to your profile.');
      return;
    }

    let finalVideoUrl = '';
    let videoFileName = '';
    let videoMimeType = '';
    let videoSizeBytes = 0;

    setBusy(true);
    try {
      if (videoMode === 'upload') {
        if (!videoFile) {
          setError('Please choose a singing performance video file to upload.');
          setBusy(false);
          return;
        }
        try {
          finalVideoUrl = await uploadMediaFile(videoFile, 'winter-videos', (pct) => {
            setUploadPct(pct);
          });
          videoFileName = videoFile.name;
          videoMimeType = videoFile.type;
          videoSizeBytes = videoFile.size;
        } catch {
          setError(
            'Direct video upload to Storage failed. Verify Firebase Storage rules or switch to "Unlisted Link" to submit immediately.',
          );
          setBusy(false);
          return;
        }
      } else {
        const cleaned = safeUrl(videoLink);
        if (!cleaned) {
          setError('Enter a valid https:// unlisted YouTube, Google Drive, or Dropbox video URL.');
          setBusy(false);
          return;
        }
        finalVideoUrl = cleaned;
        videoFileName = 'External Link Submission';
      }

      const saved = await submitWinterFestivalRegistration({
        userId: user.uid,
        fullName,
        email,
        phone,
        college,
        department,
        singingCategory,
        genre,
        competitionDetails,
        videoUrl: finalVideoUrl,
        videoFileName,
        videoMimeType,
        videoSizeBytes,
      });
      setReceipt(saved);
    } catch {
      setError('Could not complete your registration. Please review your entries and try again.');
    } finally {
      setBusy(false);
      setUploadPct(0);
    }
  };

  return (
    <div className="reveal-in">
      {/* Typographic Festival Hero */}
      <section className="violet-dusk-gradient text-ivory">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-champagne mb-4">
              Western Music Club × Eastern Music Club
            </p>
            <h1 className="font-serif text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.05]">
              Winter Music Festival 2026
            </h1>
            <p className="font-serif italic text-xl text-champagne/85 mt-3">
              Five-day inter-collegiate singing competition at Scottish Church College.
            </p>
          </div>
          <div className="lg:col-span-4 space-y-5">
            <p className="text-sm text-ivory/80 leading-relaxed">
              Submit one live singing video performance across solo, duet, contemporary, classical, or fusion categories.
            </p>
            <a
              href="#festival-register"
              className="inline-flex items-center justify-center w-fit px-6 py-3 bg-champagne text-violet-deep text-sm font-semibold rounded-md hover:bg-ivory transition-colors"
            >
              Register & Submit Video
            </a>
          </div>
        </div>
      </section>

      {/* Five-Day Schedule */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
            Programme Schedule
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-violet">
            Five Days of Live Performance
          </h2>
        </div>

        <div className="border-t border-hairline divide-y divide-hairline">
          {WINTER_FESTIVAL_SCHEDULE.map((item) => (
            <div
              key={item.day}
              className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
            >
              <span className="md:col-span-2 font-mono text-sm font-semibold text-plum tabular-nums">
                {item.day}
              </span>
              <div className="md:col-span-5">
                <h3 className="font-serif text-xl text-violet">{item.title}</h3>
                <p className="text-xs text-ink-subtle mt-1">{item.focus}</p>
              </div>
              <p className="md:col-span-5 text-sm text-ink-muted leading-relaxed">
                {item.details}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Rules & Registration Portal */}
      <section
        id="festival-register"
        className="bg-ivory-warm/70 border-y border-hairline py-20"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-6">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
                Guidelines
              </p>
              <h2 className="font-serif text-3xl text-violet mb-3">
                Rules & Eligibility
              </h2>
            </div>
            <ul className="space-y-3 text-sm text-ink-muted leading-relaxed border-t border-hairline pt-5">
              <li>Open to currently enrolled college and university students across all streams.</li>
              <li>Submit one clear live singing video (MP4, MOV, or WebM up to 100 MB, or unlisted video link).</li>
              <li>No autotune or heavy pitch-correction allowed on preliminary submissions.</li>
              <li>Cross-college participants must specify their full institution name.</li>
              <li>Finalists perform live during Days 04 and 05 at Scottish Church College.</li>
              <li>Certificates are reviewed and issued by administrators after the finale.</li>
            </ul>
            <div className="pt-4 border-t border-hairline text-xs text-ink-subtle leading-relaxed">
              Need assistance? Email{' '}
              <a
                href="mailto:sccwesternmusicclub@gmail.com"
                className="text-violet underline underline-offset-4"
              >
                sccwesternmusicclub@gmail.com
              </a>
              .
            </div>
          </div>

          <div className="lg:col-span-8 bg-ivory-surface border border-hairline rounded-lg p-8 sm:p-10">
            {receipt ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-12 h-12 text-plum mx-auto mb-4" />
                <p className="text-xs uppercase tracking-[0.14em] text-ink-subtle mb-1">
                  Registration Confirmed
                </p>
                <h3 className="font-serif text-3xl text-violet mb-3">
                  You&apos;re registered for Winter Music Festival
                </h3>
                <p className="font-mono text-lg font-semibold text-plum bg-ivory-warm inline-block px-5 py-2.5 rounded-md border border-hairline mb-5 tabular-nums">
                  {receipt.registrationId}
                </p>
                <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed mb-7">
                  Your performance entry for <strong className="text-violet">{receipt.singingCategory}</strong> is saved and linked to your profile.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    onClick={() => onNavigate('profile')}
                    className="px-5 py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep cursor-pointer"
                  >
                    View in My Profile
                  </button>
                  <button
                    onClick={() => setReceipt(null)}
                    className="px-5 py-2.5 bg-ivory border border-hairline text-violet text-sm font-medium rounded-md hover:bg-ivory-warm cursor-pointer"
                  >
                    Submit another entry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-5">
                <div className="pb-4 border-b border-hairline">
                  <h2 className="font-serif text-2xl sm:text-3xl text-violet">
                    Festival Registration
                  </h2>
                  <p className="text-sm text-ink-muted mt-1">
                    {user
                      ? 'Submitting as a verified member — a unique Registration ID is generated immediately.'
                      : 'Sign in with your mobile number or Google account to link your registration automatically.'}
                  </p>
                </div>

                {error && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-plum/10 border border-plum/30 text-xs text-violet leading-relaxed">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-plum" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1.5">Mobile Number</label>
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
                    <label className="block text-xs font-medium text-ink mb-1.5">
                      College / Institution
                    </label>
                    <input
                      required
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1.5">
                      Department (optional)
                    </label>
                    <input
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1.5">
                      Singing Category
                    </label>
                    <select
                      value={singingCategory}
                      onChange={(e) => setSingingCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                    >
                      <option>Western Contemporary / Pop / Indie</option>
                      <option>Western Rock / Alternative</option>
                      <option>Eastern Semi-Classical / Modern</option>
                      <option>Acoustic Folk & Singer-Songwriter</option>
                      <option>Cross-Tradition Fusion</option>
                      <option>Collaborative Duet</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1.5">
                      Preferred Genre / Style
                    </label>
                    <input
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1.5">
                      Song / Competition Notes
                    </label>
                    <input
                      value={competitionDetails}
                      onChange={(e) => setCompetitionDetails(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                    <label className="text-xs font-medium text-ink">
                      Performance Video Submission
                    </label>
                    <div className="flex items-center gap-1 p-1 bg-ivory-warm rounded-md">
                      <button
                        type="button"
                        onClick={() => setVideoMode('upload')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                          videoMode === 'upload'
                            ? 'bg-violet text-ivory'
                            : 'text-ink-muted hover:text-violet'
                        }`}
                      >
                        <Upload className="w-3 h-3" />
                        Upload File
                      </button>
                      <button
                        type="button"
                        onClick={() => setVideoMode('link')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                          videoMode === 'link'
                            ? 'bg-violet text-ivory'
                            : 'text-ink-muted hover:text-violet'
                        }`}
                      >
                        <Link2 className="w-3 h-3" />
                        Unlisted Link
                      </button>
                    </div>
                  </div>

                  {videoMode === 'upload' ? (
                    <div className="p-5 bg-ivory border border-dashed border-plum/40 rounded-md text-center">
                      <input
                        id="wmf-video-file"
                        type="file"
                        accept="video/mp4,video/quicktime,video/webm"
                        onChange={handleFileChange}
                        className="block w-full text-xs text-ink-muted file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-violet file:text-ivory hover:file:bg-violet-deep cursor-pointer"
                      />
                      <p className="text-[11px] text-ink-subtle mt-2">
                        Accepted: MP4, MOV, WebM · Maximum 100 MB
                        {videoFile ? ` · Selected: ${videoFile.name} (${(videoFile.size / (1024 * 1024)).toFixed(1)} MB)` : ''}
                      </p>
                      {busy && uploadPct > 0 && (
                        <div className="mt-3 w-full h-1.5 bg-ivory-warm rounded-full overflow-hidden">
                          <div
                            className="h-full bg-plum transition-all"
                            style={{ width: `${uploadPct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <input
                      type="url"
                      required={videoMode === 'link'}
                      value={videoLink}
                      onChange={(e) => setVideoLink(e.target.value)}
                      placeholder="https://youtu.be/... or Google Drive share link"
                      className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
                    />
                  )}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full sm:w-auto px-7 py-3 bg-violet text-ivory text-sm font-semibold rounded-md hover:bg-violet-deep transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {user
                    ? busy
                      ? uploadPct > 0
                        ? `Uploading (${uploadPct}%)...`
                        : 'Submitting...'
                      : 'Complete Registration'
                    : 'Sign In & Register'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-20">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
          Frequently Asked Questions
        </p>
        <h2 className="font-serif text-3xl text-violet mb-8">Festival Details</h2>
        <div className="border-t border-hairline divide-y divide-hairline">
          {WINTER_FESTIVAL_FAQS.map((faq, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={faq.q} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-serif text-lg text-violet">{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-plum shrink-0 transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <p className="mt-3 text-sm text-ink-muted leading-relaxed">{faq.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
