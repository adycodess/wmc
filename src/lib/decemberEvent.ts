import { CLUB_CONTACT_EMAIL } from './firebase';
import { safeUrl } from './utils';

export const DEC_EVENT_TIMEZONE = 'Asia/Kolkata';
export const DEC_EVENT_OPENS_ISO = '2026-12-24T19:00:00+05:30';
export const DEC_EVENT_CLOSES_ISO = '2026-12-29T12:00:00+05:30';

export const DEC_EVENT_OPENS_MS = Date.parse(DEC_EVENT_OPENS_ISO);
export const DEC_EVENT_CLOSES_MS = Date.parse(DEC_EVENT_CLOSES_ISO);

/**
 * Returns true only when a value is non-empty and does not contain
 * unreplaced bracketed placeholders or TBD-style markers.
 */
export function hasVerifiedValue(value?: string | null): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/\[[^\]]*\]/.test(trimmed)) return false;
  if (/^(tbd|tba|n\/a|pending|none|null|undefined)$/i.test(trimmed)) return false;
  return true;
}

/**
 * Returns a safe absolute HTTP/HTTPS URL only when a real verified link exists.
 */
export function getVerifiedSubmissionUrl(url?: string | null): string | null {
  if (!hasVerifiedValue(url)) return null;
  const safe = safeUrl(url);
  if (!safe || safe.startsWith('/')) return null;
  return safe;
}

/**
 * Formats an ISO timestamp deterministically in Asia/Kolkata (IST),
 * independent of the visitor's device timezone.
 */
export function formatIstDateTime(iso: string, opts?: { includeNoonLabel?: boolean }): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const formatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: DEC_EVENT_TIMEZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  const dayPeriod = (map.dayPeriod ?? '').toUpperCase();
  const isNoon = map.hour === '12' && map.minute === '00' && dayPeriod === 'PM';
  const timeText =
    opts?.includeNoonLabel && isNoon
      ? `${map.hour}:${map.minute} ${dayPeriod} (noon)`
      : `${map.hour}:${map.minute} ${dayPeriod}`;
  return `${map.day} ${map.month} ${map.year}, ${timeText} IST`;
}

export function formatIstShortDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const formatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: DEC_EVENT_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  const dayPeriod = (map.dayPeriod ?? '').toUpperCase();
  return `${map.day} ${map.month} ${map.year}, ${map.hour}:${map.minute} ${dayPeriod} IST`;
}

export interface EventFaqItem {
  question: string;
  answer: string;
}

export interface DecemberEventConfig {
  eventName: string;
  collaborationLabel: string;
  collaborationTagline: string;
  opensIso: string;
  closesIso: string;
  submissionFormUrl: string;
  wmcLogoUrl: string;
  emcLogoUrl: string;
  themeDetails: string;
  formatDetails: string;
  categories: string[];
  eligibility: string;
  entryFee: string;
  submissionRules: {
    fileFormat: string;
    minDuration: string;
    maxDuration: string;
    maxFileSize: string;
    fileNaming: string;
    backingTrack: string;
    originality: string;
    disqualification: string;
  };
  resultAnnouncementDate: string;
  judgingCriteria: string;
  judges: string[];
  prizes: string;
  certificates: string;
  wmcContact: {
    email: string;
    address: string;
    representativeNames: string;
    phone: string;
  };
  emcContact: {
    representativeNames: string;
    email: string;
    phone: string;
    socialHandle: string;
  };
}

/**
 * Centralized configuration for the December 2026 WMC x EMC event.
 * Empty fields represent details not yet provided and are automatically
 * omitted from the public website until real values are supplied.
 */
export const DECEMBER_EVENT_CONFIG: DecemberEventConfig = {
  eventName: '',
  collaborationLabel: 'Western Music Club × Eastern Music Club',
  collaborationTagline: 'In collaboration with Eastern Music Club',
  opensIso: DEC_EVENT_OPENS_ISO,
  closesIso: DEC_EVENT_CLOSES_ISO,
  submissionFormUrl: '',
  wmcLogoUrl: '',
  emcLogoUrl: '',
  themeDetails: '',
  formatDetails: '',
  categories: [],
  eligibility: '',
  entryFee: '',
  submissionRules: {
    fileFormat: '',
    minDuration: '',
    maxDuration: '',
    maxFileSize: '',
    fileNaming: '',
    backingTrack: '',
    originality: '',
    disqualification: '',
  },
  resultAnnouncementDate: '',
  judgingCriteria: '',
  judges: [],
  prizes: '',
  certificates: '',
  wmcContact: {
    email: CLUB_CONTACT_EMAIL,
    address: 'Scottish Church College, 1 & 3 Urquhart Square, Kolkata 700006',
    representativeNames: '',
    phone: '',
  },
  emcContact: {
    representativeNames: '',
    email: '',
    phone: '',
    socialHandle: '',
  },
};

export function getDisplayEventTitle(config: DecemberEventConfig = DECEMBER_EVENT_CONFIG): string {
  return hasVerifiedValue(config.eventName)
    ? config.eventName.trim()
    : 'December 2026 Collaboration Event';
}

export type EventSubmissionPhase = 'before' | 'open' | 'closed';

export interface EventCountdown {
  phase: EventSubmissionPhase;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
  heading: string;
  shortBadge: string;
  statusNote: string;
  phaseAnnouncement: string;
  canSubmit: boolean;
}

export function getEventCountdown(
  nowMs: number,
  opensIso: string = DEC_EVENT_OPENS_ISO,
  closesIso: string = DEC_EVENT_CLOSES_ISO,
): EventCountdown {
  const openMs = Date.parse(opensIso);
  const closeMs = Date.parse(closesIso);
  const opensFormatted = formatIstDateTime(opensIso);
  const closesFormatted = formatIstDateTime(closesIso, { includeNoonLabel: true });

  if (nowMs < openMs) {
    const diffMs = Math.max(0, openMs - nowMs);
    const totalSeconds = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return {
      phase: 'before',
      days,
      hours,
      minutes,
      seconds,
      totalSeconds,
      heading: 'Opens in',
      shortBadge: 'Opens 24 Dec',
      statusNote: `Submissions have not opened yet. The submission window opens on ${opensFormatted}.`,
      phaseAnnouncement: `Submissions have not opened yet. Opens on ${opensFormatted}.`,
      canSubmit: false,
    };
  }

  if (nowMs < closeMs) {
    const diffMs = Math.max(0, closeMs - nowMs);
    const totalSeconds = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return {
      phase: 'open',
      days,
      hours,
      minutes,
      seconds,
      totalSeconds,
      heading: 'Submissions close in',
      shortBadge: 'Open Now',
      statusNote: `Submissions are open until ${closesFormatted}.`,
      phaseAnnouncement: `Submissions are now open until ${closesFormatted}.`,
      canSubmit: true,
    };
  }

  return {
    phase: 'closed',
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalSeconds: 0,
    heading: 'Submissions closed',
    shortBadge: 'Closed',
    statusNote: `Submissions closed on ${closesFormatted}.`,
    phaseAnnouncement: `Submissions closed on ${closesFormatted}.`,
    canSubmit: false,
  };
}
