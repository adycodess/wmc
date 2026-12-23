import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { listPublicMembers } from '../lib/firestoreService';
import type { PageRoute, PublicMember } from '../lib/types';

export const MembersPage: React.FC<{ onNavigate: (route: PageRoute) => void }> = ({
  onNavigate,
}) => {
  const { user, isAdmin, openAuthModal } = useAuth();
  const [members, setMembers] = useState<PublicMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [queryText, setQueryText] = useState('');

  useEffect(() => {
    void (async () => {
      const data = await listPublicMembers();
      setMembers(data);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      [m.fullName, m.department, m.instrument, m.genres, m.college]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [members, queryText]);

  return (
    <div className="bg-ivory">
      <section className="relative overflow-hidden violet-dusk-gradient text-ivory">
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-28 staff-lines-dark pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-champagne/85 mb-3">
            Community &amp; Records
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-ivory mb-4">
            Participant Profiles
          </h1>
          <p className="text-sm sm:text-base text-ivory/80 max-w-2xl leading-relaxed">
            Every eligible vocalist, instrumentalist, and Farewell contributor already has a unified profile keyed by mobile number. Phone numbers, emails, and internal reviews remain strictly private.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 space-y-12">
        {/* Two Clear Action Panels (Zero Empty Boxes) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-ivory-surface border border-hairline rounded-lg p-8 flex flex-col justify-between gap-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-plum mb-2">
                For Participants
              </p>
              <h2 className="font-serif text-2xl text-violet mb-2">
                Access your pre-created profile
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Sign in with your mobile number via OTP to automatically link with your Vocal Audition, Band Audition, and Farewell contribution records.
              </p>
            </div>
            <div>
              <button
                onClick={() => (user ? onNavigate('profile') : openAuthModal())}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-violet text-ivory text-sm font-medium rounded-md hover:bg-violet-deep cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{user ? 'Open My Profile' : 'Sign In with Phone OTP'}</span>
              </button>
            </div>
          </div>

          <div className="bg-ivory-warm/60 border border-hairline rounded-lg p-8 flex flex-col justify-between gap-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-plum mb-2">
                For Club Administrators
              </p>
              <h2 className="font-serif text-2xl text-violet mb-2">
                Unified Participant Directory
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Review all unified profiles across the three supplied databases, resolve flagged conflicts, inspect complete histories, and export records.
              </p>
            </div>
            <div>
              <button
                onClick={() => (isAdmin ? onNavigate('admin') : openAuthModal())}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-plum text-ivory text-sm font-medium rounded-md hover:bg-violet cursor-pointer"
              >
                <span>{isAdmin ? 'Open Admin Directory' : 'Admin Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Public Opt-In Roster */}
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-hairline">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-plum mb-1">
                Public Opt-In Roster
              </p>
              <h2 className="font-serif text-3xl text-violet">Featured Club Members</h2>
            </div>
            {members.length > 0 && (
              <div className="relative w-full lg:w-80">
                <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search name, instrument, genre..."
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-ivory-surface border border-hairline rounded-md text-sm"
                />
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-ink-muted">Loading public roster...</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 px-6 bg-ivory-surface border border-hairline rounded-lg text-center space-y-2">
              <p className="font-serif text-2xl text-violet">
                Privacy by default
              </p>
              <p className="text-sm text-ink-muted max-w-lg mx-auto leading-relaxed">
                Imported participants appear on this public page only after signing in and enabling directory visibility in their own profile. Personal phone numbers and emails are never published here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((m) => (
                <div
                  key={m.uid}
                  className="bg-ivory-surface border border-hairline rounded-lg p-6 flex items-start gap-4"
                >
                  <div className="w-12 h-12 rounded-full violet-dusk-gradient text-champagne font-serif text-lg flex items-center justify-center shrink-0">
                    {m.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif text-xl text-violet truncate">{m.fullName}</h3>
                    <p className="text-xs text-ink-subtle mt-0.5 truncate">
                      {[m.department, m.yearSemester].filter(Boolean).join(' · ') ||
                        m.college ||
                        'Scottish Church College'}
                    </p>
                    {(m.instrument || m.genres) && (
                      <p className="text-xs text-plum mt-2">
                        {[m.instrument, m.genres].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
