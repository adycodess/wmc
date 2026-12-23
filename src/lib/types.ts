import type { Timestamp } from 'firebase/firestore';

export type AdminRole = 'super_admin' | 'event_admin' | 'content_editor';

export type EventCategory =
  | 'competition'
  | 'audition'
  | 'workshop'
  | 'farewell'
  | 'collaboration'
  | 'other';

export type SourceDatabase =
  | 'vocal_auditions_2026'
  | 'band_auditions_2026'
  | 'farewell_final_encore_2026';

export type AuditionStatus =
  | 'submitted'
  | 'under_review'
  | 'shortlisted'
  | 'selected'
  | 'waitlisted'
  | 'declined';

export type MatchStatus =
  | 'auto_matched'
  | 'needs_review'
  | 'unlinked'
  | 'admin_verified';

export type RecognitionType =
  | 'participation'
  | 'winner'
  | 'runner_up'
  | 'volunteer'
  | 'organising_committee'
  | 'special_contribution'
  | 'membership';

export type DonationStatus =
  | 'pending_verification'
  | 'verified'
  | 'failed'
  | 'rejected';

export interface UserProfile {
  uid: string;
  fullName: string;
  email?: string;
  phone?: string;
  normalizedPhone?: string;
  phoneVerified: boolean;
  college?: string;
  department?: string;
  yearSemester?: string;
  instrument?: string;
  genres?: string;
  bio?: string;
  photoUrl?: string;
  publicDirectoryOptIn: boolean;
  status: 'active' | 'alumni' | 'pending';
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface PublicMember {
  uid: string;
  fullName: string;
  college?: string;
  department?: string;
  yearSemester?: string;
  roleLabel?: string;
  instrument?: string;
  genres?: string;
  eventsCount?: number;
  photoUrl?: string;
  updatedAt?: Timestamp | Date | null;
}

export interface AdminUser {
  uid: string;
  email?: string;
  name?: string;
  role: AdminRole;
  createdBy: string;
  createdAt?: Timestamp | Date | null;
}

export interface ClubEvent {
  id: string;
  title: string;
  category: EventCategory;
  year: number;
  dateLabel?: string;
  venue?: string;
  collaboration?: string;
  shortSummary?: string;
  description?: string;
  coverImage?: string;
  galleryUrls?: string[];
  videoUrls?: string[];
  highlights?: string[];
  results?: string[];
  sourceSystem?: string;
  registrationOpen: boolean;
  published: boolean;
  featured: boolean;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface ParticipantRecord {
  id?: string;
  fullName: string;
  normalizedPhone?: string;
  phone?: string;
  email?: string;
  college?: string;
  department?: string;
  normalizedDepartment?: string;
  yearSemester?: string;
  normalizedSemester?: string;
  sourceDatabases: string[];
  linkedUserId?: string;
  matchStatus: 'verified' | 'auto_matched' | 'needs_review' | 'merged';
  duplicateFlagReason?: string;
  mergedIntoId?: string;
  totalEvents: number;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface AuditionSubmission {
  id?: string;
  sourceDatabase: 'vocal_auditions_2026' | 'band_auditions_2026' | 'live_portal';
  sourceRecordId?: string;
  originalTimestamp?: string;
  track: 'vocal' | 'band';
  userId?: string;
  participantId?: string;
  fullName: string;
  normalizedPhone?: string;
  phone?: string;
  email?: string;
  department?: string;
  normalizedDepartment?: string;
  yearSemester?: string;
  normalizedSemester?: string;
  // Vocal Audition specific fields (all 21 exact source fields preserved)
  auditionMode?: string;
  preferredDate?: string;
  preferredTime?: string;
  preferredTimeReadable?: string;
  customPreferredTime?: string;
  slotRequestType?: string;
  needsBackingTrack?: string;
  backingTrackDetails?: string;
  song?: string;
  preferredGenre?: string;
  vocalRange?: string;
  performedBefore?: string;
  previousExperience?: string;
  anythingElse?: string;
  statusNote?: string;
  reviews?: string;
  auditionResult?: string;
  // Band Audition specific fields (all 14 exact source fields preserved)
  instrument?: string;
  otherInstruments?: string;
  yearsOfExperience?: string;
  videoLink?: string;
  finalSelection?: string;
  // Duplicate tracking & review state
  isDuplicate?: boolean;
  duplicateOfRef?: string;
  status: AuditionStatus;
  matchStatus: MatchStatus;
  reviewerNotes?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface FarewellContribution {
  id?: string;
  sourceDatabase: 'farewell_final_encore_2026';
  sourceRecordId?: string;
  originalTimestamp?: string;
  eventTitle?: string;
  linkedUserId?: string;
  participantId?: string;
  fullName: string;
  normalizedPhone?: string;
  phone?: string;
  amountInr: number;
  upiId?: string;
  paidToUpi?: string;
  receiptId?: string;
  screenshotUrl?: string;
  checked?: boolean;
  isDuplicate?: boolean;
  duplicateOfRef?: string;
  status: 'pending_verification' | 'verified' | 'flagged';
  matchStatus: MatchStatus;
  adminNotes?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface WinterFestivalRegistration {
  id?: string;
  registrationId: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  normalizedPhone?: string;
  college: string;
  department?: string;
  singingCategory: string;
  genre?: string;
  competitionDetails?: string;
  videoUrl: string;
  videoFileName?: string;
  videoMimeType?: string;
  videoSizeBytes?: number;
  status:
    | 'submitted'
    | 'under_review'
    | 'shortlisted'
    | 'finalist'
    | 'winner'
    | 'runner_up'
    | 'declined';
  reviewerNotes?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface CertificateRecord {
  certificateId: string;
  recipientName: string;
  eventTitle: string;
  eventId?: string;
  recognitionType: RecognitionType;
  issuedDate: string;
  issuedByName?: string;
  citation?: string;
  certificateUrl?: string;
  linkedUserId?: string;
  status: 'issued' | 'revoked';
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface DonationRecord {
  id?: string;
  donorUid?: string;
  donorName?: string;
  phone?: string;
  email?: string;
  amountInr: number;
  purpose: string;
  paymentMethod: 'upi_qr' | 'gateway';
  upiVpa?: string;
  transactionRef?: string;
  receiptNumber?: string;
  screenshotUrl?: string;
  status: DonationStatus;
  verifiedBy?: string;
  adminNotes?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface ImportBatch {
  id?: string;
  sourceDatabase: SourceDatabase;
  fileName: string;
  totalRows: number;
  importedCount: number;
  skippedDuplicates: number;
  excludedCount?: number;
  duplicateCount?: number;
  missingFieldsCount?: number;
  preservedLinksCount?: number;
  flaggedForReview: number;
  importedByUid: string;
  importedByEmail?: string;
  createdAt?: Timestamp | Date | null;
}

export interface ContactMessage {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt?: Timestamp | Date | null;
}

export interface AuditLog {
  id?: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetCollection?: string;
  targetId?: string;
  summary: string;
  createdAt?: Timestamp | Date | null;
}

export interface SiteContent {
  key: string;
  heroAnnouncement?: string;
  auditionStatus?: string;
  upiVpa?: string;
  contactEmail?: string;
  instagramHandle?: string;
  updatedAt?: Timestamp | Date | null;
}

export type PageRoute =
  | 'home'
  | 'about'
  | 'auditions'
  | 'events'
  | 'december-event'
  | 'winter-festival'
  | 'past-events'
  | 'members'
  | 'certificates'
  | 'donate'
  | 'contact'
  | 'profile'
  | 'admin';

export const EXCLUDED_NAMES = ['ady', 'rishav', 'supriyo chakraborty'] as const;

export const LEGACY_COLUMN_SCHEMAS: Record<
  SourceDatabase,
  {
    label: string;
    sourceApp: string;
    description: string;
    fields: { key: string; label: string; aliases: string[]; required?: boolean }[];
  }
> = {
  vocal_auditions_2026: {
    label: 'Vocal Auditions Database',
    sourceApp: 'westernmusicclubbandauditions.netlify.app',
    description:
      'Preserves all 21 original fields including Status Note, Slot Request Type, Readable & Custom Preferred Time, Backing Track, and internal Reviews.',
    fields: [
      { key: 'originalTimestamp', label: 'Timestamp', aliases: ['timestamp', 'submitted at', 'date', 'created at'] },
      { key: 'fullName', label: 'Full Name', aliases: ['full name', 'name', 'participant name'], required: true },
      { key: 'department', label: 'Department', aliases: ['department', 'dept', 'course', 'stream'] },
      { key: 'yearSemester', label: 'Year/Semester', aliases: ['year/semester', 'semester', 'year'] },
      { key: 'email', label: 'Email', aliases: ['email', 'email address'] },
      { key: 'phone', label: 'Phone Number', aliases: ['phone number', 'phone', 'mobile', 'contact', 'whatsapp'], required: true },
      { key: 'auditionMode', label: 'Audition Mode', aliases: ['audition mode', 'mode'] },
      { key: 'preferredDate', label: 'Preferred Date', aliases: ['preferred date', 'slot date'] },
      { key: 'preferredTime', label: 'Preferred Time', aliases: ['preferred time'] },
      { key: 'song', label: 'Song', aliases: ['song', 'song choice', 'song name'] },
      { key: 'preferredGenre', label: 'Preferred Genre', aliases: ['preferred genre', 'genre'] },
      { key: 'vocalRange', label: 'Vocal Range', aliases: ['vocal range', 'range'] },
      { key: 'performedBefore', label: 'Performed Before', aliases: ['performed before'] },
      { key: 'previousExperience', label: 'Previous Experience', aliases: ['previous experience', 'experience'] },
      { key: 'anythingElse', label: 'Anything Else', aliases: ['anything else', 'notes', 'remarks'] },
      { key: 'statusNote', label: 'Status Note', aliases: ['status note', 'status_note'] },
      { key: 'slotRequestType', label: 'Slot Request Type', aliases: ['slot request type', 'request type'] },
      { key: 'preferredTimeReadable', label: 'Preferred Time (Readable)', aliases: ['preferred time (readable)', 'readable time', 'time slot'] },
      { key: 'customPreferredTime', label: 'Custom Preferred Time', aliases: ['custom preferred time', 'custom time'] },
      { key: 'needsBackingTrack', label: 'Needs Backing Track', aliases: ['needs backing track', 'backing track'] },
      { key: 'reviews', label: 'Reviews', aliases: ['reviews', 'review', 'internal review', 'panel comments'] },
      { key: 'videoLink', label: 'Video / Performance Link', aliases: ['video link', 'video', 'performance link', 'link'] },
    ],
  },
  band_auditions_2026: {
    label: 'Band Auditions Database',
    sourceApp: 'westernmusicclubbandauditions.netlify.app',
    description:
      'Preserves all 14 original instrumentalist fields. Repeated submissions are flagged and preserved with original timestamps.',
    fields: [
      { key: 'originalTimestamp', label: 'Timestamp', aliases: ['timestamp', 'submitted at', 'date', 'created at'] },
      { key: 'fullName', label: 'Full Name', aliases: ['full name', 'name', 'participant name'], required: true },
      { key: 'department', label: 'Department', aliases: ['department', 'dept', 'college', 'course'] },
      { key: 'yearSemester', label: 'Year/Semester', aliases: ['year/semester', 'semester', 'year'] },
      { key: 'email', label: 'Email', aliases: ['email', 'email address'] },
      { key: 'phone', label: 'Phone Number', aliases: ['phone number', 'phone', 'mobile', 'contact', 'whatsapp'], required: true },
      { key: 'instrument', label: 'Instrument', aliases: ['instrument', 'primary instrument'] },
      { key: 'yearsOfExperience', label: 'Years of Experience', aliases: ['years of experience', 'experience years'] },
      { key: 'videoLink', label: 'Video Link', aliases: ['video link', 'audition video', 'youtube link', 'drive link'] },
      { key: 'performedBefore', label: 'Performed With Band Before', aliases: ['performed with band before', 'performed before'] },
      { key: 'previousExperience', label: 'Previous Experience', aliases: ['previous experience', 'experience'] },
      { key: 'preferredGenre', label: 'Preferred Genre', aliases: ['preferred genre', 'genre'] },
      { key: 'otherInstruments', label: 'Other Instruments', aliases: ['other instruments', 'secondary instrument'] },
      { key: 'anythingElse', label: 'Anything Else', aliases: ['anything else', 'notes', 'remarks'] },
    ],
  },
  farewell_final_encore_2026: {
    label: 'Farewell Contributions Database',
    sourceApp: 'eventcontributions.netlify.app',
    description:
      'Preserves all 9 exact fields including Receipt ID, UPI ID, Payment Screenshot, Status, and Checked status.',
    fields: [
      { key: 'originalTimestamp', label: 'Timestamp', aliases: ['timestamp', 'submitted at', 'date', 'created at'] },
      { key: 'receiptId', label: 'Receipt ID', aliases: ['receipt id', 'receipt', 'receipt_id'] },
      { key: 'fullName', label: 'Name', aliases: ['name', 'full name', 'guest name', 'participant name'], required: true },
      { key: 'phone', label: 'Phone', aliases: ['phone', 'phone number', 'mobile', 'contact'], required: true },
      { key: 'amountInr', label: 'Amount', aliases: ['amount', 'amount (inr)', 'contribution', 'fee'] },
      { key: 'upiId', label: 'UPI ID', aliases: ['upi id', 'upi', 'paid to', 'vpa'] },
      { key: 'screenshotUrl', label: 'Payment Screenshot', aliases: ['payment screenshot', 'screenshot', 'screenshot url', 'proof'] },
      { key: 'status', label: 'Status', aliases: ['status', 'payment status', 'verification'] },
      { key: 'checked', label: 'Checked', aliases: ['checked', 'verified check', 'is checked'] },
    ],
  },
};
