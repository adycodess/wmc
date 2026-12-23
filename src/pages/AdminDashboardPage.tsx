import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, ShieldCheck, Trash2 } from 'lucide-react';
import { BandAuditionsPanel } from '../components/admin/BandAuditionsPanel';
import { FarewellContributionsPanel } from '../components/admin/FarewellContributionsPanel';
import { LegacyImporterPanel } from '../components/admin/LegacyImporterPanel';
import { ParticipantDirectoryPanel } from '../components/admin/ParticipantDirectoryPanel';
import { VocalAuditionsPanel } from '../components/admin/VocalAuditionsPanel';
import { useAuth } from '../context/AuthContext';
import {
  assignAdminRole,
  deleteClubEvent,
  fetchAdminDashboardData,
  getSiteContent,
  issueCertificate,
  removeAdminRole,
  saveClubEvent,
  saveSiteContent,
  seedCatalogEvents,
  seedSuppliedDatabases,
  updateCertificateStatus,
  updateContactMessageStatus,
  updateDonationStatus,
  updateWinterRegistrationStatus,
} from '../lib/firestoreService';
import type {
  AdminRole,
  AdminUser,
  AuditionSubmission,
  AuditLog,
  CertificateRecord,
  ClubEvent,
  ContactMessage,
  DonationRecord,
  EventCategory,
  FarewellContribution,
  ImportBatch,
  ParticipantRecord,
  RecognitionType,
  SiteContent,
  WinterFestivalRegistration,
} from '../lib/types';
import { exportRowsToCsv, exportRowsToExcel, formatTimestamp, safeUrl } from '../lib/utils';

type AdminTab =
  | 'overview'
  | 'vocal'
  | 'band'
  | 'farewell'
  | 'winter'
  | 'participants'
  | 'events'
  | 'certificates'
  | 'donations'
  | 'database'
  | 'settings';

export const AdminDashboardPage: React.FC = () => {
  const { user, isAdmin, isSuperAdmin, adminRole, openAuthModal } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [autoSeeded, setAutoSeeded] = useState(false);

  const [participants, setParticipants] = useState<ParticipantRecord[]>([]);
  const [auditions, setAuditions] = useState<AuditionSubmission[]>([]);
  const [farewell, setFarewell] = useState<FarewellContribution[]>([]);
  const [winter, setWinter] = useState<WinterFestivalRegistration[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [importBatches, setImportBatches] = useState<ImportBatch[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent>({ key: 'main' });

  // Certificate form
  const [certRecipient, setCertRecipient] = useState('');
  const [certEvent, setCertEvent] = useState('Winter Music Festival 2026');
  const [certType, setCertType] = useState<RecognitionType>('participation');
  const [certUid, setCertUid] = useState('');
  const [certCitation, setCertCitation] = useState('');

  // Event form
  const [evtTitle, setEvtTitle] = useState('');
  const [evtCat, setEvtCat] = useState<EventCategory>('workshop');
  const [evtYear, setEvtYear] = useState(2026);
  const [evtDate, setEvtDate] = useState('');
  const [evtVenue, setEvtVenue] = useState('');
  const [evtSummary, setEvtSummary] = useState('');
  const [evtPhotoUrl, setEvtPhotoUrl] = useState('');

  // Admin role form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>('event_admin');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [data, content] = await Promise.all([fetchAdminDashboardData(), getSiteContent()]);
    setParticipants(data.participants);
    setAuditions(data.auditions);
    setFarewell(data.farewell);
    setWinter(data.winterFestival);
    setCertificates(data.certificates);
    setDonations(data.donations);
    setImportBatches(data.importBatches);
    setMessages(data.contactMessages);
    setAuditLogs(data.auditLogs);
    setAdmins(data.admins);
    setEvents(data.events);
    setSiteContent(content);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void loadAll();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadAll]);

  useEffect(() => {
    if (!loading && isSuperAdmin && !autoSeeded && participants.length === 0 && auditions.length === 0 && farewell.length === 0) {
      setAutoSeeded(true);
      void (async () => {
        try {
          const res = await seedSuppliedDatabases();
          if (res.writtenParticipants > 0 || res.writtenAuditions > 0 || res.writtenFarewell > 0) {
            await loadAll();
            flash(
              `Pre-populated ${res.writtenParticipants} unique profiles, ${res.writtenAuditions} auditions, and ${res.writtenFarewell} Farewell contributions.`,
            );
          }
        } catch (err) {
          console.warn('Auto pre-population skipped:', err);
        }
      })();
    }
  }, [loading, isSuperAdmin, autoSeeded, participants.length, auditions.length, farewell.length, loadAll]);

  const vocalCount = useMemo(
    () => auditions.filter((a) => a.sourceDatabase === 'vocal_auditions_2026' || a.track === 'vocal').length,
    [auditions],
  );
  const bandCount = useMemo(
    () => auditions.filter((a) => a.sourceDatabase === 'band_auditions_2026' || a.track === 'band').length,
    [auditions],
  );
  const flaggedCount = useMemo(
    () => participants.filter((p) => p.matchStatus === 'needs_review').length,
    [participants],
  );

  const activeParticipants = useMemo(
    () => participants.filter((p) => p.matchStatus !== 'merged'),
    [participants],
  );

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center reveal-in">
        <p className="text-xs uppercase tracking-[0.14em] text-plum mb-3">Restricted Access</p>
        <h1 className="font-serif text-4xl text-violet mb-4">Admin Dashboard</h1>
        <p className="text-sm text-ink-muted mb-8 leading-relaxed">
          Sign in with an authorised committee account to manage centralized records, legacy Excel/CSV imports, audition reviews, certificates, and donations.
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

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center reveal-in">
        <ShieldCheck className="w-10 h-10 text-plum mx-auto mb-3" />
        <h1 className="font-serif text-3xl text-violet mb-3">Administrator access required</h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          Your signed-in account ({user.email || user.phoneNumber}) does not currently hold administrator permissions. Contact the super administrator if you need access.
        </p>
      </div>
    );
  }

  // Exact 11-section Admin Navigation
  const tabs: { key: AdminTab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'vocal', label: `Vocal Auditions (${vocalCount})` },
    { key: 'band', label: `Band Auditions (${bandCount})` },
    { key: 'farewell', label: `Farewell Contributions (${farewell.length})` },
    { key: 'winter', label: `Winter Festival Registrations (${winter.length})` },
    { key: 'participants', label: `Participant Directory (${activeParticipants.length})` },
    { key: 'events', label: 'Events' },
    { key: 'certificates', label: `Certificates (${certificates.length})` },
    { key: 'donations', label: `Donations (${donations.length})` },
    { key: 'database', label: 'Database Management' },
    { key: 'settings', label: 'Settings' },
  ];

  const legacyUnloaded = vocalCount === 0 && bandCount === 0 && farewell.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16 reveal-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-hairline mb-6">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-1">
            Role: {adminRole?.replace('_', ' ')}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-violet">
            Administration Console
          </h1>
        </div>
        <button
          onClick={() => void loadAll()}
          className="px-4 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm cursor-pointer self-start sm:self-auto"
        >
          Refresh Records
        </button>
      </div>

      {notice && (
        <div className="mb-6 p-3.5 rounded-md bg-champagne/40 border border-champagne-muted text-sm text-violet">
          {notice}
        </div>
      )}

      {/* Horizontal 11-Section Navigation Rail */}
      <nav
        aria-label="Admin sections"
        className="flex items-center gap-1 overflow-x-auto pb-2 mb-8 border-b border-hairline"
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === t.key
                ? 'bg-violet text-ivory'
                : 'text-ink-muted hover:text-violet hover:bg-ivory-warm'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {loading ? (
        <div className="py-16 text-center text-sm text-ink-muted">Loading administrative records...</div>
      ) : (
        <>
          {/* 1. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-8">
              {legacyUnloaded && isSuperAdmin && (
                <div className="bg-champagne/30 border border-champagne-muted rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-serif text-lg text-violet">
                      Pre-populate the 3 supplied datasets
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Ready to generate 40 unified participant profiles and retain all 54 original Vocal, Band, and Farewell records (with Ady, Rishav, and Supriyo Chakraborty excluded).
                    </p>
                  </div>
                  <button
                    onClick={() => setTab('participants')}
                    className="px-4 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep cursor-pointer shrink-0 self-start sm:self-auto"
                  >
                    Open Participant Directory
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                {[
                  ['Central Participants', activeParticipants.length, `${flaggedCount} flagged for manual review`],
                  ['Vocal Auditions (DB 1)', vocalCount, '21 preserved fields'],
                  ['Band Auditions (DB 2)', bandCount, '14 preserved fields'],
                  ['Farewell (DB 3)', farewell.length, `₹${farewell.reduce((s, r) => s + (Number(r.amountInr) || 0), 0).toLocaleString('en-IN')} submitted`],
                  ['Winter Festival', winter.length, 'Live video submissions'],
                  ['Certificates Issued', certificates.filter((c) => c.status === 'issued').length, 'Publicly verifiable by ID'],
                  ['Pending Donations', donations.filter((d) => d.status === 'pending_verification').length, 'Awaiting treasurer confirmation'],
                  ['Verified Donations', `₹${donations.filter((d) => d.status === 'verified').reduce((s, d) => s + d.amountInr, 0).toLocaleString('en-IN')}`, 'Confirmed INR total'],
                ].map(([label, value, sub]) => (
                  <div key={String(label)} className="bg-ivory-surface border border-hairline rounded-lg p-5">
                    <p className="text-xs text-ink-subtle mb-2">{label}</p>
                    <p className="font-serif text-3xl text-violet tabular-nums mb-1">{value}</p>
                    <p className="text-[11px] text-ink-subtle truncate">{sub}</p>
                  </div>
                ))}
              </div>

              <div className="bg-ivory-surface border border-hairline rounded-lg p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl text-violet mb-1">
                    Sync Canonical Events to Database
                  </h2>
                  <p className="text-sm text-ink-muted">
                    Saves Winter Music Festival, Vocal Auditions 2026, Band Auditions 2026, and The Final Encore into Firestore for direct editing.
                  </p>
                </div>
                <button
                  onClick={async () => {
                    const n = await seedCatalogEvents();
                    await loadAll();
                    flash(n > 0 ? `Added ${n} canonical events.` : 'All canonical events are already synced.');
                  }}
                  className="px-5 py-2.5 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep cursor-pointer shrink-0"
                >
                  Sync Events
                </button>
              </div>
            </div>
          )}

          {/* 2. VOCAL AUDITIONS */}
          {tab === 'vocal' && (
            <VocalAuditionsPanel records={auditions} onRefresh={loadAll} onFlash={flash} />
          )}

          {/* 3. BAND AUDITIONS */}
          {tab === 'band' && (
            <BandAuditionsPanel records={auditions} onRefresh={loadAll} onFlash={flash} />
          )}

          {/* 4. FAREWELL CONTRIBUTIONS */}
          {tab === 'farewell' && (
            <FarewellContributionsPanel records={farewell} onRefresh={loadAll} onFlash={flash} />
          )}

          {/* 5. WINTER FESTIVAL REGISTRATIONS */}
          {tab === 'winter' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-plum mb-1">Live Portal</p>
                  <h2 className="font-serif text-3xl text-violet">Winter Festival Registrations</h2>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => exportRowsToExcel(winter as unknown as Record<string, unknown>[], 'winter_festival_2026')}
                    disabled={winter.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-ivory-surface border border-hairline text-xs text-violet rounded-md disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Excel
                  </button>
                  <button
                    onClick={() => exportRowsToCsv(winter as unknown as Record<string, unknown>[], 'winter_festival_2026')}
                    disabled={winter.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-ivory-surface border border-hairline text-xs text-violet rounded-md disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                </div>
              </div>
              <div className="bg-ivory-surface border border-hairline rounded-lg overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-hairline text-ink-subtle bg-ivory-warm/50">
                    <tr>
                      <th className="p-3 font-medium">Reg ID</th>
                      <th className="p-3 font-medium">Participant</th>
                      <th className="p-3 font-medium">Category</th>
                      <th className="p-3 font-medium">Video</th>
                      <th className="p-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {winter.length === 0 ? (
                      <tr><td colSpan={5} className="p-8 text-center text-ink-muted">No Winter Music Festival registrations yet.</td></tr>
                    ) : (
                      winter.map((w) => {
                        const vUrl = safeUrl(w.videoUrl);
                        return (
                          <tr key={w.id}>
                            <td className="p-3 font-mono text-violet tabular-nums">{w.registrationId}</td>
                            <td className="p-3">
                              <p className="font-medium text-ink">{w.fullName}</p>
                              <p className="text-[11px] text-ink-subtle">{w.college} · {w.phone}</p>
                            </td>
                            <td className="p-3">{w.singingCategory}</td>
                            <td className="p-3">
                              {vUrl ? (
                                <a href={vUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-plum underline underline-offset-4">
                                  Watch <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : '—'}
                            </td>
                            <td className="p-3">
                              <select
                                value={w.status}
                                onChange={async (e) => {
                                  if (!w.id) return;
                                  await updateWinterRegistrationStatus(w.id, e.target.value as WinterFestivalRegistration['status'], w.reviewerNotes || '');
                                  await loadAll();
                                  flash('Updated Winter Festival status.');
                                }}
                                className="px-2 py-1 bg-ivory border border-hairline rounded text-xs"
                              >
                                <option value="submitted">Submitted</option>
                                <option value="under_review">Under Review</option>
                                <option value="shortlisted">Shortlisted</option>
                                <option value="finalist">Finalist</option>
                                <option value="winner">Winner</option>
                                <option value="runner_up">Runner-Up</option>
                                <option value="declined">Declined</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. PARTICIPANT DIRECTORY */}
          {tab === 'participants' && (
            <ParticipantDirectoryPanel
              participants={participants}
              auditions={auditions}
              farewell={farewell}
              isSuperAdmin={isSuperAdmin}
              onRefresh={loadAll}
              onFlash={flash}
            />
          )}

          {/* 7. EVENTS */}
          {tab === 'events' && (
            <div className="space-y-8">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const cleanCover = evtPhotoUrl.trim() ? safeUrl(evtPhotoUrl.trim()) || '' : '';
                  await saveClubEvent(
                    {
                      id: evtTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60),
                      title: evtTitle,
                      category: evtCat,
                      year: Number(evtYear),
                      dateLabel: evtDate,
                      venue: evtVenue,
                      shortSummary: evtSummary,
                      description: evtSummary,
                      coverImage: cleanCover,
                      registrationOpen: false,
                      published: true,
                      featured: false,
                    },
                    true,
                  );
                  setEvtTitle('');
                  setEvtDate('');
                  setEvtVenue('');
                  setEvtSummary('');
                  setEvtPhotoUrl('');
                  await loadAll();
                  flash('Event published to archive.');
                }}
                className="bg-ivory-surface border border-hairline rounded-lg p-7 space-y-4"
              >
                <h2 className="font-serif text-2xl text-violet">Add New Club Event</h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input required value={evtTitle} onChange={(e) => setEvtTitle(e.target.value)} placeholder="Event title" className="sm:col-span-2 px-3 py-2 bg-ivory border border-hairline rounded text-sm" />
                  <select value={evtCat} onChange={(e) => setEvtCat(e.target.value as EventCategory)} className="px-3 py-2 bg-ivory border border-hairline rounded text-sm">
                    <option value="competition">Competition</option>
                    <option value="audition">Audition</option>
                    <option value="workshop">Workshop</option>
                    <option value="farewell">Farewell</option>
                    <option value="collaboration">Collaboration</option>
                    <option value="other">Other</option>
                  </select>
                  <input type="number" value={evtYear} onChange={(e) => setEvtYear(Number(e.target.value))} className="px-3 py-2 bg-ivory border border-hairline rounded text-sm tabular-nums" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input value={evtDate} onChange={(e) => setEvtDate(e.target.value)} placeholder="Date label (e.g., 14 Nov 2026)" className="px-3 py-2 bg-ivory border border-hairline rounded text-sm" />
                  <input value={evtVenue} onChange={(e) => setEvtVenue(e.target.value)} placeholder="Venue" className="px-3 py-2 bg-ivory border border-hairline rounded text-sm" />
                  <input value={evtPhotoUrl} onChange={(e) => setEvtPhotoUrl(e.target.value)} placeholder="Optional real event photo/poster URL" className="px-3 py-2 bg-ivory border border-hairline rounded text-sm" />
                </div>
                <textarea rows={2} required value={evtSummary} onChange={(e) => setEvtSummary(e.target.value)} placeholder="Short event summary" className="w-full px-3 py-2 bg-ivory border border-hairline rounded text-sm" />
                <button type="submit" className="px-5 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep cursor-pointer">
                  Publish Event
                </button>
              </form>

              <div className="bg-ivory-surface border border-hairline rounded-lg divide-y divide-hairline">
                {events.map((evt) => (
                  <div key={evt.id} className="p-4 flex items-center justify-between gap-4 text-sm">
                    <div>
                      <p className="font-serif text-lg text-violet">{evt.title}</p>
                      <p className="text-xs text-ink-subtle capitalize">{evt.category} · {evt.year} · {evt.venue || 'SCC'}</p>
                    </div>
                    {isSuperAdmin && (
                      <button
                        onClick={async () => {
                          await deleteClubEvent(evt.id);
                          await loadAll();
                          flash('Event removed.');
                        }}
                        className="p-2 text-ink-subtle hover:text-plum cursor-pointer"
                        aria-label={`Delete ${evt.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. CERTIFICATES */}
          {tab === 'certificates' && (
            <div className="space-y-8">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const created = await issueCertificate({
                    recipientName: certRecipient,
                    eventTitle: certEvent,
                    recognitionType: certType,
                    issuedDate: new Date().toISOString().slice(0, 10),
                    linkedUserId: certUid.trim() || undefined,
                    citation: certCitation,
                  });
                  setCertRecipient('');
                  setCertUid('');
                  setCertCitation('');
                  await loadAll();
                  flash(`Issued certificate ${created.certificateId}`);
                }}
                className="bg-ivory-surface border border-hairline rounded-lg p-7 space-y-4"
              >
                <h2 className="font-serif text-2xl text-violet">Issue Approved Certificate</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input required value={certRecipient} onChange={(e) => setCertRecipient(e.target.value)} placeholder="Recipient full name" className="px-3 py-2 bg-ivory border border-hairline rounded text-sm" />
                  <input required value={certEvent} onChange={(e) => setCertEvent(e.target.value)} placeholder="Event title" className="px-3 py-2 bg-ivory border border-hairline rounded text-sm" />
                  <select value={certType} onChange={(e) => setCertType(e.target.value as RecognitionType)} className="px-3 py-2 bg-ivory border border-hairline rounded text-sm">
                    <option value="participation">Participation</option>
                    <option value="winner">Winner</option>
                    <option value="runner_up">Runner-Up</option>
                    <option value="volunteer">Volunteer</option>
                    <option value="organising_committee">Organising Committee</option>
                    <option value="special_contribution">Special Contribution</option>
                    <option value="membership">Membership</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={certUid} onChange={(e) => setCertUid(e.target.value)} placeholder="Member UID (optional, links to My Profile)" className="px-3 py-2 bg-ivory border border-hairline rounded text-xs font-mono" />
                  <input value={certCitation} onChange={(e) => setCertCitation(e.target.value)} placeholder="Optional citation note" className="px-3 py-2 bg-ivory border border-hairline rounded text-sm" />
                </div>
                <button type="submit" className="px-5 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep cursor-pointer">
                  Issue Certificate
                </button>
              </form>

              <div className="bg-ivory-surface border border-hairline rounded-lg overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-hairline text-ink-subtle bg-ivory-warm/50">
                    <tr>
                      <th className="p-3 font-medium">Certificate ID</th>
                      <th className="p-3 font-medium">Recipient</th>
                      <th className="p-3 font-medium">Event</th>
                      <th className="p-3 font-medium">Type</th>
                      <th className="p-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {certificates.length === 0 ? (
                      <tr><td colSpan={5} className="p-8 text-center text-ink-muted">No certificates issued yet.</td></tr>
                    ) : (
                      certificates.map((c) => (
                        <tr key={c.certificateId}>
                          <td className="p-3 font-mono text-violet">{c.certificateId}</td>
                          <td className="p-3 font-medium">{c.recipientName}</td>
                          <td className="p-3">{c.eventTitle}</td>
                          <td className="p-3 capitalize">{c.recognitionType.replace('_', ' ')}</td>
                          <td className="p-3">
                            <button
                              onClick={async () => {
                                await updateCertificateStatus(c.certificateId, c.status === 'issued' ? 'revoked' : 'issued');
                                await loadAll();
                              }}
                              className="text-plum underline underline-offset-4 cursor-pointer capitalize"
                            >
                              {c.status} (toggle)
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 9. DONATIONS */}
          {tab === 'donations' && (
            <div className="bg-ivory-surface border border-hairline rounded-lg overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-hairline text-ink-subtle bg-ivory-warm/50">
                  <tr>
                    <th className="p-3 font-medium">Receipt</th>
                    <th className="p-3 font-medium">Donor</th>
                    <th className="p-3 font-medium">Amount</th>
                    <th className="p-3 font-medium">UTR / Ref</th>
                    <th className="p-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {donations.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-ink-muted">No donations logged yet.</td></tr>
                  ) : (
                    donations.map((d) => (
                      <tr key={d.id}>
                        <td className="p-3 font-mono text-violet">{d.receiptNumber}</td>
                        <td className="p-3">
                          <p className="font-medium">{d.donorName}</p>
                          <p className="text-[11px] text-ink-subtle">{d.purpose}</p>
                        </td>
                        <td className="p-3 tabular-nums font-medium">₹{d.amountInr}</td>
                        <td className="p-3 font-mono">{d.transactionRef || '—'}</td>
                        <td className="p-3">
                          {isSuperAdmin ? (
                            <select
                              value={d.status}
                              onChange={async (e) => {
                                if (!d.id) return;
                                await updateDonationStatus(d.id, e.target.value as DonationRecord['status'], d.adminNotes || '');
                                await loadAll();
                                flash('Updated donation status.');
                              }}
                              className="px-2 py-1 bg-ivory border border-hairline rounded text-xs"
                            >
                              <option value="pending_verification">Pending</option>
                              <option value="verified">Verified</option>
                              <option value="rejected">Rejected</option>
                              <option value="failed">Failed</option>
                            </select>
                          ) : (
                            <span className="capitalize">{d.status.replace('_', ' ')}</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 10. DATABASE MANAGEMENT */}
          {tab === 'database' && (
            <LegacyImporterPanel importBatches={importBatches} onImportComplete={loadAll} />
          )}

          {/* 11. SETTINGS */}
          {tab === 'settings' && (
            <div className="space-y-8">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveSiteContent(siteContent);
                  flash('Saved website settings.');
                }}
                className="bg-ivory-surface border border-hairline rounded-lg p-7 space-y-4"
              >
                <h2 className="font-serif text-2xl text-violet">Global Site Settings</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Homepage Announcement</label>
                    <input
                      value={siteContent.heroAnnouncement || ''}
                      onChange={(e) => setSiteContent({ ...siteContent, heroAnnouncement: e.target.value })}
                      className="w-full px-3 py-2 bg-ivory border border-hairline rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Donation UPI ID (VPA)</label>
                    <input
                      value={siteContent.upiVpa || ''}
                      onChange={(e) => setSiteContent({ ...siteContent, upiVpa: e.target.value })}
                      className="w-full px-3 py-2 bg-ivory border border-hairline rounded text-sm font-mono"
                    />
                  </div>
                </div>
                <button type="submit" className="px-5 py-2 bg-violet text-ivory text-xs font-medium rounded-md cursor-pointer">
                  Save Settings
                </button>
              </form>

              {isSuperAdmin && (
                <div className="bg-ivory-surface border border-hairline rounded-lg p-7 space-y-4">
                  <h2 className="font-serif text-2xl text-violet">Admin Access Roles</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await assignAdminRole(newAdminUid, newAdminEmail, newAdminName, newAdminRole);
                      setNewAdminUid('');
                      setNewAdminEmail('');
                      setNewAdminName('');
                      await loadAll();
                      flash('Assigned administrator role.');
                    }}
                    className="grid grid-cols-1 sm:grid-cols-5 gap-2"
                  >
                    <input required value={newAdminUid} onChange={(e) => setNewAdminUid(e.target.value)} placeholder="Firebase UID" className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs font-mono" />
                    <input value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)} placeholder="Email" className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs" />
                    <input value={newAdminName} onChange={(e) => setNewAdminName(e.target.value)} placeholder="Name" className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs" />
                    <select value={newAdminRole} onChange={(e) => setNewAdminRole(e.target.value as AdminRole)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
                      <option value="event_admin">Event Admin</option>
                      <option value="content_editor">Content Editor</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                    <button type="submit" className="px-3 py-2 bg-plum text-ivory text-xs font-medium rounded cursor-pointer">Assign</button>
                  </form>
                  <div className="divide-y divide-hairline text-xs">
                    {admins.map((a) => (
                      <div key={a.uid} className="py-2.5 flex items-center justify-between">
                        <span>{a.name || a.email || a.uid} · <strong className="text-plum">{a.role}</strong></span>
                        <button onClick={async () => { await removeAdminRole(a.uid); await loadAll(); }} className="text-ink-subtle hover:text-plum cursor-pointer">Remove</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Contact Inquiries */}
              <div className="bg-ivory-surface border border-hairline rounded-lg p-7">
                <h2 className="font-serif text-2xl text-violet mb-4">Contact Messages</h2>
                {messages.length === 0 ? (
                  <p className="text-sm text-ink-muted">No contact inquiries yet.</p>
                ) : (
                  <div className="divide-y divide-hairline text-xs">
                    {messages.map((m) => (
                      <div key={m.id} className="py-3 flex justify-between gap-4">
                        <div>
                          <p className="font-medium text-violet">{m.subject} — {m.name} ({m.email})</p>
                          <p className="text-ink-muted mt-1">{m.message}</p>
                        </div>
                        <button
                          onClick={async () => {
                            if (!m.id) return;
                            await updateContactMessageStatus(m.id, m.status === 'open' ? 'resolved' : 'open');
                            await loadAll();
                          }}
                          className="text-plum underline shrink-0 cursor-pointer self-start"
                        >
                          {m.status}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Immutable Audit Log */}
              <div className="bg-ivory-surface border border-hairline rounded-lg p-7">
                <h2 className="font-serif text-2xl text-violet mb-4">Immutable Audit Log</h2>
                {auditLogs.length === 0 ? (
                  <p className="text-sm text-ink-muted">No administrative actions recorded yet.</p>
                ) : (
                  <div className="divide-y divide-hairline text-xs">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="py-2.5 flex justify-between gap-4">
                        <div>
                          <span className="font-mono text-plum mr-2">{log.action}</span>
                          <span className="text-ink">{log.summary}</span>
                        </div>
                        <span className="text-ink-subtle tabular-nums shrink-0">{formatTimestamp(log.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
