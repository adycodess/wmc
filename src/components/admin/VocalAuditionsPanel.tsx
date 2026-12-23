import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import { updateAuditionStatus } from '../../lib/firestoreService';
import type { AuditionStatus, AuditionSubmission } from '../../lib/types';
import { exportRowsToCsv, exportRowsToExcel, safeUrl } from '../../lib/utils';

interface VocalAuditionsPanelProps {
  records: AuditionSubmission[];
  onRefresh: () => Promise<void>;
  onFlash: (msg: string) => void;
}

export const VocalAuditionsPanel: React.FC<VocalAuditionsPanelProps> = ({
  records,
  onRefresh,
  onFlash,
}) => {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [timeFilter, setTimeFilter] = useState('');
  const [genreFilter, setGenreFilter] = useState('');
  const [rangeFilter, setRangeFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [semFilter, setSemFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [duplicateOnly, setDuplicateOnly] = useState(false);

  const [selected, setSelected] = useState<AuditionSubmission | null>(null);
  const [editStatus, setEditStatus] = useState<AuditionStatus>('submitted');
  const [editStatusNote, setEditStatusNote] = useState('');
  const [editReviews, setEditReviews] = useState('');
  const [editResult, setEditResult] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const vocalRecords = useMemo(
    () =>
      records.filter(
        (r) => r.sourceDatabase === 'vocal_auditions_2026' || r.track === 'vocal',
      ),
    [records],
  );

  const facets = useMemo(() => {
    const uniq = (vals: (string | undefined)[]) =>
      Array.from(new Set(vals.map((v) => (v ?? '').trim()).filter(Boolean))).sort();
    return {
      modes: uniq(vocalRecords.map((r) => r.auditionMode)),
      dates: uniq(vocalRecords.map((r) => r.preferredDate)),
      times: uniq(vocalRecords.map((r) => r.preferredTimeReadable || r.preferredTime)),
      genres: uniq(vocalRecords.map((r) => r.preferredGenre)),
      ranges: uniq(vocalRecords.map((r) => r.vocalRange)),
      depts: uniq(vocalRecords.map((r) => r.normalizedDepartment || r.department)),
      sems: uniq(vocalRecords.map((r) => r.normalizedSemester || r.yearSemester)),
    };
  }, [vocalRecords]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vocalRecords.filter((r) => {
      if (duplicateOnly && !r.isDuplicate) return false;
      if (modeFilter && (r.auditionMode ?? '').trim() !== modeFilter) return false;
      if (dateFilter && (r.preferredDate ?? '').trim() !== dateFilter) return false;
      if (timeFilter && (r.preferredTimeReadable || r.preferredTime || '').trim() !== timeFilter)
        return false;
      if (genreFilter && (r.preferredGenre ?? '').trim() !== genreFilter) return false;
      if (rangeFilter && (r.vocalRange ?? '').trim() !== rangeFilter) return false;
      if (deptFilter && (r.normalizedDepartment || r.department || '').trim() !== deptFilter)
        return false;
      if (semFilter && (r.normalizedSemester || r.yearSemester || '').trim() !== semFilter)
        return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (!q) return true;
      return [
        r.fullName,
        r.department,
        r.normalizedDepartment,
        r.phone,
        r.normalizedPhone,
        r.email,
        r.song,
        r.preferredGenre,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [
    vocalRecords,
    search,
    modeFilter,
    dateFilter,
    timeFilter,
    genreFilter,
    rangeFilter,
    deptFilter,
    semFilter,
    statusFilter,
    duplicateOnly,
  ]);

  const openEditor = (rec: AuditionSubmission) => {
    setSelected(rec);
    setEditStatus(rec.status);
    setEditStatusNote(rec.statusNote || '');
    setEditReviews(rec.reviews || '');
    setEditResult(rec.auditionResult || '');
    setEditNotes(rec.reviewerNotes || '');
  };

  const handleSave = async () => {
    if (!selected?.id) return;
    setSaving(true);
    try {
      await updateAuditionStatus(selected.id, editStatus, editNotes, {
        statusNote: editStatusNote,
        reviews: editReviews,
        auditionResult: editResult,
      });
      await onRefresh();
      setSelected(null);
      onFlash(`Saved private review and status for ${selected.fullName}.`);
    } finally {
      setSaving(false);
    }
  };

  const buildExportRows = (list: AuditionSubmission[]) =>
    list.map((r) => ({
      Timestamp: r.originalTimestamp || '',
      'Full Name': r.fullName,
      Department: r.department || '',
      'Year/Semester': r.yearSemester || '',
      Email: r.email || '',
      'Phone Number': r.phone || r.normalizedPhone || '',
      'Audition Mode': r.auditionMode || '',
      'Preferred Date': r.preferredDate || '',
      'Preferred Time': r.preferredTime || '',
      Song: r.song || '',
      'Preferred Genre': r.preferredGenre || '',
      'Vocal Range': r.vocalRange || '',
      'Performed Before': r.performedBefore || '',
      'Previous Experience': r.previousExperience || '',
      'Anything Else': r.anythingElse || '',
      'Status Note': r.statusNote || '',
      'Slot Request Type': r.slotRequestType || '',
      'Preferred Time (Readable)': r.preferredTimeReadable || '',
      'Custom Preferred Time': r.customPreferredTime || '',
      'Needs Backing Track': r.needsBackingTrack || '',
      Reviews: r.reviews || '',
      'Video Link': r.videoLink || '',
      'Audition Status': r.status,
      'Audition Result': r.auditionResult || '',
      'Internal Reviewer Notes': r.reviewerNotes || '',
      'Duplicate Flag': r.isDuplicate ? `Yes (${r.duplicateOfRef || 'linked'})` : 'No',
    }));

  const clearFilters = () => {
    setSearch('');
    setModeFilter('');
    setDateFilter('');
    setTimeFilter('');
    setGenreFilter('');
    setRangeFilter('');
    setDeptFilter('');
    setSemFilter('');
    setStatusFilter('');
    setDuplicateOnly(false);
  };

  const hasFilters = Boolean(
    search ||
      modeFilter ||
      dateFilter ||
      timeFilter ||
      genreFilter ||
      rangeFilter ||
      deptFilter ||
      semFilter ||
      statusFilter ||
      duplicateOnly,
  );

  const customTimeCount = vocalRecords.filter((r) => Boolean(r.customPreferredTime?.trim())).length;
  const backingTrackCount = vocalRecords.filter((r) =>
    ['yes', 'true', 'needed', 'required'].some((t) =>
      (r.needsBackingTrack || '').toLowerCase().includes(t),
    ),
  ).length;
  const duplicateCount = vocalRecords.filter((r) => r.isDuplicate).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-plum mb-1">
            Database 1 · Internal Only
          </p>
          <h2 className="font-serif text-3xl text-violet">Vocal Auditions</h2>
          <p className="text-xs text-ink-muted mt-1">
            All 21 preserved source fields. Internal reviews, status notes, and audition results remain strictly private to administrators.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportRowsToExcel(buildExportRows(vocalRecords), 'wmc_vocal_auditions', 'Vocal Auditions')}
            disabled={vocalRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => exportRowsToCsv(buildExportRows(vocalRecords), 'wmc_vocal_auditions')}
            disabled={vocalRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Concise KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Total Applicants', vocalRecords.length],
          ['Custom Time Requests', customTimeCount],
          ['Needs Backing Track', backingTrackCount],
          ['Duplicate Entries Flagged', duplicateCount],
        ].map(([label, val]) => (
          <div key={String(label)} className="bg-ivory-surface border border-hairline rounded-lg p-4">
            <p className="text-xs text-ink-subtle mb-1">{label}</p>
            <p className="font-serif text-2xl text-violet tabular-nums">{val}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="bg-ivory-surface border border-hairline rounded-lg p-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, department, phone, email, song..."
              className="w-full pl-9 pr-3 py-2 bg-ivory border border-hairline rounded-md text-xs"
            />
          </div>
          <div className="flex items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 text-ink-muted cursor-pointer">
              <input
                type="checkbox"
                checked={duplicateOnly}
                onChange={(e) => setDuplicateOnly(e.target.checked)}
                className="accent-plum"
              />
              Duplicates only
            </label>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-plum underline underline-offset-4 cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All modes</option>
            {facets.modes.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All dates</option>
            {facets.dates.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All times</option>
            {facets.times.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All genres</option>
            {facets.genres.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={rangeFilter} onChange={(e) => setRangeFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All ranges</option>
            {facets.ranges.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All depts</option>
            {facets.depts.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={semFilter} onChange={(e) => setSemFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All semesters</option>
            {facets.sems.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="selected">Selected</option>
            <option value="waitlisted">Waitlisted</option>
            <option value="declined">Declined</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-ivory-surface border border-hairline rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="border-b border-hairline text-ink-subtle bg-ivory-warm/50">
            <tr>
              <th className="p-3 font-medium">Applicant</th>
              <th className="p-3 font-medium">Song & Vocal Profile</th>
              <th className="p-3 font-medium">Slot & Backing Track</th>
              <th className="p-3 font-medium">Experience</th>
              <th className="p-3 font-medium">Status & Result</th>
              <th className="p-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {vocalRecords.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-ink-muted">
                  No Vocal Audition records have been imported yet. Upload your Google Sheet export under <strong>Database Management</strong> to populate all 21 original fields.
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-ink-muted">
                  No vocal applicants match the active filters.
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const link = safeUrl(r.videoLink);
                return (
                  <tr key={r.id} className="align-top hover:bg-ivory-warm/30">
                    <td className="p-3">
                      <p className="font-medium text-violet flex items-center gap-1.5">
                        {r.fullName}
                        {r.isDuplicate && (
                          <span title={`Duplicate submission (${r.duplicateOfRef || 'same phone'})`} className="text-plum">
                            <AlertTriangle className="w-3.5 h-3.5 inline" />
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-ink-subtle">
                        {r.department || '—'} · {r.yearSemester || '—'}
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted tabular-nums mt-0.5">
                        {r.phone || r.normalizedPhone || '—'}
                      </p>
                      {r.email && <p className="text-[11px] text-ink-subtle">{r.email}</p>}
                    </td>
                    <td className="p-3">
                      <p className="font-medium text-ink">{r.song || '—'}</p>
                      <p className="text-[11px] text-ink-subtle">
                        {r.preferredGenre || 'Genre —'} · Range: {r.vocalRange || '—'}
                      </p>
                      {link && (
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-plum underline underline-offset-4 mt-1"
                        >
                          Open Submission <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </td>
                    <td className="p-3 text-[11px] space-y-0.5">
                      <p className="text-ink font-medium">{r.auditionMode || '—'}</p>
                      <p className="text-ink-muted tabular-nums">
                        {r.preferredDate || '—'} · {r.preferredTimeReadable || r.preferredTime || '—'}
                      </p>
                      {r.customPreferredTime && (
                        <p className="text-plum">Custom: {r.customPreferredTime}</p>
                      )}
                      {r.needsBackingTrack && (
                        <p className="text-ink-subtle">Backing track: {r.needsBackingTrack}</p>
                      )}
                    </td>
                    <td className="p-3 max-w-[200px] text-[11px] text-ink-muted">
                      <p>Performed before: {r.performedBefore || '—'}</p>
                      {r.previousExperience && (
                        <p className="line-clamp-2 mt-0.5">{r.previousExperience}</p>
                      )}
                    </td>
                    <td className="p-3 text-[11px] space-y-0.5">
                      <p className="capitalize font-medium text-violet">
                        {r.status.replace('_', ' ')}
                      </p>
                      {r.auditionResult && <p className="text-plum">{r.auditionResult}</p>}
                      {(r.reviews || r.statusNote) && (
                        <p className="text-ink-subtle italic">Has private notes</p>
                      )}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditor(r)}
                        className="text-xs font-medium text-plum underline underline-offset-4 hover:text-violet cursor-pointer"
                      >
                        Review & Edit
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Private Review Drawer / Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-violet-deep/55 flex items-center justify-end"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-ivory w-full max-w-xl h-full overflow-y-auto p-7 border-l border-hairline shadow-xl space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <p className="text-[11px] font-mono text-plum uppercase tracking-wider">
                  {selected.sourceRecordId || 'Vocal Submission'}
                </p>
                <h3 className="font-serif text-2xl text-violet">{selected.fullName}</h3>
                <p className="text-xs text-ink-subtle tabular-nums mt-0.5">
                  Submitted: {selected.originalTimestamp || '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 text-ink-subtle hover:text-violet cursor-pointer"
                aria-label="Close review panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selected.isDuplicate && (
              <div className="p-3 rounded-md bg-champagne/35 border border-champagne-muted text-xs text-violet flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-plum" />
                <span>
                  Preserved duplicate submission linked to existing phone record ({selected.duplicateOfRef || 'same number'}). Original timestamp kept intact.
                </span>
              </div>
            )}

            {/* Complete Preserved Source Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-ivory-surface border border-hairline rounded-md p-4">
              {[
                ['Department (raw)', selected.department],
                ['Year/Semester (raw)', selected.yearSemester],
                ['Phone Number', selected.phone || selected.normalizedPhone],
                ['Email', selected.email],
                ['Audition Mode', selected.auditionMode],
                ['Slot Request Type', selected.slotRequestType],
                ['Preferred Date', selected.preferredDate],
                ['Preferred Time', selected.preferredTime],
                ['Preferred Time (Readable)', selected.preferredTimeReadable],
                ['Custom Preferred Time', selected.customPreferredTime],
                ['Needs Backing Track', selected.needsBackingTrack],
                ['Song', selected.song],
                ['Preferred Genre', selected.preferredGenre],
                ['Vocal Range', selected.vocalRange],
                ['Performed Before', selected.performedBefore],
              ].map(([k, v]) => (
                <div key={String(k)}>
                  <p className="text-[11px] text-ink-subtle">{k}</p>
                  <p className="text-ink break-words">{v || '—'}</p>
                </div>
              ))}
              <div className="sm:col-span-2">
                <p className="text-[11px] text-ink-subtle">Previous Experience</p>
                <p className="text-ink whitespace-pre-wrap">{selected.previousExperience || '—'}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] text-ink-subtle">Anything Else</p>
                <p className="text-ink whitespace-pre-wrap">{selected.anythingElse || '—'}</p>
              </div>
              {safeUrl(selected.videoLink) && (
                <div className="sm:col-span-2">
                  <p className="text-[11px] text-ink-subtle">Video / Performance Link</p>
                  <a
                    href={safeUrl(selected.videoLink) ?? '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-plum underline underline-offset-4 inline-flex items-center gap-1"
                  >
                    Open submitted performance link <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            {/* Admin-Only Controls */}
            <div className="space-y-4 pt-2 border-t border-hairline">
              <p className="text-xs uppercase tracking-[0.14em] text-plum font-medium">
                Admin-Only Review & Status (Never Visible to Applicant)
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">Audition Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as AuditionStatus)}
                    className="w-full px-3 py-2 bg-ivory-surface border border-hairline rounded text-xs"
                  >
                    <option value="submitted">Submitted</option>
                    <option value="under_review">Under Review</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="selected">Selected</option>
                    <option value="waitlisted">Waitlisted</option>
                    <option value="declined">Declined</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">Audition Result</label>
                  <input
                    value={editResult}
                    onChange={(e) => setEditResult(e.target.value)}
                    placeholder="e.g., Selected — Lead Alto / Callback"
                    className="w-full px-3 py-2 bg-ivory-surface border border-hairline rounded text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">Status Note (private)</label>
                <textarea
                  rows={2}
                  value={editStatusNote}
                  onChange={(e) => setEditStatusNote(e.target.value)}
                  className="w-full px-3 py-2 bg-ivory-surface border border-hairline rounded text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">Reviews (original + panel comments)</label>
                <textarea
                  rows={3}
                  value={editReviews}
                  onChange={(e) => setEditReviews(e.target.value)}
                  className="w-full px-3 py-2 bg-ivory-surface border border-hairline rounded text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">Internal Reviewer Notes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-ivory-surface border border-hairline rounded text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 text-xs text-ink-muted hover:text-violet cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="px-5 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Private Review'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
