import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import {
  mergeDuplicateParticipants,
  seedSuppliedDatabases,
  updateParticipantProfile,
} from '../../lib/firestoreService';
import { buildPrepopulatedBundle } from '../../lib/suppliedDatasets';
import type {
  AuditionSubmission,
  FarewellContribution,
  ParticipantRecord,
} from '../../lib/types';
import {
  downloadJsonBackup,
  exportRowsToCsv,
  exportRowsToExcel,
  safeUrl,
} from '../../lib/utils';

interface ParticipantDirectoryPanelProps {
  participants: ParticipantRecord[];
  auditions: AuditionSubmission[];
  farewell: FarewellContribution[];
  isSuperAdmin: boolean;
  onRefresh: () => Promise<void>;
  onFlash: (msg: string) => void;
}

const SOURCE_LABELS: Record<string, string> = {
  vocal_auditions_2026: 'Vocal Auditions',
  band_auditions_2026: 'Band Auditions',
  farewell_final_encore_2026: 'Farewell (The Final Encore)',
  live_portal: 'Live Portal',
};

export const ParticipantDirectoryPanel: React.FC<ParticipantDirectoryPanelProps> = ({
  participants,
  auditions,
  farewell,
  isSuperAdmin,
  onRefresh,
  onFlash,
}) => {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [semFilter, setSemFilter] = useState('');
  const [vocalFilter, setVocalFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [bandFilter, setBandFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [farewellFilter, setFarewellFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [statusFilter, setStatusFilter] = useState('');
  const [multiOnly, setMultiOnly] = useState(false);

  const [mergePrimary, setMergePrimary] = useState('');
  const [mergeDuplicate, setMergeDuplicate] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Selected Profile Drawer
  const [activeProfile, setActiveProfile] = useState<ParticipantRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editSem, setEditSem] = useState('');
  const [editStatus, setEditStatus] = useState<ParticipantRecord['matchStatus']>('auto_matched');
  const [editFlagReason, setEditFlagReason] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const bundleReport = useMemo(() => buildPrepopulatedBundle().report, []);

  const activeParticipants = useMemo(
    () => participants.filter((p) => p.matchStatus !== 'merged'),
    [participants],
  );

  // Link records to each participant by participantId OR normalizedPhone
  const getLinkedRecords = (p: ParticipantRecord) => {
    const match = (pid?: string, np?: string) =>
      Boolean((p.id && pid && pid === p.id) || (p.normalizedPhone && np && np === p.normalizedPhone));

    const vocal = auditions.filter(
      (a) => (a.sourceDatabase === 'vocal_auditions_2026' || a.track === 'vocal') && match(a.participantId, a.normalizedPhone),
    );
    const band = auditions.filter(
      (a) => (a.sourceDatabase === 'band_auditions_2026' || a.track === 'band') && match(a.participantId, a.normalizedPhone),
    );
    const far = farewell.filter((f) => match(f.participantId, f.normalizedPhone));
    return { vocal, band, far };
  };

  const facets = useMemo(() => {
    const uniq = (vals: (string | undefined)[]) =>
      Array.from(new Set(vals.map((v) => (v ?? '').trim()).filter(Boolean))).sort();
    return {
      depts: uniq(activeParticipants.map((p) => p.normalizedDepartment || p.department)),
      sems: uniq(activeParticipants.map((p) => p.normalizedSemester || p.yearSemester)),
    };
  }, [activeParticipants]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeParticipants.filter((p) => {
      const hasVocal = (p.sourceDatabases || []).includes('vocal_auditions_2026');
      const hasBand = (p.sourceDatabases || []).includes('band_auditions_2026');
      const hasFar = (p.sourceDatabases || []).includes('farewell_final_encore_2026');

      if (vocalFilter === 'yes' && !hasVocal) return false;
      if (vocalFilter === 'no' && hasVocal) return false;
      if (bandFilter === 'yes' && !hasBand) return false;
      if (bandFilter === 'no' && hasBand) return false;
      if (farewellFilter === 'yes' && !hasFar) return false;
      if (farewellFilter === 'no' && hasFar) return false;
      if (multiOnly && (p.sourceDatabases || []).length < 2) return false;

      if (deptFilter && (p.normalizedDepartment || p.department || '').trim() !== deptFilter)
        return false;
      if (semFilter && (p.normalizedSemester || p.yearSemester || '').trim() !== semFilter)
        return false;
      if (statusFilter && p.matchStatus !== statusFilter) return false;
      if (!q) return true;
      return [p.fullName, p.phone, p.normalizedPhone, p.email, p.department, p.normalizedDepartment]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [
    activeParticipants,
    search,
    deptFilter,
    semFilter,
    vocalFilter,
    bandFilter,
    farewellFilter,
    statusFilter,
    multiOnly,
  ]);

  const liveStats = useMemo(() => {
    const multiCount = activeParticipants.filter((p) => (p.sourceDatabases || []).length > 1).length;
    const flaggedCount = activeParticipants.filter((p) => p.matchStatus === 'needs_review').length;
    const duplicateSubs =
      auditions.filter((a) => a.isDuplicate).length +
      farewell.filter((f) => f.isDuplicate).length;
    return { multiCount, flaggedCount, duplicateSubs };
  }, [activeParticipants, auditions, farewell]);

  const openProfile = (p: ParticipantRecord) => {
    setActiveProfile(p);
    setEditName(p.fullName);
    setEditPhone(p.phone || p.normalizedPhone || '');
    setEditEmail(p.email || '');
    setEditDept(p.department || '');
    setEditSem(p.yearSemester || '');
    setEditStatus(p.matchStatus);
    setEditFlagReason(p.duplicateFlagReason || '');
  };

  const handleSaveProfile = async () => {
    if (!activeProfile?.id) return;
    setSavingProfile(true);
    try {
      await updateParticipantProfile(activeProfile.id, {
        fullName: editName,
        phone: editPhone,
        email: editEmail,
        department: editDept,
        yearSemester: editSem,
        matchStatus: editStatus,
        duplicateFlagReason: editFlagReason,
      });
      await onRefresh();
      setActiveProfile(null);
      onFlash(`Saved corrections for ${editName}.`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSeedAll = async () => {
    setSeeding(true);
    try {
      const res = await seedSuppliedDatabases();
      await onRefresh();
      onFlash(
        `Synced supplied databases: ${res.writtenParticipants} new profiles, ${res.writtenAuditions} auditions, ${res.writtenFarewell} Farewell records added (existing records preserved).`,
      );
    } catch {
      onFlash('Could not sync supplied databases. Confirm administrator access and try again.');
    } finally {
      setSeeding(false);
    }
  };

  const exportDirectoryRows = (list: ParticipantRecord[]) =>
    list.map((p) => {
      const linked = getLinkedRecords(p);
      return {
        'Full Name': p.fullName,
        'Phone Number': p.phone || p.normalizedPhone || '',
        'Normalized Phone': p.normalizedPhone || '',
        Email: p.email || '',
        'Department (raw)': p.department || '',
        'Department (normalized)': p.normalizedDepartment || '',
        'Year/Semester (raw)': p.yearSemester || '',
        'Semester (normalized)': p.normalizedSemester || '',
        'Source Databases': (p.sourceDatabases || []).map((s) => SOURCE_LABELS[s] || s).join(', '),
        'Vocal Submissions': linked.vocal.length,
        'Band Submissions': linked.band.length,
        'Farewell Contributions': linked.far.length,
        'Match Status': p.matchStatus,
        'Conflict / Review Flag': p.duplicateFlagReason || '',
      };
    });

  const handleExportSingleProfile = (p: ParticipantRecord) => {
    const linked = getLinkedRecords(p);
    downloadJsonBackup(
      {
        exportedAt: new Date().toISOString(),
        profile: p,
        vocalAuditions: linked.vocal,
        bandAuditions: linked.band,
        farewellContributions: linked.far,
      },
      `wmc_profile_${p.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    );
  };

  const activeLinked = activeProfile ? getLinkedRecords(activeProfile) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-plum mb-1">
            Central Unified Directory
          </p>
          <h2 className="font-serif text-3xl text-violet">Participant Directory</h2>
          <p className="text-xs text-ink-muted mt-1 max-w-2xl">
            One unified profile per unique phone number connecting Vocal Auditions, Band Auditions, and Farewell Contributions while preserving every repeated submission and conflicting detail verbatim.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => void handleSeedAll()}
              disabled={seeding}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep disabled:opacity-60 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding ? 'Syncing Datasets...' : 'Sync 3 Supplied Datasets'}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              exportRowsToExcel(exportDirectoryRows(filtered), 'wmc_participant_directory', 'Participants')
            }
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => exportRowsToCsv(exportDirectoryRows(filtered), 'wmc_participant_directory')}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* Validation & Import Summary Report */}
      <div className="bg-ivory-surface border border-hairline rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-plum font-medium">
              Pre-Population & Validation Report
            </p>
            <h3 className="font-serif text-xl text-violet">
              Supplied Datasets Reconciliation
            </h3>
          </div>
          <span className="text-xs text-ink-subtle tabular-nums">
            Live Firestore profiles: <strong className="text-violet">{activeParticipants.length}</strong> / {bundleReport.uniqueProfilesCreated} expected
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
          {[
            ['Vocal Records', bundleReport.vocalRows, 'supplied'],
            ['Band Records', bundleReport.bandRows, 'supplied'],
            ['Farewell Retained', bundleReport.farewellRows, 'of 15 orig.'],
            ['Unique Profiles', activeParticipants.length || bundleReport.uniqueProfilesCreated, 'by phone'],
            ['Multi-Database', activeParticipants.length ? liveStats.multiCount : bundleReport.multiDatabaseParticipants, 'cross-matched'],
            ['Duplicates Kept', activeParticipants.length ? liveStats.duplicateSubs : bundleReport.duplicateSubmissionsRetained, 'preserved'],
            ['Flagged Review', activeParticipants.length ? liveStats.flaggedCount : bundleReport.flaggedForManualReview, 'conflicts/data'],
          ].map(([label, val, sub]) => (
            <div key={String(label)} className="bg-ivory border border-hairline rounded p-3">
              <p className="text-[10px] text-ink-subtle uppercase tracking-wider">{label}</p>
              <p className="font-serif text-2xl text-violet tabular-nums mt-0.5">{val}</p>
              <p className="text-[10px] text-ink-subtle">{sub}</p>
            </div>
          ))}
        </div>

        <div className="text-xs text-ink-muted flex flex-wrap gap-x-6 gap-y-1.5 pt-2 border-t border-hairline">
          <span>
            <strong className="text-violet">Excluded (Farewell):</strong> 3 entries (Ady, Rishav, Supriyo Chakraborty) — zero profiles created.
          </span>
          <span>
            <strong className="text-violet">Incomplete source rows:</strong> 2 blank/incomplete Farewell rows omitted prior to import.
          </span>
          <span>
            <strong className="text-violet">Linked to existing profiles:</strong> {bundleReport.linkedToExistingProfiles} cross-record associations.
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-ivory-surface border border-hairline rounded-lg p-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone number, email, department..."
              className="w-full pl-9 pr-3 py-2 bg-ivory border border-hairline rounded-md text-xs"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-ink-muted cursor-pointer">
            <input
              type="checkbox"
              checked={multiOnly}
              onChange={(e) => setMultiOnly(e.target.checked)}
              className="accent-violet"
            />
            Multi-database participants only
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All departments</option>
            {facets.depts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={semFilter} onChange={(e) => setSemFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All semesters</option>
            {facets.sems.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={vocalFilter} onChange={(e) => setVocalFilter(e.target.value as 'all' | 'yes' | 'no')} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="all">Vocal Audition: All</option>
            <option value="yes">Vocal Audition: Yes</option>
            <option value="no">Vocal Audition: No</option>
          </select>
          <select value={bandFilter} onChange={(e) => setBandFilter(e.target.value as 'all' | 'yes' | 'no')} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="all">Band Audition: All</option>
            <option value="yes">Band Audition: Yes</option>
            <option value="no">Band Audition: No</option>
          </select>
          <select value={farewellFilter} onChange={(e) => setFarewellFilter(e.target.value as 'all' | 'yes' | 'no')} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="all">Farewell: All</option>
            <option value="yes">Farewell: Yes</option>
            <option value="no">Farewell: No</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All match statuses</option>
            <option value="needs_review">Needs Review</option>
            <option value="auto_matched">Auto Matched</option>
            <option value="verified">Admin Verified</option>
          </select>
        </div>
      </div>

      {/* Safe Manual Merge */}
      <div className="bg-ivory-surface border border-hairline rounded-lg p-5">
        <p className="font-serif text-lg text-violet mb-3">Merge Verified Duplicate Profiles</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <select
            value={mergePrimary}
            onChange={(e) => setMergePrimary(e.target.value)}
            className="px-3 py-2 bg-ivory border border-hairline rounded text-xs"
          >
            <option value="">Select primary profile</option>
            {activeParticipants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} ({p.phone || 'no phone'})
              </option>
            ))}
          </select>
          <select
            value={mergeDuplicate}
            onChange={(e) => setMergeDuplicate(e.target.value)}
            className="px-3 py-2 bg-ivory border border-hairline rounded text-xs"
          >
            <option value="">Select duplicate to merge into primary</option>
            {activeParticipants
              .filter((p) => p.id !== mergePrimary)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.phone || 'no phone'})
                </option>
              ))}
          </select>
          <button
            type="button"
            onClick={async () => {
              if (!mergePrimary || !mergeDuplicate) return;
              await mergeDuplicateParticipants(mergePrimary, mergeDuplicate);
              setMergePrimary('');
              setMergeDuplicate('');
              await onRefresh();
              onFlash('Merged verified duplicate records.');
            }}
            className="px-4 py-2 bg-plum text-ivory text-xs font-medium rounded-md hover:bg-violet cursor-pointer"
          >
            Merge Profiles
          </button>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-ivory-surface border border-hairline rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="border-b border-hairline text-ink-subtle bg-ivory-warm/50">
            <tr>
              <th className="p-3 font-medium">Participant</th>
              <th className="p-3 font-medium">Phone & Email</th>
              <th className="p-3 font-medium">Participation & Sources</th>
              <th className="p-3 font-medium">Review Status</th>
              <th className="p-3 font-medium text-right">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {activeParticipants.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-10 text-center text-ink-muted">
                  No profiles stored in Firestore yet. Click <strong>Sync 3 Supplied Datasets</strong> above to create all {bundleReport.uniqueProfilesCreated} unified profiles and preserve all {bundleReport.totalSourceRows} original records.
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-10 text-center text-ink-muted">
                  No participant profiles match the active filters.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const linked = getLinkedRecords(p);
                return (
                  <tr key={p.id} className="align-top hover:bg-ivory-warm/30">
                    <td className="p-3">
                      <p className="font-medium text-violet flex items-center gap-1.5">
                        {p.fullName}
                        {p.matchStatus === 'needs_review' && (
                          <AlertTriangle className="w-3.5 h-3.5 text-plum shrink-0" />
                        )}
                      </p>
                      <p className="text-[11px] text-ink-subtle">
                        {p.department || '—'}{p.yearSemester ? ` · ${p.yearSemester}` : ''}
                      </p>
                    </td>
                    <td className="p-3">
                      <p className="font-mono text-[11px] text-ink tabular-nums">
                        {p.phone || p.normalizedPhone || '—'}
                      </p>
                      {p.email && <p className="text-[11px] text-ink-subtle">{p.email}</p>}
                    </td>
                    <td className="p-3 space-y-0.5 text-[11px]">
                      {linked.vocal.length > 0 && (
                        <p className="text-violet">
                          Vocal Audition ×{linked.vocal.length}
                        </p>
                      )}
                      {linked.band.length > 0 && (
                        <p className="text-plum">
                          Band Audition ×{linked.band.length}
                        </p>
                      )}
                      {linked.far.length > 0 && (
                        <p className="text-ink-muted">
                          Farewell Contribution ×{linked.far.length}
                        </p>
                      )}
                    </td>
                    <td className="p-3 max-w-[260px]">
                      <p
                        className={`text-[11px] font-medium capitalize ${
                          p.matchStatus === 'needs_review'
                            ? 'text-plum'
                            : p.matchStatus === 'verified'
                              ? 'text-violet'
                              : 'text-ink-muted'
                        }`}
                      >
                        {p.matchStatus.replace('_', ' ')}
                      </p>
                      {p.duplicateFlagReason && (
                        <p className="text-[10px] text-ink-subtle mt-0.5 line-clamp-2">
                          {p.duplicateFlagReason}
                        </p>
                      )}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openProfile(p)}
                        className="text-xs font-medium text-plum underline underline-offset-4 hover:text-violet cursor-pointer"
                      >
                        View Full Profile
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Unified Participant Profile Drawer (Shows ONLY applicable sections!) */}
      {activeProfile && activeLinked && (
        <div
          className="fixed inset-0 z-50 bg-violet-deep/55 flex items-center justify-end"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-ivory w-full max-w-2xl h-full overflow-y-auto p-7 border-l border-hairline shadow-xl space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <p className="text-[11px] font-mono text-plum uppercase tracking-wider">
                  Unified Profile · {(activeProfile.sourceDatabases || []).map((s) => SOURCE_LABELS[s] || s).join(' + ')}
                </p>
                <h3 className="font-serif text-3xl text-violet">{activeProfile.fullName}</h3>
                <p className="text-xs font-mono text-ink-subtle tabular-nums mt-0.5">
                  {activeProfile.normalizedPhone || activeProfile.phone || 'No valid phone'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleExportSingleProfile(activeProfile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-ivory-surface border border-hairline text-[11px] font-medium text-violet rounded cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => setActiveProfile(null)}
                  className="p-1.5 text-ink-subtle hover:text-violet cursor-pointer"
                  aria-label="Close profile drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {activeProfile.duplicateFlagReason && (
              <div className="p-3.5 rounded-md bg-champagne/35 border border-champagne-muted text-xs text-violet flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-plum" />
                <div>
                  <p className="font-semibold mb-0.5">Manual Review / Conflict Notice</p>
                  <p>{activeProfile.duplicateFlagReason}</p>
                </div>
              </div>
            )}

            {/* Personal Information Editor */}
            <section className="bg-ivory-surface border border-hairline rounded-lg p-5 space-y-3">
              <h4 className="font-serif text-xl text-violet">Personal Information</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] text-ink-subtle mb-1">Full Name</label>
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full px-3 py-2 bg-ivory border border-hairline rounded" />
                </div>
                <div>
                  <label className="block text-[11px] text-ink-subtle mb-1">Phone Number</label>
                  <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="w-full px-3 py-2 bg-ivory border border-hairline rounded font-mono tabular-nums" />
                </div>
                <div>
                  <label className="block text-[11px] text-ink-subtle mb-1">Email</label>
                  <input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} className="w-full px-3 py-2 bg-ivory border border-hairline rounded" />
                </div>
                <div>
                  <label className="block text-[11px] text-ink-subtle mb-1">Match / Review Status</label>
                  <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as ParticipantRecord['matchStatus'])} className="w-full px-3 py-2 bg-ivory border border-hairline rounded">
                    <option value="auto_matched">Auto Matched</option>
                    <option value="verified">Admin Verified</option>
                    <option value="needs_review">Needs Review</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-ink-subtle mb-1">Department</label>
                  <input value={editDept} onChange={(e) => setEditDept(e.target.value)} className="w-full px-3 py-2 bg-ivory border border-hairline rounded" />
                </div>
                <div>
                  <label className="block text-[11px] text-ink-subtle mb-1">Year / Semester</label>
                  <input value={editSem} onChange={(e) => setEditSem(e.target.value)} className="w-full px-3 py-2 bg-ivory border border-hairline rounded" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-ink-subtle mb-1">Conflict / Admin Note</label>
                  <input value={editFlagReason} onChange={(e) => setEditFlagReason(e.target.value)} className="w-full px-3 py-2 bg-ivory border border-hairline rounded" />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => void handleSaveProfile()}
                  disabled={savingProfile}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {savingProfile ? 'Saving...' : 'Save Personal Details'}
                </button>
              </div>
            </section>

            {/* Vocal Audition History — ONLY rendered if applicable */}
            {activeLinked.vocal.length > 0 && (
              <section className="space-y-3">
                <h4 className="font-serif text-xl text-violet border-b border-hairline pb-2">
                  Vocal Audition History ({activeLinked.vocal.length})
                </h4>
                {activeLinked.vocal.map((v) => (
                  <div key={v.id} className="bg-ivory-surface border border-hairline rounded-lg p-4 text-xs space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10px] text-plum">
                          Source: Vocal Auditions · {v.sourceRecordId}
                          {v.isDuplicate && ' · Preserved Duplicate'}
                        </p>
                        <p className="font-serif text-lg text-violet">{v.song || 'Song not specified'}</p>
                      </div>
                      <span className="capitalize font-medium text-plum">{v.status.replace('_', ' ')}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <p><span className="text-ink-subtle">Timestamp:</span> {v.originalTimestamp || '—'}</p>
                      <p><span className="text-ink-subtle">Mode:</span> {v.auditionMode || '—'}</p>
                      <p><span className="text-ink-subtle">Slot:</span> {v.preferredDate || '—'} · {v.preferredTimeReadable || v.preferredTime || '—'}</p>
                      <p><span className="text-ink-subtle">Genre:</span> {v.preferredGenre || '—'}</p>
                      <p><span className="text-ink-subtle">Vocal Range:</span> {v.vocalRange || '—'}</p>
                      <p><span className="text-ink-subtle">Semester (raw):</span> {v.yearSemester || '—'}</p>
                    </div>
                    {v.previousExperience && (
                      <p className="text-[11px] text-ink-muted"><span className="text-ink-subtle">Experience:</span> {v.previousExperience}</p>
                    )}
                    {v.anythingElse && (
                      <p className="text-[11px] text-ink-muted"><span className="text-ink-subtle">Notes:</span> {v.anythingElse}</p>
                    )}
                    {(v.statusNote || v.reviews || v.reviewerNotes) && (
                      <div className="p-2.5 bg-ivory rounded border border-hairline text-[11px] space-y-0.5">
                        <p className="uppercase tracking-wider text-[10px] text-plum font-medium">Admin-Only Notes</p>
                        {v.statusNote && <p>Status Note: {v.statusNote}</p>}
                        {v.reviews && <p>Reviews: {v.reviews}</p>}
                        {v.reviewerNotes && <p>Reviewer Notes: {v.reviewerNotes}</p>}
                      </div>
                    )}
                  </div>
                ))}
              </section>
            )}

            {/* Band Audition History — ONLY rendered if applicable */}
            {activeLinked.band.length > 0 && (
              <section className="space-y-3">
                <h4 className="font-serif text-xl text-violet border-b border-hairline pb-2">
                  Band Audition History ({activeLinked.band.length})
                </h4>
                {activeLinked.band.map((b) => {
                  const vHref = safeUrl(b.videoLink);
                  return (
                    <div key={b.id} className="bg-ivory-surface border border-hairline rounded-lg p-4 text-xs space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-[10px] text-plum">
                            Source: Band Auditions · {b.sourceRecordId}
                            {b.isDuplicate && ' · Preserved Duplicate'}
                          </p>
                          <p className="font-serif text-lg text-violet">{b.instrument || 'Instrument unspecified'}</p>
                        </div>
                        <span className="capitalize font-medium text-plum">
                          {b.finalSelection || b.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <p><span className="text-ink-subtle">Timestamp:</span> {b.originalTimestamp || '—'}</p>
                        <p><span className="text-ink-subtle">Experience:</span> {b.yearsOfExperience || '—'} yrs</p>
                        <p><span className="text-ink-subtle">Genre:</span> {b.preferredGenre || '—'}</p>
                        <p><span className="text-ink-subtle">Other Instruments:</span> {b.otherInstruments || '—'}</p>
                        <p><span className="text-ink-subtle">Band Before:</span> {b.performedBefore || '—'}</p>
                        <p><span className="text-ink-subtle">Email (raw):</span> {b.email || '—'}</p>
                      </div>
                      {b.previousExperience && (
                        <p className="text-[11px] text-ink-muted"><span className="text-ink-subtle">Previous Band Experience:</span> {b.previousExperience}</p>
                      )}
                      {b.anythingElse && (
                        <p className="text-[11px] text-ink-muted"><span className="text-ink-subtle">Anything Else:</span> {b.anythingElse}</p>
                      )}
                      {vHref && (
                        <a
                          href={vHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-plum underline underline-offset-4"
                        >
                          Open Performance Video <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {b.reviewerNotes && (
                        <p className="text-[11px] text-ink-subtle italic">Admin note: {b.reviewerNotes}</p>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {/* Farewell Contribution History — ONLY rendered if applicable */}
            {activeLinked.far.length > 0 && (
              <section className="space-y-3">
                <h4 className="font-serif text-xl text-violet border-b border-hairline pb-2">
                  Farewell Contribution History ({activeLinked.far.length})
                </h4>
                {activeLinked.far.map((f) => {
                  const sHref = safeUrl(f.screenshotUrl);
                  return (
                    <div key={f.id} className="bg-ivory-surface border border-hairline rounded-lg p-4 text-xs space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-[10px] text-plum">
                            Source: The Final Encore · {f.sourceRecordId}
                          </p>
                          <p className="font-mono text-sm font-semibold text-violet">
                            {f.receiptId || 'No Receipt ID'}
                          </p>
                        </div>
                        <span className="capitalize font-medium text-plum">
                          {f.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <p><span className="text-ink-subtle">Timestamp:</span> {f.originalTimestamp || '—'}</p>
                        <p><span className="text-ink-subtle">Amount:</span> ₹{f.amountInr}</p>
                        <p><span className="text-ink-subtle">UPI ID:</span> <span className="font-mono">{f.upiId || f.paidToUpi || '—'}</span></p>
                        <p><span className="text-ink-subtle">Checked:</span> {f.checked ? 'Yes' : 'No'}</p>
                      </div>
                      {sHref ? (
                        <a
                          href={sHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-plum underline underline-offset-4"
                        >
                          Open Payment Screenshot <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <p className="text-[11px] text-plum">
                          Payment proof: &ldquo;{f.screenshotUrl || 'blank'}&rdquo; (needs manual verification)
                        </p>
                      )}
                      {f.adminNotes && (
                        <p className="text-[11px] text-ink-subtle italic">Admin note: {f.adminNotes}</p>
                      )}
                    </div>
                  );
                })}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
