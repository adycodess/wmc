import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  auth,
  CLUB_CONTACT_EMAIL,
  db,
  DEFAULT_UPI_VPA,
  handleFirestoreError,
  OperationType,
  storage,
} from './firebase';
import { CATALOG_EVENTS } from './seedData';
import { buildPrepopulatedBundle, type PrepopulatedDatasetBundle } from './suppliedDatasets';
import type {
  AdminRole,
  AdminUser,
  AuditionSubmission,
  AuditLog,
  CertificateRecord,
  ClubEvent,
  ContactMessage,
  DonationRecord,
  FarewellContribution,
  ImportBatch,
  ParticipantRecord,
  PublicMember,
  SiteContent,
  SourceDatabase,
  UserProfile,
  WinterFestivalRegistration,
} from './types';
import {
  areNamesSimilar,
  generateCertificateId,
  generateReceiptNumber,
  generateRegistrationId,
  isExcludedName,
  normalizeDepartment,
  normalizePhoneNumber,
  normalizeSemester,
  safeUrl,
  sanitizeDocId,
} from './utils';

// ---------- Storage Upload Helper ----------
export async function uploadMediaFile(
  file: File,
  folder: 'winter-videos' | 'payment-proofs' | 'certificates' | 'profiles' | 'events',
  onProgress?: (pct: number) => void,
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  const path = `${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, path);
  const task = uploadBytesResumable(storageRef, file);

  return new Promise<string>((resolve, reject) => {
    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => reject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      },
    );
  });
}

// ---------- Audit Logging ----------
export async function logAuditAction(
  action: string,
  summary: string,
  targetCollection?: string,
  targetId?: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await addDoc(collection(db, 'auditLogs'), {
      actorUid: user.uid,
      actorEmail: user.email ?? '',
      action: action.slice(0, 120),
      targetCollection: targetCollection?.slice(0, 80) ?? '',
      targetId: targetId?.slice(0, 128) ?? '',
      summary: summary.slice(0, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write skipped:', error);
  }
}

// ---------- Site Content ----------
export async function getSiteContent(): Promise<SiteContent> {
  try {
    const snap = await getDoc(doc(db, 'siteContent', 'main'));
    if (snap.exists()) {
      return snap.data() as SiteContent;
    }
  } catch (error) {
    console.warn('Site content fallback used:', error);
  }
  return {
    key: 'main',
    heroAnnouncement: 'Winter Music Festival 2026 registrations are open',
    auditionStatus: 'Vocal & Band Auditions 2026 archived — watch this space for next cycle',
    upiVpa: DEFAULT_UPI_VPA,
    contactEmail: CLUB_CONTACT_EMAIL,
    instagramHandle: '@wmc.scc',
  };
}

export async function saveSiteContent(data: Partial<SiteContent>): Promise<void> {
  const path = 'siteContent';
  try {
    await setDoc(
      doc(db, path, 'main'),
      {
        key: 'main',
        heroAnnouncement: (data.heroAnnouncement ?? '').slice(0, 240),
        auditionStatus: (data.auditionStatus ?? '').slice(0, 240),
        upiVpa: (data.upiVpa ?? DEFAULT_UPI_VPA).slice(0, 80),
        contactEmail: (data.contactEmail ?? CLUB_CONTACT_EMAIL).slice(0, 180),
        instagramHandle: (data.instagramHandle ?? '@wmc.scc').slice(0, 80),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await logAuditAction('update_site_content', 'Updated global site announcements and contact config.', 'siteContent', 'main');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Events ----------
export async function listEvents(includeDrafts = false): Promise<ClubEvent[]> {
  try {
    const q = includeDrafts
      ? query(collection(db, 'events'), orderBy('year', 'desc'), limit(100))
      : query(collection(db, 'events'), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) {
      return CATALOG_EVENTS;
    }
    const dbEvents = snap.docs.map((d) => d.data() as ClubEvent);
    // Merge catalog defaults only for missing canonical IDs so public view stays complete
    const seen = new Set(dbEvents.map((e) => e.id));
    const merged = [...dbEvents];
    for (const def of CATALOG_EVENTS) {
      if (!seen.has(def.id) && (includeDrafts || def.published)) {
        merged.push(def);
      }
    }
    return merged.sort((a, b) => b.year - a.year || Number(b.featured) - Number(a.featured));
  } catch {
    return CATALOG_EVENTS;
  }
}

export async function seedCatalogEvents(): Promise<number> {
  let count = 0;
  for (const evt of CATALOG_EVENTS) {
    try {
      const refDoc = doc(db, 'events', evt.id);
      const existing = await getDoc(refDoc);
      if (!existing.exists()) {
        await setDoc(refDoc, {
          ...evt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count += 1;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `events/${evt.id}`);
    }
  }
  if (count > 0) {
    await logAuditAction('seed_catalog_events', `Initialized ${count} canonical club events in Firestore.`, 'events');
  }
  return count;
}

export async function saveClubEvent(event: Omit<ClubEvent, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const safeId = sanitizeDocId(event.id || event.title.toLowerCase().replace(/\s+/g, '-'));
  const path = `events/${safeId}`;
  try {
    const docRef = doc(db, 'events', safeId);
    const existing = await getDoc(docRef);
    const payload: Record<string, unknown> = {
      id: safeId,
      title: event.title.trim().slice(0, 160),
      category: event.category,
      year: Number(event.year) || 2026,
      dateLabel: (event.dateLabel ?? '').slice(0, 80),
      venue: (event.venue ?? '').slice(0, 160),
      collaboration: (event.collaboration ?? '').slice(0, 160),
      shortSummary: (event.shortSummary ?? '').slice(0, 360),
      description: (event.description ?? '').slice(0, 4000),
      coverImage: (event.coverImage ?? '').slice(0, 600),
      galleryUrls: (event.galleryUrls ?? []).slice(0, 12),
      videoUrls: (event.videoUrls ?? []).slice(0, 10),
      highlights: (event.highlights ?? []).slice(0, 12),
      results: (event.results ?? []).slice(0, 12),
      sourceSystem: (event.sourceSystem ?? 'Live Portal').slice(0, 80),
      registrationOpen: Boolean(event.registrationOpen),
      published: Boolean(event.published),
      featured: Boolean(event.featured),
      updatedAt: serverTimestamp(),
    };
    if (!existing.exists() || isNew) {
      payload.createdAt = existing.exists() ? existing.data().createdAt : serverTimestamp();
      await setDoc(docRef, payload);
    } else {
      payload.createdAt = existing.data().createdAt;
      await setDoc(docRef, payload);
    }
    await logAuditAction(
      existing.exists() ? 'update_event' : 'create_event',
      `${existing.exists() ? 'Updated' : 'Created'} event "${event.title}"`,
      'events',
      safeId,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteClubEvent(eventId: string): Promise<void> {
  const path = `events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'events', eventId));
    await logAuditAction('delete_event', `Deleted event ${eventId}`, 'events', eventId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- User Profiles & Public Directory ----------
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function saveUserProfile(
  uid: string,
  profile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt' | 'status'> & { status?: UserProfile['status'] },
  isPhoneAuthUser: boolean,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const refDoc = doc(db, 'users', uid);
    const existing = await getDoc(refDoc);
    const normalizedPhone = normalizePhoneNumber(profile.phone);
    const phoneVerified = existing.exists()
      ? Boolean(existing.data().phoneVerified) || isPhoneAuthUser
      : isPhoneAuthUser;

    const payload = {
      uid,
      fullName: profile.fullName.trim().slice(0, 120) || 'Club Member',
      email: (profile.email ?? '').trim().slice(0, 180),
      phone: (profile.phone ?? '').trim().slice(0, 24),
      normalizedPhone,
      phoneVerified,
      college: (profile.college ?? 'Scottish Church College').trim().slice(0, 160),
      department: (profile.department ?? '').trim().slice(0, 120),
      yearSemester: (profile.yearSemester ?? '').trim().slice(0, 60),
      instrument: (profile.instrument ?? '').trim().slice(0, 80),
      genres: (profile.genres ?? '').trim().slice(0, 160),
      bio: (profile.bio ?? '').trim().slice(0, 800),
      photoUrl: (profile.photoUrl ?? '').trim().slice(0, 600),
      publicDirectoryOptIn: Boolean(profile.publicDirectoryOptIn),
      status: existing.exists() ? (existing.data().status ?? 'active') : 'active',
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(refDoc, payload);

    // Sync public PII-free member card according to opt-in preference
    const pubRef = doc(db, 'publicMembers', uid);
    if (payload.publicDirectoryOptIn) {
      await setDoc(pubRef, {
        uid,
        fullName: payload.fullName,
        college: payload.college,
        department: payload.department,
        yearSemester: payload.yearSemester,
        roleLabel: 'Member',
        instrument: payload.instrument,
        genres: payload.genres,
        photoUrl: payload.photoUrl,
        updatedAt: serverTimestamp(),
      });
    } else {
      const pubSnap = await getDoc(pubRef);
      if (pubSnap.exists()) {
        await deleteDoc(pubRef);
      }
    }

    return payload as unknown as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listPublicMembers(): Promise<PublicMember[]> {
  try {
    const q = query(collection(db, 'publicMembers'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PublicMember);
  } catch (error) {
    console.warn('Public members load warning:', error);
    return [];
  }
}

export async function findParticipantByVerifiedPhone(
  phone?: string | null,
): Promise<ParticipantRecord | null> {
  const norm = normalizePhoneNumber(phone);
  if (!norm) return null;
  try {
    const snap = await getDocs(
      query(collection(db, 'participants'), where('normalizedPhone', '==', norm), limit(3)),
    );
    if (snap.empty) return null;
    const active = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as ParticipantRecord) }))
      .find((p) => p.matchStatus !== 'merged');
    return active ?? null;
  } catch (error) {
    console.warn('Pre-existing participant lookup skipped:', error);
    return null;
  }
}

// ---------- User Personal History Queries ----------
export async function getMemberHistory(uid: string, verifiedPhone?: string | null) {
  const normPhone = normalizePhoneNumber(verifiedPhone);
  const results: {
    auditions: AuditionSubmission[];
    farewell: FarewellContribution[];
    winterFestival: WinterFestivalRegistration[];
    certificates: CertificateRecord[];
    donations: DonationRecord[];
  } = {
    auditions: [],
    farewell: [],
    winterFestival: [],
    certificates: [],
    donations: [],
  };

  const dedup = <T extends { id?: string }>(items: T[]): T[] => {
    const map = new Map<string, T>();
    items.forEach((it) => {
      if (it.id) map.set(it.id, it);
    });
    return Array.from(map.values());
  };

  try {
    const audByUid = await getDocs(
      query(collection(db, 'auditionSubmissions'), where('userId', '==', uid), limit(50)),
    );
    const audList = audByUid.docs.map((d) => ({ id: d.id, ...(d.data() as AuditionSubmission) }));
    if (normPhone) {
      const audByPhone = await getDocs(
        query(collection(db, 'auditionSubmissions'), where('normalizedPhone', '==', normPhone), limit(50)),
      );
      audByPhone.docs.forEach((d) => audList.push({ id: d.id, ...(d.data() as AuditionSubmission) }));
    }
    results.auditions = dedup(audList);
  } catch (error) {
    console.warn('Audition history fetch warning:', error);
  }

  try {
    const fByUid = await getDocs(
      query(collection(db, 'farewellContributions'), where('linkedUserId', '==', uid), limit(50)),
    );
    const fList = fByUid.docs.map((d) => ({ id: d.id, ...(d.data() as FarewellContribution) }));
    if (normPhone) {
      const fByPhone = await getDocs(
        query(collection(db, 'farewellContributions'), where('normalizedPhone', '==', normPhone), limit(50)),
      );
      fByPhone.docs.forEach((d) => fList.push({ id: d.id, ...(d.data() as FarewellContribution) }));
    }
    results.farewell = dedup(fList);
  } catch (error) {
    console.warn('Farewell history fetch warning:', error);
  }

  try {
    const wByUid = await getDocs(
      query(collection(db, 'winterFestivalRegistrations'), where('userId', '==', uid), limit(50)),
    );
    const wList = wByUid.docs.map((d) => ({ id: d.id, ...(d.data() as WinterFestivalRegistration) }));
    if (normPhone) {
      const wByPhone = await getDocs(
        query(collection(db, 'winterFestivalRegistrations'), where('normalizedPhone', '==', normPhone), limit(50)),
      );
      wByPhone.docs.forEach((d) => wList.push({ id: d.id, ...(d.data() as WinterFestivalRegistration) }));
    }
    results.winterFestival = dedup(wList);
  } catch (error) {
    console.warn('Winter festival history fetch warning:', error);
  }

  try {
    const cSnap = await getDocs(
      query(collection(db, 'certificates'), where('linkedUserId', '==', uid), limit(50)),
    );
    results.certificates = cSnap.docs.map((d) => d.data() as CertificateRecord);
  } catch (error) {
    console.warn('Certificates history fetch warning:', error);
  }

  try {
    const dSnap = await getDocs(
      query(collection(db, 'donations'), where('donorUid', '==', uid), limit(50)),
    );
    results.donations = dSnap.docs.map((d) => ({ id: d.id, ...(d.data() as DonationRecord) }));
  } catch (error) {
    console.warn('Donations history fetch warning:', error);
  }

  return results;
}

// ---------- Winter Music Festival Registration ----------
export async function submitWinterFestivalRegistration(data: {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  college: string;
  department?: string;
  singingCategory: string;
  genre?: string;
  competitionDetails?: string;
  videoUrl: string;
  videoFileName?: string;
  videoMimeType?: string;
  videoSizeBytes?: number;
}): Promise<WinterFestivalRegistration> {
  const path = 'winterFestivalRegistrations';
  const registrationId = generateRegistrationId('WMF-2026');
  try {
    const payload = {
      registrationId,
      userId: data.userId,
      fullName: data.fullName.trim().slice(0, 120),
      email: data.email.trim().slice(0, 180),
      phone: data.phone.trim().slice(0, 24),
      normalizedPhone: normalizePhoneNumber(data.phone),
      college: data.college.trim().slice(0, 160),
      department: (data.department ?? '').trim().slice(0, 120),
      singingCategory: data.singingCategory.trim().slice(0, 100),
      genre: (data.genre ?? '').trim().slice(0, 120),
      competitionDetails: (data.competitionDetails ?? '').trim().slice(0, 1000),
      videoUrl: data.videoUrl.trim().slice(0, 800),
      videoFileName: (data.videoFileName ?? '').slice(0, 240),
      videoMimeType: (data.videoMimeType ?? '').slice(0, 80),
      videoSizeBytes: Number(data.videoSizeBytes ?? 0),
      status: 'submitted' as const,
      reviewerNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, path), payload);
    return { id: docRef.id, ...payload } as unknown as WinterFestivalRegistration;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Live Audition Submission ----------
export async function submitLiveAudition(
  data: Omit<AuditionSubmission, 'id' | 'sourceDatabase' | 'status' | 'matchStatus' | 'createdAt' | 'updatedAt'>,
): Promise<AuditionSubmission> {
  const path = 'auditionSubmissions';
  try {
    const payload = {
      sourceDatabase: 'live_portal' as const,
      sourceRecordId: '',
      originalTimestamp: new Date().toISOString(),
      track: data.track,
      userId: data.userId ?? '',
      participantId: '',
      fullName: data.fullName.trim().slice(0, 120),
      phone: (data.phone ?? '').trim().slice(0, 24),
      normalizedPhone: normalizePhoneNumber(data.phone),
      email: (data.email ?? '').trim().slice(0, 180),
      department: (data.department ?? '').trim().slice(0, 120),
      yearSemester: (data.yearSemester ?? '').trim().slice(0, 60),
      auditionMode: (data.auditionMode ?? '').slice(0, 40),
      needsBackingTrack: (data.needsBackingTrack ?? '').slice(0, 20),
      backingTrackDetails: (data.backingTrackDetails ?? '').slice(0, 300),
      preferredDate: (data.preferredDate ?? '').slice(0, 40),
      preferredTime: (data.preferredTime ?? '').slice(0, 60),
      slotRequestType: (data.slotRequestType ?? '').slice(0, 40),
      song: (data.song ?? '').slice(0, 240),
      preferredGenre: (data.preferredGenre ?? '').slice(0, 160),
      vocalRange: (data.vocalRange ?? '').slice(0, 100),
      instrument: (data.instrument ?? '').slice(0, 120),
      otherInstruments: (data.otherInstruments ?? '').slice(0, 200),
      yearsOfExperience: (data.yearsOfExperience ?? '').slice(0, 40),
      videoLink: (data.videoLink ?? '').slice(0, 600),
      performedBefore: (data.performedBefore ?? '').slice(0, 20),
      previousExperience: (data.previousExperience ?? '').slice(0, 1000),
      anythingElse: (data.anythingElse ?? '').slice(0, 1000),
      status: 'submitted' as const,
      matchStatus: 'unlinked' as const,
      reviewerNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, path), payload);
    return { id: docRef.id, ...payload } as unknown as AuditionSubmission;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Certificates ----------
export async function verifyCertificateById(certificateId: string): Promise<CertificateRecord | null> {
  const cleanId = certificateId.trim().toUpperCase();
  if (!cleanId || !/^[A-Z0-9_-]{4,64}$/.test(cleanId)) return null;
  try {
    const snap = await getDoc(doc(db, 'certificates', cleanId));
    return snap.exists() ? (snap.data() as CertificateRecord) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `certificates/${cleanId}`);
  }
}

export async function issueCertificate(
  data: Omit<CertificateRecord, 'certificateId' | 'createdAt' | 'updatedAt' | 'status'> & { certificateId?: string },
): Promise<CertificateRecord> {
  const certId = (data.certificateId?.trim().toUpperCase() || generateCertificateId(2026)).replace(/[^A-Z0-9_-]/g, '-');
  const path = `certificates/${certId}`;
  try {
    const payload = {
      certificateId: certId,
      recipientName: data.recipientName.trim().slice(0, 120),
      eventTitle: data.eventTitle.trim().slice(0, 160),
      eventId: (data.eventId ?? '').slice(0, 128),
      recognitionType: data.recognitionType,
      issuedDate: data.issuedDate || new Date().toISOString().slice(0, 10),
      issuedByName: (data.issuedByName ?? 'Western Music Club Committee').slice(0, 120),
      citation: (data.citation ?? '').slice(0, 400),
      certificateUrl: (data.certificateUrl ?? '').slice(0, 600),
      linkedUserId: (data.linkedUserId ?? '').slice(0, 128),
      status: 'issued' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'certificates', certId), payload);
    await logAuditAction(
      'issue_certificate',
      `Issued ${data.recognitionType} certificate ${certId} to ${data.recipientName}`,
      'certificates',
      certId,
    );
    return payload as unknown as CertificateRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCertificateStatus(certId: string, status: 'issued' | 'revoked'): Promise<void> {
  const path = `certificates/${certId}`;
  try {
    await updateDoc(doc(db, 'certificates', certId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await logAuditAction('update_certificate_status', `Set certificate ${certId} to ${status}`, 'certificates', certId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Donations (Minimum INR 10, strictly pending until verified) ----------
export async function submitDonation(data: {
  donorUid?: string;
  donorName?: string;
  phone?: string;
  email?: string;
  amountInr: number;
  purpose: string;
  paymentMethod: 'upi_qr' | 'gateway';
  upiVpa: string;
  transactionRef?: string;
  screenshotUrl?: string;
}): Promise<DonationRecord> {
  const amount = Number(data.amountInr);
  if (!Number.isFinite(amount) || amount < 10) {
    throw new Error('Minimum donation amount is ₹10.');
  }
  const receiptNumber = generateReceiptNumber('WMC-DON');
  const path = 'donations';
  try {
    const payload = {
      donorUid: data.donorUid ?? null,
      donorName: (data.donorName?.trim() || 'Anonymous Supporter').slice(0, 120),
      phone: (data.phone ?? '').trim().slice(0, 24),
      email: (data.email ?? '').trim().slice(0, 180),
      amountInr: Math.round(amount),
      purpose: data.purpose.trim().slice(0, 200),
      paymentMethod: data.paymentMethod,
      upiVpa: data.upiVpa.slice(0, 80),
      transactionRef: (data.transactionRef ?? '').trim().slice(0, 120),
      receiptNumber,
      screenshotUrl: (data.screenshotUrl ?? '').slice(0, 600),
      status: 'pending_verification' as const,
      verifiedBy: '',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, path), payload);
    return { id: docRef.id, ...payload, donorUid: payload.donorUid ?? undefined } as unknown as DonationRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Contact Messages ----------
export async function submitContactMessage(data: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<void> {
  const path = 'contactMessages';
  try {
    await addDoc(collection(db, path), {
      name: data.name.trim().slice(0, 120),
      email: data.email.trim().slice(0, 180),
      phone: (data.phone ?? '').trim().slice(0, 24),
      subject: data.subject.trim().slice(0, 160),
      message: data.message.trim().slice(0, 2000),
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Admin Queries ----------
export async function fetchAdminDashboardData() {
  const safeList = async <T,>(col: string, maxDocs = 300): Promise<T[]> => {
    try {
      const snap = await getDocs(query(collection(db, col), limit(maxDocs)));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) })) as T[];
    } catch (error) {
      console.warn(`Admin read warning for ${col}:`, error);
      return [];
    }
  };

  const [
    participants,
    auditions,
    farewell,
    winterFestival,
    certificates,
    donations,
    importBatches,
    contactMessages,
    auditLogs,
    admins,
    events,
  ] = await Promise.all([
    safeList<ParticipantRecord>('participants'),
    safeList<AuditionSubmission>('auditionSubmissions'),
    safeList<FarewellContribution>('farewellContributions'),
    safeList<WinterFestivalRegistration>('winterFestivalRegistrations'),
    safeList<CertificateRecord>('certificates'),
    safeList<DonationRecord>('donations'),
    safeList<ImportBatch>('importBatches', 50),
    safeList<ContactMessage>('contactMessages', 100),
    safeList<AuditLog>('auditLogs', 100),
    safeList<AdminUser>('admins', 50),
    listEvents(true),
  ]);

  return {
    participants,
    auditions,
    farewell,
    winterFestival,
    certificates,
    donations,
    importBatches,
    contactMessages,
    auditLogs,
    admins,
    events,
  };
}

// ---------- Admin Record Updates ----------
export async function updateWinterRegistrationStatus(
  docId: string,
  status: WinterFestivalRegistration['status'],
  reviewerNotes: string,
): Promise<void> {
  const path = `winterFestivalRegistrations/${docId}`;
  try {
    await updateDoc(doc(db, 'winterFestivalRegistrations', docId), {
      status,
      reviewerNotes: reviewerNotes.slice(0, 800),
      updatedAt: serverTimestamp(),
    });
    await logAuditAction('update_winter_registration', `Set Winter Festival entry ${docId} to ${status}`, 'winterFestivalRegistrations', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAuditionStatus(
  docId: string,
  status: AuditionSubmission['status'],
  reviewerNotes: string,
  extra?: {
    statusNote?: string;
    reviews?: string;
    auditionResult?: string;
    finalSelection?: string;
  },
): Promise<void> {
  const path = `auditionSubmissions/${docId}`;
  try {
    const patch: Record<string, unknown> = {
      status,
      reviewerNotes: reviewerNotes.slice(0, 1000),
      updatedAt: serverTimestamp(),
    };
    if (extra?.statusNote !== undefined) patch.statusNote = extra.statusNote.slice(0, 1000);
    if (extra?.reviews !== undefined) patch.reviews = extra.reviews.slice(0, 1500);
    if (extra?.auditionResult !== undefined) patch.auditionResult = extra.auditionResult.slice(0, 200);
    if (extra?.finalSelection !== undefined) patch.finalSelection = extra.finalSelection.slice(0, 200);
    await updateDoc(doc(db, 'auditionSubmissions', docId), patch);
    await logAuditAction('update_audition', `Updated audition ${docId} (${status})`, 'auditionSubmissions', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDonationStatus(
  docId: string,
  status: DonationRecord['status'],
  adminNotes: string,
): Promise<void> {
  const path = `donations/${docId}`;
  try {
    await updateDoc(doc(db, 'donations', docId), {
      status,
      adminNotes: adminNotes.slice(0, 500),
      verifiedBy: auth.currentUser?.uid ?? '',
      updatedAt: serverTimestamp(),
    });
    await logAuditAction('update_donation_status', `Set donation ${docId} to ${status}`, 'donations', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateFarewellStatus(
  docId: string,
  status: FarewellContribution['status'],
  adminNotes: string,
  checked?: boolean,
): Promise<void> {
  const path = `farewellContributions/${docId}`;
  try {
    const patch: Record<string, unknown> = {
      status,
      adminNotes: adminNotes.slice(0, 600),
      updatedAt: serverTimestamp(),
    };
    if (checked !== undefined) patch.checked = checked;
    await updateDoc(doc(db, 'farewellContributions', docId), patch);
    await logAuditAction('update_farewell_status', `Updated farewell record ${docId} (${status})`, 'farewellContributions', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateContactMessageStatus(docId: string, status: 'open' | 'resolved'): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactMessages', docId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${docId}`);
  }
}

export async function assignAdminRole(
  targetUid: string,
  email: string,
  name: string,
  role: AdminRole,
): Promise<void> {
  const cleanUid = sanitizeDocId(targetUid);
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) throw new Error('Must be signed in.');
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: email.trim().slice(0, 180),
      name: name.trim().slice(0, 120),
      role,
      createdBy: actorUid,
      createdAt: serverTimestamp(),
    });
    await logAuditAction('assign_admin_role', `Assigned ${role} to ${email || cleanUid}`, 'admins', cleanUid);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAdminRole(targetUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
    await logAuditAction('remove_admin_role', `Removed admin access for ${targetUid}`, 'admins', targetUid);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${targetUid}`);
  }
}

export async function mergeDuplicateParticipants(primaryId: string, duplicateId: string): Promise<void> {
  try {
    const primarySnap = await getDoc(doc(db, 'participants', primaryId));
    const dupSnap = await getDoc(doc(db, 'participants', duplicateId));
    if (!primarySnap.exists() || !dupSnap.exists()) {
      throw new Error('Both participant records must exist.');
    }
    const primary = primarySnap.data() as ParticipantRecord;
    const dup = dupSnap.data() as ParticipantRecord;
    const mergedSources = Array.from(new Set([...(primary.sourceDatabases ?? []), ...(dup.sourceDatabases ?? [])])).slice(0, 12);

    await updateDoc(doc(db, 'participants', primaryId), {
      sourceDatabases: mergedSources,
      totalEvents: (primary.totalEvents ?? 1) + (dup.totalEvents ?? 1),
      email: primary.email || dup.email || '',
      department: primary.department || dup.department || '',
      yearSemester: primary.yearSemester || dup.yearSemester || '',
      matchStatus: 'verified',
      duplicateFlagReason: '',
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'participants', duplicateId), {
      matchStatus: 'merged',
      mergedIntoId: primaryId,
      updatedAt: serverTimestamp(),
    });

    await logAuditAction('merge_participants', `Merged participant ${duplicateId} into ${primaryId}`, 'participants', primaryId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `participants/${primaryId}`);
  }
}

export async function updateParticipantProfile(
  participantId: string,
  patch: {
    fullName: string;
    phone?: string;
    email?: string;
    department?: string;
    yearSemester?: string;
    matchStatus: ParticipantRecord['matchStatus'];
    duplicateFlagReason?: string;
  },
): Promise<void> {
  const path = `participants/${participantId}`;
  try {
    await updateDoc(doc(db, 'participants', participantId), {
      fullName: patch.fullName.trim().slice(0, 120),
      phone: (patch.phone ?? '').trim().slice(0, 24),
      normalizedPhone: normalizePhoneNumber(patch.phone),
      email: (patch.email ?? '').trim().slice(0, 180),
      department: (patch.department ?? '').trim().slice(0, 120),
      normalizedDepartment: normalizeDepartment(patch.department),
      yearSemester: (patch.yearSemester ?? '').trim().slice(0, 60),
      normalizedSemester: normalizeSemester(patch.yearSemester),
      matchStatus: patch.matchStatus,
      duplicateFlagReason: (patch.duplicateFlagReason ?? '').trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
    await logAuditAction(
      'update_participant',
      `Updated participant profile ${patch.fullName} (${patch.matchStatus})`,
      'participants',
      participantId,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Idempotently pre-populates Firestore with all 3 supplied datasets (Vocal, Band,
 * Farewell) and unified Participant Profiles using deterministic document IDs so
 * repeated runs never overwrite admin edits or duplicate records.
 */
export async function seedSuppliedDatabases(): Promise<{
  writtenParticipants: number;
  writtenAuditions: number;
  writtenFarewell: number;
  report: PrepopulatedDatasetBundle['report'];
}> {
  const actor = auth.currentUser;
  if (!actor) throw new Error('Administrator sign-in required.');

  const bundle = buildPrepopulatedBundle();
  let writtenParticipants = 0;
  let writtenAuditions = 0;
  let writtenFarewell = 0;

  for (const p of bundle.participants) {
    const { id, ...data } = p;
    const refDoc = doc(db, 'participants', id);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      writtenParticipants += 1;
    }
  }

  for (const a of bundle.auditions) {
    const { id, ...data } = a;
    const refDoc = doc(db, 'auditionSubmissions', id);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      writtenAuditions += 1;
    }
  }

  for (const f of bundle.farewell) {
    const { id, ...data } = f;
    const refDoc = doc(db, 'farewellContributions', id);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      await setDoc(refDoc, {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      writtenFarewell += 1;
    }
  }

  // Record audit batch entries once per supplied dataset
  const batchDefs: { id: string; sourceDatabase: SourceDatabase; fileName: string; totalRows: number; importedCount: number; excludedCount: number; dupCount: number; flagged: number }[] = [
    {
      id: 'batch_supplied_vocal_2026',
      sourceDatabase: 'vocal_auditions_2026',
      fileName: 'supplied_vocal_auditions_2026.tsv',
      totalRows: bundle.report.vocalRows,
      importedCount: bundle.auditions.filter((a) => a.sourceDatabase === 'vocal_auditions_2026').length,
      excludedCount: 0,
      dupCount: bundle.auditions.filter((a) => a.sourceDatabase === 'vocal_auditions_2026' && a.isDuplicate).length,
      flagged: bundle.auditions.filter((a) => a.sourceDatabase === 'vocal_auditions_2026' && a.matchStatus === 'needs_review').length,
    },
    {
      id: 'batch_supplied_band_2026',
      sourceDatabase: 'band_auditions_2026',
      fileName: 'supplied_band_auditions_2026.tsv',
      totalRows: bundle.report.bandRows,
      importedCount: bundle.auditions.filter((a) => a.sourceDatabase === 'band_auditions_2026').length,
      excludedCount: 0,
      dupCount: bundle.auditions.filter((a) => a.sourceDatabase === 'band_auditions_2026' && a.isDuplicate).length,
      flagged: bundle.auditions.filter((a) => a.sourceDatabase === 'band_auditions_2026' && a.matchStatus === 'needs_review').length,
    },
    {
      id: 'batch_supplied_farewell_2026',
      sourceDatabase: 'farewell_final_encore_2026',
      fileName: 'supplied_farewell_contributions_2026.tsv',
      totalRows: bundle.report.farewellRows,
      importedCount: bundle.farewell.length,
      excludedCount: bundle.report.excludedInFarewellNote,
      dupCount: bundle.farewell.filter((f) => f.isDuplicate).length,
      flagged: bundle.farewell.filter((f) => f.status === 'flagged').length,
    },
  ];

  for (const b of batchDefs) {
    const bRef = doc(db, 'importBatches', b.id);
    const bSnap = await getDoc(bRef);
    if (!bSnap.exists()) {
      await setDoc(bRef, {
        sourceDatabase: b.sourceDatabase,
        fileName: b.fileName,
        totalRows: b.totalRows,
        importedCount: b.importedCount,
        skippedDuplicates: 0,
        excludedCount: b.excludedCount,
        duplicateCount: b.dupCount,
        missingFieldsCount: b.sourceDatabase === 'farewell_final_encore_2026' ? 2 : 0,
        preservedLinksCount:
          b.sourceDatabase === 'band_auditions_2026'
            ? bundle.auditions.filter((a) => a.sourceDatabase === 'band_auditions_2026' && safeUrl(a.videoLink)).length
            : b.sourceDatabase === 'farewell_final_encore_2026'
              ? bundle.farewell.filter((f) => safeUrl(f.screenshotUrl)).length
              : 0,
        flaggedForReview: b.flagged,
        importedByUid: actor.uid,
        importedByEmail: actor.email ?? '',
        createdAt: serverTimestamp(),
      });
    }
  }

  if (writtenParticipants > 0 || writtenAuditions > 0 || writtenFarewell > 0) {
    await logAuditAction(
      'seed_supplied_databases',
      `Pre-populated ${writtenParticipants} profiles, ${writtenAuditions} audition records, and ${writtenFarewell} Farewell contributions from supplied datasets.`,
      'participants',
    );
  }

  return {
    writtenParticipants,
    writtenAuditions,
    writtenFarewell,
    report: bundle.report,
  };
}

// ---------- Centralized Legacy Excel/CSV Importer ----------
export interface ImportSummary {
  totalRows: number;
  importedCount: number;
  skippedDuplicates: number;
  excludedCount: number;
  duplicateCount: number;
  missingFieldsCount: number;
  preservedLinksCount: number;
  flaggedForReview: number;
}

export async function importLegacyDataset(params: {
  sourceDatabase: SourceDatabase;
  fileName: string;
  rows: Record<string, string>[];
  columnMapping: Record<string, string>;
}): Promise<ImportSummary> {
  const { sourceDatabase, fileName, rows, columnMapping } = params;
  const actor = auth.currentUser;
  if (!actor) throw new Error('Administrator sign-in required.');

  const getField = (row: Record<string, string>, fieldKey: string): string => {
    const colName = columnMapping[fieldKey];
    if (!colName) return '';
    return String(row[colName] ?? '').trim();
  };

  // First pass: collect phone numbers of excluded persons (Ady, Rishav, Supriyo Chakraborty)
  const excludedPhones = new Set<string>();
  for (const row of rows) {
    if (isExcludedName(getField(row, 'fullName'))) {
      const np = normalizePhoneNumber(getField(row, 'phone'));
      if (np) excludedPhones.add(np);
    }
  }

  // Load existing participants for cross-event matching
  const existingParticipantsSnap = await getDocs(query(collection(db, 'participants'), limit(1500)));
  const participantsByPhone = new Map<string, { id: string; data: ParticipantRecord }[]>();
  existingParticipantsSnap.docs.forEach((d) => {
    const p = d.data() as ParticipantRecord;
    if (p.matchStatus === 'merged') return;
    if (p.normalizedPhone) {
      const list = participantsByPhone.get(p.normalizedPhone) ?? [];
      list.push({ id: d.id, data: p });
      participantsByPhone.set(p.normalizedPhone, list);
    }
  });

  // Track existing submissions in the same dataset so repeated submissions are flagged (not deleted)
  const targetCol =
    sourceDatabase === 'farewell_final_encore_2026' ? 'farewellContributions' : 'auditionSubmissions';
  const existingTargetSnap = await getDocs(
    query(collection(db, targetCol), where('sourceDatabase', '==', sourceDatabase), limit(1500)),
  );
  const existingExactKeys = new Set<string>();
  const existingPhoneInSameDb = new Map<string, string>();
  existingTargetSnap.docs.forEach((d) => {
    const item = d.data();
    const ts = String(item.originalTimestamp ?? '').trim();
    const np = String(item.normalizedPhone ?? '').trim();
    const nameKey = String(item.fullName ?? '').toLowerCase().trim();
    const recId = String(item.receiptId ?? '').trim();
    existingExactKeys.add(`${sourceDatabase}::${np}::${nameKey}::${ts}::${recId}`);
    if (np && !existingPhoneInSameDb.has(np)) {
      existingPhoneInSameDb.set(np, String(item.sourceRecordId ?? d.id));
    }
  });

  let importedCount = 0;
  let skippedDuplicates = 0;
  let excludedCount = 0;
  let duplicateCount = 0;
  let missingFieldsCount = 0;
  let preservedLinksCount = 0;
  let flaggedForReview = 0;

  for (let idx = 0; idx < rows.length; idx += 1) {
    const row = rows[idx];
    const fullName = getField(row, 'fullName');
    const rawPhone = getField(row, 'phone');
    const normPhone = normalizePhoneNumber(rawPhone);
    const originalTimestamp = getField(row, 'originalTimestamp');
    const receiptId = getField(row, 'receiptId');
    const sourceRecordId = receiptId || `ROW-${idx + 2}`;

    if (!fullName && !rawPhone) {
      skippedDuplicates += 1;
      continue;
    }

    // Strict exclusion rule: Ady, Rishav, Supriyo Chakraborty (by name or matched phone)
    if (isExcludedName(fullName) || (normPhone && excludedPhones.has(normPhone))) {
      excludedCount += 1;
      continue;
    }

    // Exact re-upload safeguard (identical row already imported)
    const exactKey = `${sourceDatabase}::${normPhone}::${fullName.toLowerCase().trim()}::${originalTimestamp}::${receiptId}`;
    if (existingExactKeys.has(exactKey)) {
      skippedDuplicates += 1;
      continue;
    }

    if (!fullName || !rawPhone || !originalTimestamp) {
      missingFieldsCount += 1;
    }

    const rawLink = sourceDatabase === 'farewell_final_encore_2026'
      ? getField(row, 'screenshotUrl')
      : getField(row, 'videoLink');
    if (safeUrl(rawLink)) {
      preservedLinksCount += 1;
    }

    // Detect repeated submissions within the same dataset (preserve as separate record!)
    const isDuplicate = Boolean(normPhone && existingPhoneInSameDb.has(normPhone));
    const duplicateOfRef = isDuplicate ? existingPhoneInSameDb.get(normPhone) ?? '' : '';
    if (isDuplicate) duplicateCount += 1;

    const rawDept = getField(row, 'department');
    const rawSem = getField(row, 'yearSemester');
    const normDept = normalizeDepartment(rawDept);
    const normSem = normalizeSemester(rawSem);

    // Link to centralized participant profile using verified/normalized phone
    let participantId = '';
    let matchStatus: 'auto_matched' | 'needs_review' | 'unlinked' = 'unlinked';
    let duplicateFlagReason = '';

    const candidates = normPhone ? participantsByPhone.get(normPhone) ?? [] : [];
    if (candidates.length === 1 && areNamesSimilar(candidates[0].data.fullName, fullName)) {
      const matched = candidates[0];
      participantId = matched.id;
      matchStatus = 'auto_matched';
      const nextSources = Array.from(new Set([...(matched.data.sourceDatabases ?? []), sourceDatabase])).slice(0, 12);
      await updateDoc(doc(db, 'participants', participantId), {
        sourceDatabases: nextSources,
        totalEvents: (matched.data.totalEvents ?? 1) + (isDuplicate ? 0 : 1),
        email: matched.data.email || getField(row, 'email'),
        department: matched.data.department || rawDept,
        normalizedDepartment: matched.data.normalizedDepartment || normDept,
        yearSemester: matched.data.yearSemester || rawSem,
        normalizedSemester: matched.data.normalizedSemester || normSem,
        updatedAt: serverTimestamp(),
      });
      matched.data.sourceDatabases = nextSources;
    } else if (candidates.length >= 1) {
      matchStatus = 'needs_review';
      flaggedForReview += 1;
      duplicateFlagReason = `Phone matches existing profile (${candidates[0].data.fullName}) but name differs or multiple records share this number.`;
      const pRef = await addDoc(collection(db, 'participants'), {
        fullName: fullName.slice(0, 120) || 'Unnamed',
        normalizedPhone: normPhone,
        phone: rawPhone.slice(0, 24),
        email: getField(row, 'email').slice(0, 180),
        college: 'Scottish Church College',
        department: rawDept.slice(0, 120),
        normalizedDepartment: normDept.slice(0, 120),
        yearSemester: rawSem.slice(0, 60),
        normalizedSemester: normSem.slice(0, 60),
        sourceDatabases: [sourceDatabase],
        linkedUserId: '',
        matchStatus: 'needs_review',
        duplicateFlagReason: duplicateFlagReason.slice(0, 400),
        mergedIntoId: '',
        totalEvents: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      participantId = pRef.id;
      candidates.push({
        id: pRef.id,
        data: {
          fullName,
          normalizedPhone: normPhone,
          sourceDatabases: [sourceDatabase],
          matchStatus: 'needs_review',
          totalEvents: 1,
        },
      });
      participantsByPhone.set(normPhone, candidates);
    } else {
      const pRef = await addDoc(collection(db, 'participants'), {
        fullName: fullName.slice(0, 120) || 'Unnamed',
        normalizedPhone: normPhone,
        phone: rawPhone.slice(0, 24),
        email: getField(row, 'email').slice(0, 180),
        college: 'Scottish Church College',
        department: rawDept.slice(0, 120),
        normalizedDepartment: normDept.slice(0, 120),
        yearSemester: rawSem.slice(0, 60),
        normalizedSemester: normSem.slice(0, 60),
        sourceDatabases: [sourceDatabase],
        linkedUserId: '',
        matchStatus: normPhone ? 'auto_matched' : 'needs_review',
        duplicateFlagReason: normPhone ? '' : 'Missing valid phone number for cross-event matching.',
        mergedIntoId: '',
        totalEvents: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      participantId = pRef.id;
      matchStatus = normPhone ? 'auto_matched' : 'needs_review';
      if (!normPhone) flaggedForReview += 1;
      if (normPhone) {
        participantsByPhone.set(normPhone, [
          {
            id: pRef.id,
            data: {
              fullName,
              normalizedPhone: normPhone,
              sourceDatabases: [sourceDatabase],
              matchStatus: 'auto_matched',
              totalEvents: 1,
            },
          },
        ]);
      }
    }

    if (sourceDatabase === 'farewell_final_encore_2026') {
      const amountRaw = Number(getField(row, 'amountInr').replace(/[^0-9.]/g, ''));
      const rawStatus = getField(row, 'status').toLowerCase();
      const rawChecked = getField(row, 'checked').toLowerCase();
      const upiId = getField(row, 'upiId');
      await addDoc(collection(db, 'farewellContributions'), {
        sourceDatabase,
        sourceRecordId: sourceRecordId.slice(0, 128),
        originalTimestamp: originalTimestamp.slice(0, 80),
        eventTitle: 'The Final Encore — Farewell for Deepam Da',
        linkedUserId: '',
        participantId,
        fullName: fullName.slice(0, 120) || 'Guest',
        normalizedPhone: normPhone,
        phone: rawPhone.slice(0, 24), // Original formatting preserved verbatim
        amountInr: Number.isFinite(amountRaw) && amountRaw > 0 ? amountRaw : 50,
        upiId: upiId.slice(0, 120),
        paidToUpi: (upiId || DEFAULT_UPI_VPA).slice(0, 120),
        receiptId: receiptId.slice(0, 120), // Exact Receipt ID preserved
        screenshotUrl: getField(row, 'screenshotUrl').slice(0, 800),
        checked: ['yes', 'true', '1', 'checked', 'done'].includes(rawChecked),
        isDuplicate,
        duplicateOfRef: duplicateOfRef.slice(0, 128),
        // Submitted does NOT automatically mean verified — only admin marks verified
        status: rawStatus === 'flagged' ? 'flagged' : 'pending_verification',
        matchStatus,
        adminNotes: duplicateFlagReason.slice(0, 600),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await addDoc(collection(db, 'auditionSubmissions'), {
        sourceDatabase,
        sourceRecordId: sourceRecordId.slice(0, 128),
        originalTimestamp: originalTimestamp.slice(0, 80),
        track: sourceDatabase === 'band_auditions_2026' ? 'band' : 'vocal',
        userId: '',
        participantId,
        fullName: fullName.slice(0, 120) || 'Applicant',
        normalizedPhone: normPhone,
        phone: rawPhone.slice(0, 24), // Original formatting preserved verbatim
        email: getField(row, 'email').slice(0, 180),
        department: rawDept.slice(0, 120),
        normalizedDepartment: normDept.slice(0, 120),
        yearSemester: rawSem.slice(0, 60),
        normalizedSemester: normSem.slice(0, 60),
        auditionMode: getField(row, 'auditionMode').slice(0, 40),
        preferredDate: getField(row, 'preferredDate').slice(0, 60),
        preferredTime: getField(row, 'preferredTime').slice(0, 80),
        preferredTimeReadable: getField(row, 'preferredTimeReadable').slice(0, 120),
        customPreferredTime: getField(row, 'customPreferredTime').slice(0, 160),
        slotRequestType: getField(row, 'slotRequestType').slice(0, 60),
        needsBackingTrack: getField(row, 'needsBackingTrack').slice(0, 40),
        backingTrackDetails: '',
        song: getField(row, 'song').slice(0, 240),
        preferredGenre: getField(row, 'preferredGenre').slice(0, 160),
        vocalRange: getField(row, 'vocalRange').slice(0, 100),
        instrument: getField(row, 'instrument').slice(0, 120),
        otherInstruments: getField(row, 'otherInstruments').slice(0, 200),
        yearsOfExperience: getField(row, 'yearsOfExperience').slice(0, 60),
        videoLink: getField(row, 'videoLink').slice(0, 600),
        performedBefore: getField(row, 'performedBefore').slice(0, 40),
        previousExperience: getField(row, 'previousExperience').slice(0, 1500),
        anythingElse: getField(row, 'anythingElse').slice(0, 1500),
        statusNote: getField(row, 'statusNote').slice(0, 1000),
        reviews: getField(row, 'reviews').slice(0, 1500),
        auditionResult: '',
        finalSelection: '',
        isDuplicate,
        duplicateOfRef: duplicateOfRef.slice(0, 128),
        status: 'submitted',
        matchStatus,
        reviewerNotes: duplicateFlagReason.slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    existingExactKeys.add(exactKey);
    if (normPhone && !existingPhoneInSameDb.has(normPhone)) {
      existingPhoneInSameDb.set(normPhone, sourceRecordId);
    }
    importedCount += 1;
  }

  await addDoc(collection(db, 'importBatches'), {
    sourceDatabase,
    fileName: fileName.slice(0, 240),
    totalRows: rows.length,
    importedCount,
    skippedDuplicates,
    excludedCount,
    duplicateCount,
    missingFieldsCount,
    preservedLinksCount,
    flaggedForReview,
    importedByUid: actor.uid,
    importedByEmail: actor.email ?? '',
    createdAt: serverTimestamp(),
  });

  await logAuditAction(
    'import_legacy_dataset',
    `Imported ${importedCount} rows into ${sourceDatabase} (${excludedCount} excluded, ${duplicateCount} duplicates preserved, ${skippedDuplicates} identical skipped, ${flaggedForReview} flagged).`,
    targetCol,
  );

  return {
    totalRows: rows.length,
    importedCount,
    skippedDuplicates,
    excludedCount,
    duplicateCount,
    missingFieldsCount,
    preservedLinksCount,
    flaggedForReview,
  };
}
