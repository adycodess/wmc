import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import { importLegacyDataset, type ImportSummary } from '../../lib/firestoreService';
import { LEGACY_COLUMN_SCHEMAS, type ImportBatch, type SourceDatabase } from '../../lib/types';
import {
  downloadJsonBackup,
  formatTimestamp,
  isExcludedName,
  normalizeDepartment,
  normalizePhoneNumber,
  normalizeSemester,
  parseSpreadsheetFile,
  safeUrl,
} from '../../lib/utils';

interface LegacyImporterPanelProps {
  importBatches: ImportBatch[];
  onImportComplete: () => Promise<void>;
}

export const LegacyImporterPanel: React.FC<LegacyImporterPanelProps> = ({
  importBatches,
  onImportComplete,
}) => {
  const [sourceDb, setSourceDb] = useState<SourceDatabase>('vocal_auditions_2026');
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  const schema = LEGACY_COLUMN_SCHEMAS[sourceDb];

  const autoMapColumns = (dbKey: SourceDatabase, availableHeaders: string[]) => {
    const targetSchema = LEGACY_COLUMN_SCHEMAS[dbKey];
    const next: Record<string, string> = {};
    const lowerMap = new Map(availableHeaders.map((h) => [h.toLowerCase().trim(), h]));
    for (const field of targetSchema.fields) {
      const direct = lowerMap.get(field.label.toLowerCase());
      if (direct) {
        next[field.key] = direct;
        continue;
      }
      for (const alias of field.aliases) {
        const hit =
          lowerMap.get(alias.toLowerCase()) ||
          availableHeaders.find((h) => h.toLowerCase().includes(alias.toLowerCase()));
        if (hit) {
          next[field.key] = hit;
          break;
        }
      }
    }
    return next;
  };

  const handleSourceChange = (nextDb: SourceDatabase) => {
    setSourceDb(nextDb);
    setSummary(null);
    if (headers.length > 0) {
      setMapping(autoMapColumns(nextDb, headers));
    } else {
      setMapping({});
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    setSummary(null);
    setBackupDownloaded(false);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.rows.length === 0) {
        setError('This file contains no data rows.');
        return;
      }
      setFileName(file.name);
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setMapping(autoMapColumns(sourceDb, parsed.headers));
    } catch {
      setError('Could not read file. Upload a valid Excel (.xlsx/.xls) or CSV export from Google Sheets.');
    }
  };

  // Pre-import verification preview
  const auditPreview = useMemo(() => {
    if (rows.length === 0) return null;
    const getVal = (row: Record<string, string>, key: string) => {
      const col = mapping[key];
      return col ? String(row[col] ?? '').trim() : '';
    };

    const excludedPhones = new Set<string>();
    for (const r of rows) {
      if (isExcludedName(getVal(r, 'fullName'))) {
        const np = normalizePhoneNumber(getVal(r, 'phone'));
        if (np) excludedPhones.add(np);
      }
    }

    const seenPhones = new Set<string>();
    let excludedCount = 0;
    let duplicateInFile = 0;
    let missingFields = 0;
    let preservedLinks = 0;
    const normalizationSamples: { rawDept: string; normDept: string; rawSem: string; normSem: string }[] = [];

    for (const r of rows) {
      const name = getVal(r, 'fullName');
      const phone = getVal(r, 'phone');
      const np = normalizePhoneNumber(phone);
      const ts = getVal(r, 'originalTimestamp');

      if (isExcludedName(name) || (np && excludedPhones.has(np))) {
        excludedCount += 1;
        continue;
      }

      if (!name || !phone || !ts) missingFields += 1;

      if (np) {
        if (seenPhones.has(np)) duplicateInFile += 1;
        seenPhones.add(np);
      }

      const linkVal =
        sourceDb === 'farewell_final_encore_2026'
          ? getVal(r, 'screenshotUrl')
          : getVal(r, 'videoLink');
      if (safeUrl(linkVal)) preservedLinks += 1;

      const rawDept = getVal(r, 'department');
      const rawSem = getVal(r, 'yearSemester');
      if (
        normalizationSamples.length < 4 &&
        sourceDb !== 'farewell_final_encore_2026' &&
        (rawDept || rawSem)
      ) {
        const normDept = normalizeDepartment(rawDept);
        const normSem = normalizeSemester(rawSem);
        if (normDept !== rawDept || normSem !== rawSem) {
          normalizationSamples.push({ rawDept, normDept, rawSem, normSem });
        }
      }
    }

    return {
      totalRows: rows.length,
      excludedCount,
      duplicateInFile,
      missingFields,
      preservedLinks,
      normalizationSamples,
    };
  }, [rows, mapping, sourceDb]);

  const handleDownloadBackup = () => {
    if (rows.length === 0) return;
    downloadJsonBackup(
      {
        exportedAt: new Date().toISOString(),
        sourceDatabase: sourceDb,
        originalFileName: fileName,
        totalRows: rows.length,
        headers,
        rows,
      },
      `wmc_backup_${sourceDb}_${new Date().toISOString().slice(0, 10)}`,
    );
    setBackupDownloaded(true);
  };

  const handleRunImport = async () => {
    if (rows.length === 0) return;
    if (!mapping.fullName) {
      setError('Map at least the Full Name / Name column before importing.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await importLegacyDataset({
        sourceDatabase: sourceDb,
        fileName,
        rows,
        columnMapping: mapping,
      });
      setSummary(result);
      setRows([]);
      setHeaders([]);
      setFileName('');
      setBackupDownloaded(false);
      await onImportComplete();
    } catch {
      setError('Import failed while writing records. Check permissions and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-ivory-surface border border-hairline rounded-lg p-7 space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-plum mb-1">
            Centralized Ingestion & Safeguards
          </p>
          <h2 className="font-serif text-3xl text-violet mb-1">
            Database Management & Legacy Importer
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Both legacy Netlify apps submit to private Google Sheets with no public read API. Export each sheet as <strong>.xlsx</strong> or <strong>.csv</strong> and upload below. Original raw values, timestamps, Receipt IDs, and links are preserved verbatim; entries matching <strong>Ady</strong>, <strong>Rishav</strong>, or <strong>Supriyo Chakraborty</strong> (by name or matching phone) are excluded before profiles are created.
          </p>
        </div>

        {/* Source Database Picker */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(Object.keys(LEGACY_COLUMN_SCHEMAS) as SourceDatabase[]).map((key) => {
            const meta = LEGACY_COLUMN_SCHEMAS[key];
            const active = sourceDb === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSourceChange(key)}
                className={`text-left p-4 rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-violet text-ivory border-violet'
                    : 'bg-ivory border-hairline text-ink hover:border-plum/50'
                }`}
              >
                <p className={`text-[11px] font-mono mb-1 ${active ? 'text-champagne' : 'text-plum'}`}>
                  {meta.sourceApp}
                </p>
                <p className="font-serif text-base font-medium leading-snug">{meta.label}</p>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-ink-muted">{schema.description}</p>

        {error && (
          <div className="flex items-start gap-2 p-3.5 bg-plum/10 border border-plum/30 rounded-md text-xs text-violet">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-plum" />
            <span>{error}</span>
          </div>
        )}

        {summary && (
          <div className="flex items-start gap-3 p-4 bg-champagne/35 border border-champagne-muted rounded-md text-sm text-violet">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Import verification summary</p>
              <p className="text-xs text-ink-muted tabular-nums">
                Total rows: {summary.totalRows} · Imported: {summary.importedCount} · Excluded (Ady/Rishav/Supriyo):{' '}
                {summary.excludedCount} · Duplicate submissions preserved: {summary.duplicateCount} · Identical re-upload skipped:{' '}
                {summary.skippedDuplicates} · Missing key fields: {summary.missingFieldsCount} · Valid links preserved:{' '}
                {summary.preservedLinksCount} · Flagged for review: {summary.flaggedForReview}
              </p>
            </div>
          </div>
        )}

        {/* File Picker */}
        <div className="p-6 bg-ivory border border-dashed border-plum/40 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-7 h-7 text-plum shrink-0" />
            <div>
              <p className="text-sm font-medium text-violet">
                {fileName || 'Select Google Sheets export (.xlsx, .xls, or .csv)'}
              </p>
              <p className="text-xs text-ink-subtle tabular-nums">
                {rows.length > 0 ? `${rows.length} rows detected across ${headers.length} columns` : 'No file selected yet'}
              </p>
            </div>
          </div>
          <label className="px-4 py-2 bg-violet text-ivory text-xs font-medium rounded-md hover:bg-violet-deep cursor-pointer text-center shrink-0">
            Choose File
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* Pre-Import Verification Audit + Column Mapping */}
        {headers.length > 0 && auditPreview && (
          <div className="space-y-6 pt-4 border-t border-hairline">
            <div className="bg-ivory border border-hairline rounded-md p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl text-violet">Pre-Import Verification & Backup</h3>
                  <p className="text-xs text-ink-muted">
                    Download a raw JSON snapshot of the untouched spreadsheet before applying exclusions or linking profiles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm cursor-pointer self-start shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  {backupDownloaded ? 'Backup Downloaded (.json)' : 'Download Original Backup (.json)'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                {[
                  ['Total Rows', auditPreview.totalRows],
                  ['Will Exclude', auditPreview.excludedCount],
                  ['Duplicates (Preserved)', auditPreview.duplicateInFile],
                  ['Missing Key Fields', auditPreview.missingFields],
                  ['Valid URLs Detected', auditPreview.preservedLinks],
                ].map(([label, val]) => (
                  <div key={String(label)} className="bg-ivory-surface border border-hairline rounded p-3">
                    <p className="text-[11px] text-ink-subtle">{label}</p>
                    <p className="font-serif text-xl text-violet tabular-nums">{val}</p>
                  </div>
                ))}
              </div>

              {auditPreview.normalizationSamples.length > 0 && (
                <div className="text-xs text-ink-muted space-y-1">
                  <p className="font-medium text-violet">
                    Filter normalization preview (raw values remain preserved):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-[11px]">
                    {auditPreview.normalizationSamples.map((s, i) => (
                      <div key={i} className="bg-ivory-surface px-2.5 py-1.5 rounded border border-hairline">
                        {s.rawDept && <span>{s.rawDept} → {s.normDept}</span>}
                        {s.rawDept && s.rawSem && <span> · </span>}
                        {s.rawSem && <span>{s.rawSem} → {s.normSem}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="font-serif text-xl text-violet">Verify Column Mapping</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {schema.fields.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <label className="block text-[11px] font-medium text-ink-muted">
                      {field.label} {field.required && <span className="text-plum">*</span>}
                    </label>
                    <select
                      value={mapping[field.key] || ''}
                      onChange={(e) =>
                        setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-2.5 py-2 bg-ivory border border-hairline rounded text-xs"
                    >
                      <option value="">— Skip / Not in file —</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Preview first 3 rows */}
            <div className="overflow-x-auto border border-hairline rounded-md">
              <table className="w-full text-xs text-left">
                <thead className="bg-ivory-warm text-violet">
                  <tr>
                    <th className="p-2.5 font-medium">Row</th>
                    <th className="p-2.5 font-medium">Name</th>
                    <th className="p-2.5 font-medium">Phone (raw)</th>
                    <th className="p-2.5 font-medium">Timestamp (raw)</th>
                    <th className="p-2.5 font-medium">Exclusion Check</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {rows.slice(0, 5).map((r, i) => {
                    const nm = r[mapping.fullName] || '';
                    const excluded = isExcludedName(nm);
                    return (
                      <tr key={i}>
                        <td className="p-2.5 font-mono text-ink-subtle tabular-nums">#{i + 1}</td>
                        <td className="p-2.5">{nm || '—'}</td>
                        <td className="p-2.5 font-mono tabular-nums">{r[mapping.phone] || '—'}</td>
                        <td className="p-2.5 text-ink-subtle">{r[mapping.originalTimestamp] || '—'}</td>
                        <td className="p-2.5">
                          {excluded ? (
                            <span className="text-plum font-medium">Excluded</span>
                          ) : (
                            <span className="text-ink-subtle">Keep</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={handleRunImport}
              disabled={busy}
              className="px-6 py-2.5 bg-plum text-ivory text-sm font-medium rounded-md hover:bg-violet transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy
                ? 'Importing into centralized database...'
                : `Import ${rows.length - auditPreview.excludedCount} Valid Records`}
            </button>
          </div>
        )}
      </div>

      {/* Honest Import History Log */}
      <div className="bg-ivory-surface border border-hairline rounded-lg p-7">
        <h3 className="font-serif text-xl text-violet mb-4">Verified Import History</h3>
        {importBatches.length === 0 ? (
          <p className="text-sm text-ink-muted">
            No spreadsheet exports have been uploaded yet. Vocal Auditions, Band Auditions, and Farewell Contributions remain honestly at <strong>0</strong> until you import the actual files above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-hairline text-ink-subtle">
                <tr>
                  <th className="py-2.5 pr-3 font-medium">Dataset</th>
                  <th className="py-2.5 pr-3 font-medium">File</th>
                  <th className="py-2.5 pr-3 font-medium">Imported</th>
                  <th className="py-2.5 pr-3 font-medium">Excluded</th>
                  <th className="py-2.5 pr-3 font-medium">Dup. Preserved</th>
                  <th className="py-2.5 pr-3 font-medium">Re-upload Skipped</th>
                  <th className="py-2.5 pr-3 font-medium">Missing Fields</th>
                  <th className="py-2.5 pr-3 font-medium">Links</th>
                  <th className="py-2.5 pr-3 font-medium">Flagged</th>
                  <th className="py-2.5 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {importBatches.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-3 font-mono text-violet">{b.sourceDatabase}</td>
                    <td className="py-2.5 pr-3">{b.fileName}</td>
                    <td className="py-2.5 pr-3 tabular-nums font-medium">{b.importedCount}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{b.excludedCount ?? 0}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{b.duplicateCount ?? 0}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{b.skippedDuplicates}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{b.missingFieldsCount ?? 0}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{b.preservedLinksCount ?? 0}</td>
                    <td className="py-2.5 pr-3 tabular-nums text-plum">{b.flaggedForReview}</td>
                    <td className="py-2.5 text-ink-subtle tabular-nums">{formatTimestamp(b.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
