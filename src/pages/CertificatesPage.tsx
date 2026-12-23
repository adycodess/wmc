import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Award, CheckCircle2, Printer, Search, ShieldAlert } from 'lucide-react';
import { verifyCertificateById } from '../lib/firestoreService';
import { safeUrl } from '../lib/utils';
import type { CertificateRecord } from '../lib/types';

export const CertificatesPage: React.FC = () => {
  const [certIdInput, setCertIdInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CertificateRecord | null | undefined>(undefined);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('cert');
    if (idParam) {
      setCertIdInput(idParam.toUpperCase());
      void performLookup(idParam);
    }
  }, []);

  const performLookup = async (rawId: string) => {
    const clean = rawId.trim().toUpperCase();
    if (!clean) return;
    setBusy(true);
    setError('');
    setResult(undefined);
    setQrDataUrl('');
    try {
      const record = await verifyCertificateById(clean);
      setResult(record);
      if (record) {
        const verifyUrl = `${window.location.origin}/?cert=${encodeURIComponent(record.certificateId)}`;
        const url = await QRCode.toDataURL(verifyUrl, {
          width: 180,
          margin: 1,
          color: { dark: '#502D55', light: '#FFFFFF' },
        });
        setQrDataUrl(url);
      }
    } catch {
      setError('Could not complete certificate lookup. Check the ID format and try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLookup(certIdInput);
  };

  const RECOGNITION_LABELS: Record<string, string> = {
    participation: 'Certificate of Participation',
    winner: 'Winner Recognition',
    runner_up: 'Runner-Up Recognition',
    volunteer: 'Event Volunteer',
    organising_committee: 'Organising Committee',
    special_contribution: 'Special Contribution',
    membership: 'Club Membership',
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 lg:py-20 reveal-in">
      <div className="max-w-2xl mb-10 no-print">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
          Authenticity Registry
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-violet mb-3">
          Certificates & Verification
        </h1>
        <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
          Enter a unique Certificate ID (e.g., <span className="font-mono text-xs text-violet">WMC-2026-XXXXXX</span>) to verify its authenticity. All certificates are manually reviewed and approved by club administrators before issuance.
        </p>
      </div>

      {/* Verification Search Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row gap-3 mb-12 no-print"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-ink-subtle absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={certIdInput}
            onChange={(e) => setCertIdInput(e.target.value.toUpperCase())}
            placeholder="Enter Certificate ID (e.g. WMC-2026-ABC123)"
            className="w-full pl-11 pr-4 py-3 bg-ivory-surface border border-hairline rounded-md font-mono text-sm tracking-wide text-violet uppercase"
            required
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="px-6 py-3 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          {busy ? 'Checking...' : 'Verify Certificate'}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-md bg-plum/10 border border-plum/30 text-sm text-violet mb-8">
          {error}
        </div>
      )}

      {result === null && (
        <div className="bg-ivory-surface border border-hairline rounded-lg p-10 text-center">
          <ShieldAlert className="w-10 h-10 text-plum mx-auto mb-3" />
          <h2 className="font-serif text-2xl text-violet mb-2">No matching certificate found</h2>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            Double-check the Certificate ID characters. Only administrator-issued certificates appear in this registry.
          </p>
        </div>
      )}

      {result && (
        <div className="bg-ivory-surface border border-hairline rounded-lg p-8 sm:p-12 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b border-hairline">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-plum mb-3">
                {result.status === 'issued' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Authentic · Verified Record</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-4 h-4" />
                    <span>Revoked Certificate</span>
                  </>
                )}
              </div>
              <p className="text-xs uppercase tracking-[0.14em] text-ink-subtle mb-1">
                {RECOGNITION_LABELS[result.recognitionType] || result.recognitionType}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-violet mb-2">
                {result.recipientName}
              </h2>
              <p className="text-sm text-ink-muted">
                Awarded for <strong className="text-ink">{result.eventTitle}</strong>
              </p>
              {result.citation && (
                <p className="text-sm text-ink-muted mt-3 italic leading-relaxed max-w-xl">
                  “{result.citation}”
                </p>
              )}
            </div>

            {qrDataUrl && (
              <div className="shrink-0 text-center">
                <img
                  src={qrDataUrl}
                  alt={`QR verification for ${result.certificateId}`}
                  className="w-32 h-32 border border-hairline rounded-md p-1.5 bg-white mx-auto"
                />
                <p className="font-mono text-[10px] text-ink-subtle mt-1.5">Scan to verify</p>
              </div>
            )}
          </div>

          <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle mb-1">
                Certificate ID
              </p>
              <p className="font-mono text-violet font-semibold tabular-nums">
                {result.certificateId}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle mb-1">
                Issued Date
              </p>
              <p className="text-ink tabular-nums">{result.issuedDate}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-ink-subtle mb-1">
                Issuing Authority
              </p>
              <p className="text-ink">{result.issuedByName || 'Western Music Club, SCC'}</p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-hairline flex flex-wrap gap-3 no-print">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            {safeUrl(result.certificateUrl) && (
              <a
                href={safeUrl(result.certificateUrl) ?? '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-ivory border border-hairline text-violet text-sm font-medium rounded-md hover:bg-ivory-warm"
              >
                <Award className="w-4 h-4" />
                Download Original File
              </a>
            )}
          </div>
        </div>
      )}

      {/* Recognition Categories Guide */}
      <div className="mt-16 pt-10 border-t border-hairline no-print">
        <h2 className="font-serif text-2xl text-violet mb-6">Recognition Categories</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-sm">
          {[
            ['Competition Participation', 'Verified entrants across Winter Music Festival and campus contests.'],
            ['Winners & Runners-Up', 'Finalist placements confirmed by the judging panel.'],
            ['Event Volunteers', 'Audio, stage, hospitality, and coordination support crews.'],
            ['Organising Committee', 'Student leads and coordinators delivering club seasons.'],
            ['Special Contributions', 'Alumni mentors, guest accompanists, and technical contributors.'],
            ['Club Membership', 'Approved active members recognised for annual participation.'],
          ].map(([title, desc]) => (
            <div key={title} className="pb-4 border-b border-hairline">
              <p className="font-serif text-lg text-violet mb-1">{title}</p>
              <p className="text-xs text-ink-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
