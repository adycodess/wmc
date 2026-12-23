import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, CheckCircle2, Copy, Printer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_UPI_VPA } from '../lib/firebase';
import { submitDonation, uploadMediaFile } from '../lib/firestoreService';
import { DONATION_AMOUNTS, DONATION_PURPOSES } from '../lib/seedData';
import type { DonationRecord, SiteContent } from '../lib/types';

export const DonatePage: React.FC<{ siteContent: SiteContent | null }> = ({ siteContent }) => {
  const { user, profile } = useAuth();
  const upiVpa = siteContent?.upiVpa || DEFAULT_UPI_VPA;

  const [selectedPreset, setSelectedPreset] = useState<number | 'custom'>(50);
  const [customAmount, setCustomAmount] = useState('150');
  const [donorName, setDonorName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || user?.phoneNumber || '');
  const [email, setEmail] = useState(profile?.email || user?.email || '');
  const [purpose, setPurpose] = useState(DONATION_PURPOSES[0]);
  const [transactionRef, setTransactionRef] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<DonationRecord | null>(null);

  const amountInr =
    selectedPreset === 'custom' ? Math.max(0, Number(customAmount) || 0) : selectedPreset;

  useEffect(() => {
    const validAmount = amountInr >= 10 ? amountInr : 10;
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(
      'Western Music Club SCC',
    )}&am=${validAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(purpose.slice(0, 40))}`;

    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: { dark: '#341B38', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [upiVpa, amountInr, purpose]);

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiVpa).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (amountInr < 10) {
      setError('Minimum donation amount is ₹10.');
      return;
    }
    if (!transactionRef.trim()) {
      setError('Please enter your UPI transaction reference / UTR number so we can verify payment.');
      return;
    }
    setBusy(true);
    try {
      let screenshotUrl = '';
      if (proofFile) {
        try {
          screenshotUrl = await uploadMediaFile(proofFile, 'payment-proofs');
        } catch {
          // Proceed with UTR verification if storage upload unavailable
        }
      }
      const saved = await submitDonation({
        donorUid: user?.uid,
        donorName: donorName || 'Anonymous Supporter',
        phone,
        email,
        amountInr,
        purpose,
        paymentMethod: 'upi_qr',
        upiVpa,
        transactionRef,
        screenshotUrl,
      });
      setReceipt(saved);
    } catch {
      setError('Could not record your contribution right now. Please verify details and try again.');
    } finally {
      setBusy(false);
    }
  };

  if (receipt) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-16 reveal-in">
        <div className="bg-ivory-surface border border-hairline rounded-lg p-8 sm:p-10 text-center">
          <CheckCircle2 className="w-11 h-11 text-plum mx-auto mb-4" />
          <p className="text-xs uppercase tracking-[0.14em] text-ink-subtle mb-1">
            Acknowledgement · Pending Verification
          </p>
          <h1 className="font-serif text-3xl text-violet mb-3">Thank you for supporting the club</h1>
          <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed mb-6">
            Your contribution of{' '}
            <strong className="text-violet tabular-nums">₹{receipt.amountInr}</strong> is logged and stays marked as{' '}
            <strong className="text-ink">Pending Verification</strong> until our treasurer confirms the UPI reference.
          </p>

          <div className="text-left border-t border-b border-hairline py-5 space-y-2.5 text-sm mb-6">
            <div className="flex justify-between gap-4">
              <span className="text-ink-subtle">Acknowledgement ID</span>
              <span className="font-mono text-violet font-medium tabular-nums">
                {receipt.receiptNumber}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-subtle">Donor</span>
              <span className="text-ink">{receipt.donorName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-subtle">Purpose</span>
              <span className="text-ink text-right">{receipt.purpose}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-subtle">Transaction Ref (UTR)</span>
              <span className="font-mono text-ink tabular-nums">{receipt.transactionRef}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-subtle">Status</span>
              <span className="text-plum font-medium">Pending Verification</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 no-print">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={() => {
                setReceipt(null);
                setTransactionRef('');
                setProofFile(null);
              }}
              className="px-5 py-2.5 bg-ivory border border-hairline text-violet text-sm font-medium rounded-md hover:bg-ivory-warm cursor-pointer"
            >
              Make another contribution
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 lg:py-20 reveal-in">
      <div className="max-w-2xl mb-12">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-plum mb-2">
          Community Support
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-violet mb-4">
          Donate to Western Music Club
        </h1>
        <p className="text-base text-ink-muted leading-relaxed">
          Every contribution — starting at <span className="font-semibold text-violet tabular-nums">₹10</span> — directly sustains club instruments, cables, microphones, workshops, the Winter Music Festival, and student-run initiatives at Scottish Church College.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* UPI QR Panel */}
        <div className="lg:col-span-5 bg-violet-deep text-ivory rounded-lg p-8 text-center">
          <p className="text-xs uppercase tracking-[0.14em] text-champagne/80 mb-2">
            Pay with any UPI App
          </p>
          <p className="font-serif text-3xl text-champagne tabular-nums mb-5">
            ₹{amountInr >= 10 ? amountInr : 10}
          </p>
          {qrDataUrl && (
            <div className="inline-block bg-white p-3 rounded-lg mb-5">
              <img src={qrDataUrl} alt="UPI Payment QR Code" className="w-48 h-48" />
            </div>
          )}
          <div className="flex items-center justify-center gap-2 bg-violet-night/60 border border-hairline-light rounded-md px-4 py-2.5 text-sm font-mono text-champagne">
            <span className="truncate">{upiVpa}</span>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="p-1 hover:text-ivory transition-colors cursor-pointer shrink-0"
              aria-label="Copy UPI ID"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-ivory/65 mt-4 leading-relaxed">
            Scan using GPay, PhonePe, Paytm, or BHIM, then submit your UTR reference so the club treasurer can verify and issue confirmation.
          </p>
        </div>

        {/* Contribution Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-ivory-surface border border-hairline rounded-lg p-8 sm:p-10 space-y-6"
        >
          {error && (
            <p className="text-xs text-plum bg-plum/10 border border-plum/30 rounded-md p-3">
              {error}
            </p>
          )}

          <div>
            <label className="block text-xs font-medium text-ink mb-2">
              Select Amount (Minimum ₹10)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {DONATION_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSelectedPreset(amt)}
                  className={`py-2.5 text-sm font-medium rounded-md border transition-colors tabular-nums cursor-pointer ${
                    selectedPreset === amt
                      ? 'bg-violet text-ivory border-violet'
                      : 'bg-ivory border-hairline text-violet hover:bg-ivory-warm'
                  }`}
                >
                  ₹{amt}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelectedPreset('custom')}
                className={`py-2.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  selectedPreset === 'custom'
                    ? 'bg-violet text-ivory border-violet'
                    : 'bg-ivory border-hairline text-violet hover:bg-ivory-warm'
                }`}
              >
                Custom
              </button>
            </div>
            {selectedPreset === 'custom' && (
              <div className="mt-3">
                <input
                  type="number"
                  min={10}
                  step={1}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Enter amount (min ₹10)"
                  className="w-full sm:w-52 px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm tabular-nums"
                  required
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Donor Name (optional)
              </label>
              <input
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Leave blank to remain anonymous"
                className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">Purpose</label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
              >
                {DONATION_PURPOSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Email (for receipt updates, optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Phone (optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              UPI Transaction Reference / UTR Number
            </label>
            <input
              required
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g., 435891023847"
              className="w-full px-3.5 py-2.5 bg-ivory border border-hairline rounded-md font-mono text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Payment Screenshot (optional, PNG/JPG)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-ink-muted file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-ivory-warm file:text-violet cursor-pointer"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full sm:w-auto px-7 py-3 bg-violet text-ivory text-sm font-semibold rounded-md hover:bg-violet-deep transition-colors disabled:opacity-60 cursor-pointer"
          >
            {busy ? 'Submitting...' : `Submit ₹${amountInr >= 10 ? amountInr : 10} for Verification`}
          </button>

          <p className="text-[11px] text-ink-subtle leading-relaxed">
            Transparency note: Submissions are never marked paid automatically. Our club treasurer verifies every UPI reference before confirming a donation.
          </p>
        </form>
      </div>
    </div>
  );
};
