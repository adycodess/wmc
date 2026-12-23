import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { updateAuditionStatus } from '../../lib/firestoreService';
import type { AuditionStatus, AuditionSubmission } from '../../lib/types';
import { exportRowsToCsv, exportRowsToExcel, safeUrl } from '../../lib/utils';

interface BandAuditionsPanelProps {
  records: AuditionSubmission[];
  onRefresh: () => Promise<void>;
  onFlash: (msg: string) => void;
}

interface DraftLineup {
  id: string;
  name: string;
  notes: string;
  memberIds: string[];
}

const ROLE_BUCKETS: { label: string; match: RegExp }[] = [
  { label: 'Guitarists', match: /guitar/i },
  { label: 'Keyboardists', match: /key|piano|synth|organ/i },
  { label: 'Bassists', match: /bass/i },
  { label: 'Drummers', match: /drum/i },
  { label: 'Percussionists', match: /percuss|cajon|tabla|conga|bongo|djembe/i },
];

export const BandAuditionsPanel: React.FC<BandAuditionsPanelProps> = ({
  records,
  onRefresh,
  onFlash,
}) => {
  const [search, setSearch] = useState('');
  const [instrumentFilter, setInstrumentFilter] = useState('');
  const [expFilter, setExpFilter] = useState('');
  const [genreFilter, setGenreFilter] = useState('');
  const [bandExpFilter, setBandExpFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [semFilter, setSemFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [duplicateOnly, setDuplicateOnly] = useState(false);

  const [selected, setSelected] = useState<AuditionSubmission | null>(null);
  const [editStatus, setEditStatus] = useState<AuditionStatus>('submitted');
  const [editFinalSelection, setEditFinalSelection] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Potential Band Combination Builder (strictly editorial scratchpad — never auto-selects/rejects)
  const [showBuilder, setShowBuilder] = useState(false);
  const [draftName, setDraftName] = useState('Draft Lineup A');
  const [draftNotes, setDraftNotes] = useState('');
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [lineups, setLineups] = useState<DraftLineup[]>([]);

  const bandRecords = useMemo(
    () =>
      records.filter(
        (r) => r.sourceDatabase === 'band_auditions_2026' || r.track === 'band',
      ),
    [records],
  );

  const facets = useMemo(() => {
    const uniq = (vals: (string | undefined)[]) =>
      Array.from(new Set(vals.map((v) => (v ?? '').trim()).filter(Boolean))).sort();
    return {
      instruments: uniq(bandRecords.map((r) => r.instrument)),
      experience: uniq(bandRecords.map((r) => r.yearsOfExperience)),
      genres: uniq(bandRecords.map((r) => r.preferredGenre)),
      bandBefore: uniq(bandRecords.map((r) => r.performedBefore)),
      depts: uniq(bandRecords.map((r) => r.normalizedDepartment || r.department)),
      sems: uniq(bandRecords.map((r) => r.normalizedSemester || r.yearSemester)),
    };
  }, [bandRecords]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bandRecords.filter((r) => {
      if (duplicateOnly && !r.isDuplicate) return false;
      if (instrumentFilter && (r.instrument ?? '').trim() !== instrumentFilter) return false;
      if (expFilter && (r.yearsOfExperience ?? '').trim() !== expFilter) return false;
      if (genreFilter && (r.preferredGenre ?? '').trim() !== genreFilter) return false;
      if (bandExpFilter && (r.performedBefore ?? '').trim() !== bandExpFilter) return false;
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
        r.instrument,
        r.otherInstruments,
        r.preferredGenre,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [
    bandRecords,
    search,
    instrumentFilter,
    expFilter,
    genreFilter,
    bandExpFilter,
    deptFilter,
    semFilter,
    statusFilter,
    duplicateOnly,
  ]);

  const openEditor = (rec: AuditionSubmission) => {
    setSelected(rec);
    setEditStatus(rec.status);
    setEditFinalSelection(rec.finalSelection || '');
    setEditNotes(rec.reviewerNotes || '');
  };

  const handleSave = async () => {
    if (!selected?.id) return;
    setSaving(true);
    try {
      await updateAuditionStatus(selected.id, editStatus, editNotes, {
        finalSelection: editFinalSelection,
      });
      await onRefresh();
      setSelected(null);
      onFlash(`Saved band review for ${selected.fullName}.`);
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
      Instrument: r.instrument || '',
      'Years of Experience': r.yearsOfExperience || '',
      'Video Link': r.videoLink || '',
      'Performed With Band Before': r.performedBefore || '',
      'Previous Experience': r.previousExperience || '',
      'Preferred Genre': r.preferredGenre || '',
      'Other Instruments': r.otherInstruments || '',
      'Anything Else': r.anythingElse || '',
      'Audition Status': r.status,
      'Final Selection Status': r.finalSelection || '',
      'Internal Reviewer Notes': r.reviewerNotes || '',
      'Duplicate Flag': r.isDuplicate ? `Yes (${r.duplicateOfRef || 'linked'})` : 'No',
    }));

  const togglePick = (id?: string) => {
    if (!id) return;
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const saveDraftLineup = () => {
    if (!draftName.trim() || pickedIds.length === 0) return;
    setLineups((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        name: draftName.trim(),
        notes: draftNotes.trim(),
        memberIds: pickedIds,
      },
    ]);
    setDraftName(`Draft Lineup ${String.fromCharCode(65 + lineups.length + 1)}`);
    setDraftNotes('');
    setPickedIds([]);
    onFlash('Saved draft band lineup locally (export below to share).');
  };

  const exportLineups = () => {
    const byId = new Map(bandRecords.map((r) => [r.id || '', r]));
    const rows = lineups.flatMap((lu) =>
      lu.memberIds.map((mid) => {
        const m = byId.get(mid);
        return {
          Lineup: lu.name,
          'Lineup Notes': lu.notes,
          Musician: m?.fullName || mid,
          'Primary Instrument': m?.instrument || '',
          'Other Instruments': m?.otherInstruments || '',
          Genre: m?.preferredGenre || '',
          Phone: m?.phone || m?.normalizedPhone || '',
        };
      }),
    );
    if (rows.length > 0) {
      exportRowsToExcel(rows, 'wmc_draft_band_lineups', 'Draft Lineups');
    }
  };

  const bucketedMusicians = useMemo(() => {
    return ROLE_BUCKETS.map((b) => ({
      label: b.label,
      members: bandRecords.filter((r) =>
        b.match.test(`${r.instrument || ''} ${r.otherInstruments || ''}`),
      ),
    }));
  }, [bandRecords]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-plum mb-1">
            Database 2 · Instrumentalists
          </p>
          <h2 className="font-serif text-3xl text-violet">Band Auditions</h2>
          <p className="text-xs text-ink-muted mt-1">
            All 14 original fields preserved. Repeated submissions remain separate records with original timestamps.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className="px-3.5 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep cursor-pointer"
          >
            {showBuilder ? 'Hide Band Builder' : 'Potential Band Combinations'}
          </button>
          <button
            type="button"
            onClick={() => exportRowsToExcel(buildExportRows(bandRecords), 'wmc_band_auditions', 'Band Auditions')}
            disabled={bandRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => exportRowsToCsv(buildExportRows(bandRecords), 'wmc_band_auditions')}
            disabled={bandRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* Instrument Pool Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-ivory-surface border border-hairline rounded-lg p-4">
          <p className="text-xs text-ink-subtle mb-1">Total Entries</p>
          <p className="font-serif text-2xl text-violet tabular-nums">{bandRecords.length}</p>
        </div>
        {bucketedMusicians.map((b) => (
          <div key={b.label} className="bg-ivory-surface border border-hairline rounded-lg p-4">
            <p className="text-xs text-ink-subtle mb-1">{b.label}</p>
            <p className="font-serif text-2xl text-violet tabular-nums">{b.members.length}</p>
          </div>
        ))}
      </div>

      {/* Potential Band Combination Builder */}
      {showBuilder && (
        <div className="bg-ivory-surface border border-hairline rounded-lg p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-2xl text-violet">Potential Band Combinations</h3>
              <p className="text-xs text-ink-muted">
                Organise applicants across instruments into draft lineups for committee discussion. This never selects or rejects anyone automatically.
              </p>
            </div>
            {lineups.length > 0 && (
              <button
                type="button"
                onClick={exportLineups}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ivory border border-hairline text-xs font-medium text-violet rounded-md cursor-pointer self-start"
              >
                <Download className="w-3.5 h-3.5" /> Export Lineups (.xlsx)
              </button>
            )}
          </div>

          {bandRecords.length === 0 ? (
            <p className="text-xs text-ink-muted">
              Import the Band Auditions spreadsheet first to explore instrument combinations.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                {bucketedMusicians.map((bucket) => (
                  <div key={bucket.label} className="bg-ivory border border-hairline rounded-md p-3 space-y-2">
                    <p className="text-[11px] uppercase tracking-wider font-medium text-plum">
                      {bucket.label} ({bucket.members.length})
                    </p>
                    {bucket.members.length === 0 ? (
                      <p className="text-[11px] text-ink-subtle">None listed</p>
                    ) : (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {bucket.members.map((m) => {
                          const checked = Boolean(m.id && pickedIds.includes(m.id));
                          return (
                            <label
                              key={`${bucket.label}-${m.id}`}
                              className="flex items-start gap-2 text-xs cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePick(m.id)}
                                className="mt-0.5 accent-violet"
                              />
                              <span>
                                <span className="text-ink font-medium block leading-tight">{m.fullName}</span>
                                <span className="text-[10px] text-ink-subtle">
                                  {m.instrument || '—'}{m.preferredGenre ? ` · ${m.preferredGenre}` : ''}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-2 border-t border-hairline">
                <input
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Lineup label"
                  className="px-3 py-2 bg-ivory border border-hairline rounded text-xs"
                />
                <input
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="Genre or chemistry notes (optional)"
                  className="px-3 py-2 bg-ivory border border-hairline rounded text-xs"
                />
                <button
                  type="button"
                  onClick={saveDraftLineup}
                  disabled={pickedIds.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-plum text-ivory text-xs font-medium rounded-md hover:bg-violet disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Save Draft ({pickedIds.length} picked)
                </button>
              </div>

              {lineups.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {lineups.map((lu) => (
                    <div key={lu.id} className="bg-ivory border border-hairline rounded-md p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-serif text-lg text-violet">{lu.name}</p>
                          {lu.notes && <p className="text-xs text-ink-subtle">{lu.notes}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => setLineups((prev) => prev.filter((x) => x.id !== lu.id))}
                          className="text-ink-subtle hover:text-plum cursor-pointer"
                          aria-label={`Remove ${lu.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <ul className="text-xs space-y-1">
                        {lu.memberIds.map((mid) => {
                          const m = bandRecords.find((r) => r.id === mid);
                          return (
                            <li key={mid} className="flex justify-between gap-2">
                              <span className="text-ink">{m?.fullName || mid}</span>
                              <span className="text-ink-subtle">{m?.instrument || '—'}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-ivory-surface border border-hairline rounded-lg p-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, instrument, department, phone, genre..."
              className="w-full pl-9 pr-3 py-2 bg-ivory border border-hairline rounded-md text-xs"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-ink-muted cursor-pointer">
            <input
              type="checkbox"
              checked={duplicateOnly}
              onChange={(e) => setDuplicateOnly(e.target.checked)}
              className="accent-plum"
            />
            Duplicates only
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          <select value={instrumentFilter} onChange={(e) => setInstrumentFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All instruments</option>
            {facets.instruments.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={expFilter} onChange={(e) => setExpFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All experience</option>
            {facets.experience.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">All genres</option>
            {facets.genres.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={bandExpFilter} onChange={(e) => setBandExpFilter(e.target.value)} className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs">
            <option value="">Band exp (all)</option>
            {facets.bandBefore.map((v) => <option key={v} value={v}>{v}</option>)}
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
              <th className="p-3 font-medium">Instrument & Experience</th>
              <th className="p-3 font-medium">Genre & Band History</th>
              <th className="p-3 font-medium">Performance Video</th>
              <th className="p-3 font-medium">Status & Selection</th>
              <th className="p-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {bandRecords.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-ink-muted">
                  No Band Audition records have been imported yet. Upload your Google Sheet export under <strong>Database Management</strong> to populate all 14 original fields.
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-ink-muted">
                  No instrumentalists match the active filters.
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const videoHref = safeUrl(r.videoLink);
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
                    </td>
                    <td className="p-3 text-[11px]">
                      <p className="font-medium text-ink">{r.instrument || '—'}</p>
                      <p className="text-ink-muted">Experience: {r.yearsOfExperience || '—'}</p>
                      {r.otherInstruments && (
                        <p className="text-ink-subtle">Also: {r.otherInstruments}</p>
                      )}
                    </td>
                    <td className="p-3 text-[11px] max-w-[210px]">
                      <p className="text-ink">{r.preferredGenre || '—'}</p>
                      <p className="text-ink-subtle">Band before: {r.performedBefore || '—'}</p>
                      {r.previousExperience && (
                        <p className="line-clamp-2 text-ink-muted mt-0.5">{r.previousExperience}</p>
                      )}
                    </td>
                    <td className="p-3">
                      {videoHref ? (
                        <a
                          href={videoHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-plum underline underline-offset-4"
                        >
                          Watch <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-ink-subtle">—</span>
                      )}
                    </td>
                    <td className="p-3 text-[11px]">
                      <p className="capitalize font-medium text-violet">{r.status.replace('_', ' ')}</p>
                      {r.finalSelection && <p className="text-plum">{r.finalSelection}</p>}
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

      {/* Review Drawer */}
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
                  {selected.sourceRecordId || 'Band Submission'}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-ivory-surface border border-hairline rounded-md p-4">
              {[
                ['Department (raw)', selected.department],
                ['Year/Semester (raw)', selected.yearSemester],
                ['Email', selected.email],
                ['Phone Number', selected.phone || selected.normalizedPhone],
                ['Primary Instrument', selected.instrument],
                ['Years of Experience', selected.yearsOfExperience],
                ['Other Instruments', selected.otherInstruments],
                ['Preferred Genre', selected.preferredGenre],
                ['Performed With Band Before', selected.performedBefore],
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
                  <p className="text-[11px] text-ink-subtle">Video Link</p>
                  <a
                    href={safeUrl(selected.videoLink) ?? '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-plum underline underline-offset-4 inline-flex items-center gap-1"
                  >
                    Open performance video <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            <div className="space-y-4 pt-2 border-t border-hairline">
              <p className="text-xs uppercase tracking-[0.14em] text-plum font-medium">
                Admin-Only Review & Final Selection Status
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
                  <label className="block text-xs font-medium text-ink mb-1">Final Selection Status</label>
                  <input
                    value={editFinalSelection}
                    onChange={(e) => setEditFinalSelection(e.target.value)}
                    placeholder="e.g., Selected — Lead Guitar"
                    className="w-full px-3 py-2 bg-ivory-surface border border-hairline rounded text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1">Internal Reviewer Notes</label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-ivory-surface border border-hairline rounded text-xs"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 text-xs text-ink-muted cursor-pointer">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="px-5 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Review'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
