import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import { updateFarewellStatus } from '../../lib/firestoreService';
import type { FarewellContribution } from '../../lib/types';
import { exportRowsToCsv, exportRowsToExcel, safeUrl } from '../../lib/utils';

interface FarewellContributionsPanelProps {
  records: FarewellContribution[];
  onRefresh: () => Promise<void>;
  onFlash: (msg: string) => void;
}

export const FarewellContributionsPanel: React.FC<FarewellContributionsPanelProps> = ({
  records,
  onRefresh,
  onFlash,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [checkedFilter, setCheckedFilter] = useState('');
  const [previewRecord, setPreviewRecord] = useState<FarewellContribution | null>(null);
  const [busyId, setBusyId] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (checkedFilter === 'checked' && !r.checked) return false;
      if (checkedFilter === 'unchecked' && r.checked) return false;
      if (!q) return true;
      return [r.receiptId, r.fullName, r.phone, r.normalizedPhone, r.upiId, r.paidToUpi]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [records, search, statusFilter, checkedFilter]);

  const totalAmount = useMemo(
    () => records.reduce((sum, r) => sum + (Number(r.amountInr) || 0), 0),
    [records],
  );
  const verifiedRecords = useMemo(
    () => records.filter((r) => r.status === 'verified'),
    [records],
  );
  const verifiedAmount = useMemo(
    () => verifiedRecords.reduce((sum, r) => sum + (Number(r.amountInr) || 0), 0),
    [verifiedRecords],
  );
  const pendingCount = records.filter((r) => r.status === 'pending_verification').length;
  const checkedCount = records.filter((r) => Boolean(r.checked)).length;

  const handleToggleChecked = async (rec: FarewellContribution) => {
    if (!rec.id) return;
    setBusyId(rec.id);
    try {
      await updateFarewellStatus(rec.id, rec.status, rec.adminNotes || '', !rec.checked);
      await onRefresh();
      onFlash(`Marked ${rec.fullName} as ${!rec.checked ? 'checked' : 'unchecked'}.`);
    } finally {
      setBusyId('');
    }
  };

  const handleStatusChange = async (
    rec: FarewellContribution,
    nextStatus: FarewellContribution['status'],
  ) => {
    if (!rec.id) return;
    setBusyId(rec.id);
    try {
      await updateFarewellStatus(rec.id, nextStatus, rec.adminNotes || '', rec.checked);
      await onRefresh();
      onFlash(`Updated verification status for ${rec.receiptId || rec.fullName}.`);
    } finally {
      setBusyId('');
    }
  };

  const buildExportRows = (list: FarewellContribution[]) =>
    list.map((r) => ({
      Timestamp: r.originalTimestamp || '',
      'Receipt ID': r.receiptId || '',
      Name: r.fullName,
      Phone: r.phone || r.normalizedPhone || '',
      Amount: r.amountInr,
      'UPI ID': r.upiId || r.paidToUpi || '',
      'Payment Screenshot': r.screenshotUrl || '',
      Status: r.status,
      Checked: r.checked ? 'Yes' : 'No',
      'Duplicate Flag': r.isDuplicate ? `Yes (${r.duplicateOfRef || 'linked'})` : 'No',
      'Admin Notes': r.adminNotes || '',
    }));

  const previewUrl = safeUrl(previewRecord?.screenshotUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-plum mb-1">
            Database 3 · The Final Encore (Deepam Da)
          </p>
          <h2 className="font-serif text-3xl text-violet">Farewell Contributions</h2>
          <p className="text-xs text-ink-muted mt-1">
            A submitted payment or screenshot is evidence only — only authorised administrators may mark a contribution <strong>Verified</strong>. Receipt IDs are preserved verbatim.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportRowsToExcel(buildExportRows(records), 'wmc_farewell_contributions', 'Farewell Contributions')}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => exportRowsToCsv(buildExportRows(records), 'wmc_farewell_contributions')}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-ivory-surface border border-hairline text-xs font-medium text-violet rounded-md hover:bg-ivory-warm disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          ['Total Submitted', records.length, 'entries'],
          ['Amount Submitted', `₹${totalAmount.toLocaleString('en-IN')}`, 'unverified + verified'],
          ['Verified Entries', verifiedRecords.length, `₹${verifiedAmount.toLocaleString('en-IN')} confirmed`],
          ['Pending Verification', pendingCount, 'awaiting admin check'],
          ['Checked', `${checkedCount} / ${records.length}`, 'sheet review toggle'],
        ].map(([label, val, sub]) => (
          <div key={String(label)} className="bg-ivory-surface border border-hairline rounded-lg p-4">
            <p className="text-xs text-ink-subtle mb-1">{label}</p>
            <p className="font-serif text-2xl text-violet tabular-nums">{val}</p>
            <p className="text-[11px] text-ink-subtle mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="bg-ivory-surface border border-hairline rounded-lg p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Receipt ID, phone number, name, UPI ID..."
            className="w-full pl-9 pr-3 py-2 bg-ivory border border-hairline rounded-md text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs"
          >
            <option value="">All verification statuses</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="verified">Verified</option>
            <option value="flagged">Flagged</option>
          </select>
          <select
            value={checkedFilter}
            onChange={(e) => setCheckedFilter(e.target.value)}
            className="px-2.5 py-2 bg-ivory border border-hairline rounded text-xs"
          >
            <option value="">Checked & unchecked</option>
            <option value="checked">Checked only</option>
            <option value="unchecked">Unchecked only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-ivory-surface border border-hairline rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="border-b border-hairline text-ink-subtle bg-ivory-warm/50">
            <tr>
              <th className="p-3 font-medium">Receipt ID & Timestamp</th>
              <th className="p-3 font-medium">Contributor</th>
              <th className="p-3 font-medium">Amount & UPI ID</th>
              <th className="p-3 font-medium">Payment Proof</th>
              <th className="p-3 font-medium">Checked</th>
              <th className="p-3 font-medium">Admin Verification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {records.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-ink-muted">
                  No Farewell contribution records have been imported yet. Upload your Google Sheet export under <strong>Database Management</strong> to populate all 9 original fields.
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-ink-muted">
                  No contribution records match your search or filters.
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const shotUrl = safeUrl(r.screenshotUrl);
                return (
                  <tr key={r.id} className="align-top hover:bg-ivory-warm/30">
                    <td className="p-3">
                      <p className="font-mono text-violet font-medium">{r.receiptId || '—'}</p>
                      <p className="text-[11px] text-ink-subtle tabular-nums mt-0.5">
                        {r.originalTimestamp || '—'}
                      </p>
                    </td>
                    <td className="p-3">
                      <p className="font-medium text-ink flex items-center gap-1.5">
                        {r.fullName}
                        {r.isDuplicate && (
                          <span title={`Duplicate entry (${r.duplicateOfRef || 'same phone'})`} className="text-plum">
                            <AlertTriangle className="w-3.5 h-3.5 inline" />
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {r.phone || r.normalizedPhone || '—'}
                      </p>
                    </td>
                    <td className="p-3">
                      <p className="font-semibold text-violet tabular-nums">₹{r.amountInr}</p>
                      <p className="font-mono text-[11px] text-ink-subtle">{r.upiId || r.paidToUpi || '—'}</p>
                    </td>
                    <td className="p-3">
                      {shotUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewRecord(r)}
                          className="text-plum underline underline-offset-4 hover:text-violet cursor-pointer"
                        >
                          Preview Screenshot
                        </button>
                      ) : (
                        <span className="text-ink-subtle">No link</span>
                      )}
                    </td>
                    <td className="p-3">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(r.checked)}
                          disabled={busyId === r.id}
                          onChange={() => void handleToggleChecked(r)}
                          className="accent-violet"
                        />
                        <span className="text-[11px] text-ink-muted">
                          {r.checked ? 'Checked' : 'Unchecked'}
                        </span>
                      </label>
                    </td>
                    <td className="p-3">
                      <select
                        value={r.status}
                        disabled={busyId === r.id}
                        onChange={(e) =>
                          void handleStatusChange(
                            r,
                            e.target.value as FarewellContribution['status'],
                          )
                        }
                        className="px-2.5 py-1.5 bg-ivory border border-hairline rounded text-xs"
                      >
                        <option value="pending_verification">Pending Verification</option>
                        <option value="verified">Verified</option>
                        <option value="flagged">Flagged</option>
                      </select>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Payment Screenshot Preview Modal */}
      {previewRecord && (
        <div
          className="fixed inset-0 z-50 bg-violet-deep/65 flex items-center justify-center p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-ivory border border-hairline rounded-lg max-w-2xl w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-3">
              <div>
                <p className="text-xs font-mono text-plum">{previewRecord.receiptId || 'Receipt'}</p>
                <h3 className="font-serif text-2xl text-violet">
                  {previewRecord.fullName} · ₹{previewRecord.amountInr}
                </h3>
                <p className="text-[11px] text-ink-muted">
                  Evidence only — confirm against bank/UPI statement before marking Verified.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="p-1 text-ink-subtle hover:text-violet cursor-pointer"
                aria-label="Close screenshot preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-ivory-surface border border-hairline rounded-md p-4 flex items-center justify-center max-h-[65vh] overflow-auto">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Payment screenshot for ${previewRecord.receiptId || previewRecord.fullName}`}
                  referrerPolicy="no-referrer"
                  className="max-h-[58vh] object-contain rounded"
                />
              ) : (
                <p className="text-xs text-ink-muted">Invalid or unavailable screenshot URL.</p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              {previewUrl ? (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-plum underline underline-offset-4"
                >
                  Open original URL <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="px-4 py-2 bg-violet text-ivory rounded-md font-medium cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
