import type {
  AuditionSubmission,
  FarewellContribution,
  ParticipantRecord,
} from './types';
import {
  areNamesSimilar,
  isExcludedName,
  normalizeDepartment,
  normalizePhoneNumber,
  normalizeSemester,
} from './utils';

/**
 * Exact supplied Vocal Audition Database (23 rows, 21 columns).
 * All raw values, timestamps, notes, and reviews preserved verbatim.
 */
export const SUPPLIED_VOCAL_TSV = `Timestamp	Full Name	Department	Year/Semester	Email	Phone Number	Audition Mode	Preferred Date	Preferred Time	Song	Preferred Genre	Vocal Range	Performed Before	Previous Experience	Anything Else	Status Note	Slot Request Type	Preferred Time (Readable)	Custom Preferred Time	Needs Backing Track	Reviews
18 Sep 2026 20:00:17	Abir Sinha	B.Com	2nd Semester	abirsinha03@gmail.com	8910816411	Online	2026-09-19	20:00	Arz Kiya Hai by Anuv Jain	All genre	Tenor	Yes	Choir			Exact	8:00–8:15 PM			BASS
18 Sep 2026 20:40:25	Arshia Dey	Zoology	2nd Semester	deyarshia2007@gmail.com	9748569133	Online	2026-09-19	21:45	Holding Me Back - Shawn Mendes	Pop	Soprano	Yes	Choir			Exact	9:45–10:00 PM			
18 Sep 2026 20:44:34	Vibhuti Singh	History	1st Semester	vibhutisingh796@gmail.com	8945560337	Offline	2026-09-21	13:30	Yeh Fitoor Mera - Arijit Singh	Classical, Playback, Indie		Yes	Solar performances, school band competitions	Indian classical background		Exact	1:30–2:30 PM			
18 Sep 2026 20:56:48	Sourit Naskar	History	2nd Semester	souritsniperparker@gmail.com	7980717700	Online	2026-09-19	21:00	Black Hole Sun	Grunge, Rock, Thrash Metal, Heavy Metal, Nu Metal		Yes	UMANG 2025 Western Band and Indie Pop vocalist; Srijan 2026 Band Battle Male lead vocal	Self taught, can do simple Metallica growls, sing many rock songs		Exact	9:00–9:15 PM			
18 Sep 2026 20:57:12	Srijana Chakrabarti	Political Science	1st Semester	srijana201007@gmail.com	9073113858	Offline	2026-09-21	13:30	Haven't decided yet	-	-	Yes	School choir - 13 years	Professional training for 10 years, loves to explore new genres		Exact	1:30–2:30 PM			
18 Sep 2026 21:03:36	Anudeepta Bhattacharya	Political Science	1st Semester	anudeepta.bhattacharya@gmail.com	9830752565	Online	2026-09-19	21:30	Unstoppable by Sia	Pop		Yes	Western and Eastern choirs, solo performances and duets	Untrained singer, passionate about music since age 3; interested in Eastern Classical, Rock and Western Pop		Exact	9:30–9:45 PM			
18 Sep 2026 22:39:35	Angana Panda	History	1st Semester	anganapanda3@gmail.com	8918114710	Online	2026-09-20	Custom	Not decided yet	Classical / Playback		Yes			Custom time requested — confirm manually	Custom	Sun, 20 Sept, 2026, 7:00 pm			
18 Sep 2026 21:26:27	Shreya Mitra	Business Administration	1st Semester	kimshreya014@gmail.com	7549636827	Offline	2026-09-21	13:30	Aurora	Pop, Indie, Jazz		No		Self taught, can sing in English and Hindi		Exact	1:30–2:30 PM			
18 Sep 2026 22:31:25	Rishita Bera	Mathematics	1st Semester	rishitab1030@gmail.com	9062666407	Offline	2026-09-21	13:30	Titli - Chinmayi Sripada & Gopi Sunder	Anything		Yes				Exact	1:30–2:30 PM			
18 Sep 2026 22:57:00	Trisha Maity	Botany	1st Semester	maitytrisha492@gmail.com	6294740503	Offline	2026-09-23	13:05	O Rangrez - Shreya Ghoshal	Classical and Playback									
19 Sep 2026 15:38:31	Abhiraj Saha	Chemistry	1st Semester	abhirajsaha267@gmail.com	7439358442	Offline	2026-09-21	13:30	Gehra Hua			Yes				Exact	1:30–2:30 PM			
19 Sep 2026 17:34:02	Saptoshri Jasu	Chemistry	2nd Semester	saptoshrijasu@gmail.com	6290965954	Online	2026-09-19	20:45	Lag Ja Gale - Lata Mangeshkar			Yes				Exact	8:45–9:00 PM			Uchu scale e bhalo gaichhe, nichu scale e beshura hochche boddo. | TENOR
19 Sep 2026 17:58:22	Arunava Bose	History	1st Semester	arunavastudies@gmail.com	8017481524	Offline	2026-09-21	13:30	Wish You Were Here - Red Leather	Folk, Country, Soft Rock		Yes	Performed on stage for neighbourhood committee events; performed in school	Created original music and written songs		Exact	1:30–2:30 PM			
19 Sep 2026 19:53:11	Vanessa Cindrala Baidya	BBA	1st Semester	vanebaidya@gmail.com	7059233375	Offline	2026-09-21	13:30	I Think They Call This Love - Elliot James Reay	Pop, Rock, Disco	Tenor and Bass	Yes	Choir, band vocalist, church and other events			Exact	1:30–2:30 PM			
20 Sep 2026 11:15:25	Oishika Chakraborty	English	1st Semester	oishika20120786@gmail.com	7439758136	Offline	2026-09-21	13:30	E Tumi Kemon Tumi - Rupankar Bagchi	Playback	Alto	Yes	Programs, school events and intra-school singing competitions	Self taught; sings in Hindi and Bengali		Exact	1:30–2:30 PM			
20 Sep 2026 12:16:18	Debraj Baski	Computer Science	1st Semester	baskiraj1805@gmail.com	8436877396	Offline	2026-09-21	13:30	Milon Hobe Koto Dine	Folk		Yes		Self taught		Exact	1:30–2:30 PM			
20 Sep 2026 19:43:31	Yajnaseni Das	Mathematics	1st Semester	yajnaseni.das08@gmail.com	9831526559	Offline	2026-09-21	13:30	Idina Menzel - Let It Go	Pop		No		Self taught		Exact	1:30–2:30 PM			
20 Sep 2026 20:24:59	Avinash Rao	Computer Science	1st Semester	erankeplayer6996@gmail.com	7439781530	Offline	2026-09-21	13:30	Pehla Pyar - Kabir Singh	Bollywood Pop		Yes				Exact	1:30–2:30 PM			
20 Sep 2026 22:22:09	Joshua Robert Lyall	BBA	1st Semester	robertjoshua437@gmail.com	9830793284	Offline	2026-09-21	13:30	500 Miles	Playback		Yes	Choirs	Self taught; participated in group choirs		Exact	1:30–2:30 PM			
20 Sep 2026 22:36:45	Joshua Robert Lyall	BBA	1st Semester	robertjoshua437@gmail.com	9830793284	Offline	2026-09-21	13:30	500 Miles	Playback		Yes	Choirs	Self taught; participated in several church choirs		Exact	1:30–2:30 PM			
20 Sep 2026 22:45:48	Joshua Robert Lyall	BBA	2nd Semester	robertjoshua437@gmail.com	9830793284	Online			500 Miles	Playback		Yes	Choirs	Self taught; participated in several church choirs	Custom time requested — confirm manually	Custom	Mon, 21 Sept, 2026, 8:00 pm			
21 Sep 2026 13:25:11	Abhinav Majumder	B.Com	1st Semester	abhinavmajumder53@gmail.com	9330450008	Offline	2026-09-21	13:30	Kaise Hua - Vishal Mishra	Pop, Classical, Rock		Yes				Exact	1:30–2:30 PM			
23 Sep 2026 00:00:15	Priyodarshani Nicola Paul	Computer Science	1st Semester	paulpnicola@gmail.com	8585089500	Offline	2026-09-21	13:30	First One - Astrid S	Pop, Soul, K-pop, R&B		Yes	School choir, school band, solo singing competition	Prefers Western music; self taught		Exact	1:30–2:30 PM			`;

/**
 * Exact supplied Band Audition Database (18 rows, 14 columns).
 */
export const SUPPLIED_BAND_TSV = `Timestamp	Full Name	Department	Year/Semester	Email	Phone Number	Instrument	Years of Experience	Video Link	Performed With Band Before	Previous Experience	Preferred Genre	Other Instruments	Anything Else
9/7/2026 7:21:01	Mohul Chatterjee	B.Com	Sem 1	mohulchatterjee621@gmail.com	9830500464	Keyboard/Piano	6	https://drive.google.com/drive/folders/1vsUP0ijWLwltlNhlwEXgOsG0R2ePn7nf	Yes	Dbl school band!	Rock, pop, metal, prog rock	No	
9/9/2026 14:14:09	Arijit Paul	Economics	2	arijit56paul@gmail.com	8820045400	Keyboard/Piano	4	https://www.instagram.com/reel/DRXod9CkiMK/	Yes				
9/9/2026 6:55:51	Joel Rai	English	1st	joelrai853@gmail.com	9832520544	Bass Guitar	6	https://www.instagram.com/reel/DQrhGFcD-CR/	Yes	Active band; played live shows three times	Rock, Metal, Pop Punk	Guitar	
9/9/2026 12:40:38	Pratyush Ghosh	B.Com	2nd Semester	ghoshkoyel83@gmail.com	9836782598	Drums	3	https://drive.google.com/drive/folders/1l9Qv0wYFjUblEIKse4dfhvHPOJFAyT-r	Yes	Umang 25; Xavotsav 25; Srijan 26	Rock, Blues, Pop, Fusion	Cajon, other percussion	
9/12/2026 4:59:42	Dhrubaraj Das	Mathematics	SEM1	dasdhrubaraj155@gmail.com	8918393168	Drums	6	https://drive.google.com/file/d/182qGcfqKKzpxPO1oQs1FqROo6zBGT_B5/view	Yes	School band	Rock		
9/12/2026 8:44:32	Vanessa Cindrala Baidya	BBA Hons	1st year, semester 1	vanebaidya@gmail.com	7059233375	Beatboxing	4	https://drive.google.com/drive/folders/1h2xNOMSiP8Bl_RgEOy_HsJkvX4g9b9Zi	Yes	Church band performances; duo with rapper at 2 Mins to Fame; won first prize	Rock	None	Self-taught beatboxer
9/12/2026 10:26:22	Arnab Nandan	B.Com	Semester 1	nandanarnab@gmail.com	9073105352	Electric Guitar	6	https://drive.google.com/file/d/1No8wOqx8JjFqqBnZohfNciyLXnfKQaHf/view	Yes	Ex-Lead Guitar South Point School band; WOB BOSCO 2k26 winners; Fibonacci; CYM S9 qualifiers; SaReGaMa	Rock, Classical Rock, Metal, 80s Glam Rock/Metal	Drums	
9/13/2026 14:26:49	Sourit Naskar	History	Semester 2	itzzsourit@gmail.com	7980717700	Electric Guitar	6	https://drive.google.com/drive/folders/1GI-Zr1aqD8dROkskoswLUbjpyhYODaX0	Yes		Grunge, Rock, Thrash Metal, Heavy Metal, Nu Metal		
9/14/2026 11:30:46	Bedanta Mahara	Commerce	Semester 1	bedantamahara16@gmail.com	7980200689	Electric Guitar	3	https://drive.google.com/file/d/115sRCp9FpQvScQZfpJxSCLFh-GIy1lmr/view	Yes		Rock		
9/14/2026 11:31:01	Arunava Bose	History	1	arunavastudies@gmail.com	8017481524	Ukulele	3	https://youtu.be/t4qWeYmQ_1E	Yes	Music school performances; locality-sponsored stage; original compositions	Country, Rock, Folk, Pop	Guitar, Piano, Harmonica	Western music theory; composes original music; trains juniors
9/14/2026 11:31:46	Bedanta Mahara	Commerce	Semester 1	bedantamahara16@gmail.com	7980200689	Electric Guitar	3	https://drive.google.com/file/d/115sRCp9FpQvScQZfpJxSCLFh-GIy1lmr/view	Yes		Rock		
9/14/2026 16:04:09	Aaryan Cevin Gupta	English	1st Year 1st Sem	aaryanceving@gmail.com	7439444784	Electric Guitar	3	https://drive.google.com/file/d/1WPUejiH39bUFbhbmgy9p1V7PiObJNH6G/view	Yes	School band	Rock and Blues	Bass	
9/15/2026 7:51:30	Aditya Swarup Das	B.Com	2	adityaswarupdas@gmail.com	9439584785	Keyboard/Piano	6	https://drive.google.com/file/d/1B5B6-n6SNI6F07HJ-j4bYZq_JpUuGNyR/view	Yes	Inter-school and intra-school tournaments; solo and band performances	Guitar		
9/15/2026 9:23:04	Aryen Mondal	BBA	1st Semester	aryen9016@gmail.com	9038883627	Acoustic Guitar	2	https://drive.google.com/file/d/1w5rb1-yXqiVvhlVdx_3g8dI2kLBJF2Yq/view	No			Clapbox	Self-taught; eager to learn
9/15/2026 9:40:04	Ayushree Barman	Zoology	Semester 1	ayushreebarman0619@gmail.com	7439993914	Acoustic Guitar	3	https://drive.google.com/file/d/1T29agzvSrwQtx340_r9yzI9edGlaDI2h/view	Yes	Guitarist in Enigma school band; X-uberance; Confluence; World Music Day; school annual celebration	Rock, Pop, Indie	Electric Guitar	
9/15/2026 10:26:29	Shriparna Banik	B.Com Hons	Semester I	shriparnabanik@gmail.com	7604008100	Acoustic Guitar	4	https://drive.google.com/file/d/1_TqCJaGvhYWa4N2ql2uTJP1RrKC84EBR/view	Yes	Played with senior guitarist of institution			Junior Diploma in Acoustic Guitar
9/15/2026 11:12:59	Aayush Das	B.Com	1st Semester	aayushd023@gmail.com	9477528676	Cajón/Percussion	6	https://drive.google.com/file/d/1ZPMKftwIRIxwGk-ilCUgPiP5QdFJk195/view	Yes	Inter-school fest	Indian Folk, Pop, Fusion	Tabla, Flute	Can adapt to different genres
9/11/2026 14:59:27	Supriya Chakraborty	Polsxi	Sem 69	supriya33ch@gmail.com	582222777444	Vocal	1	https://youtu.be/1dMK-6gMemo	No		Honolulu	Bhepu	Ami pari na amai chere dao`;

/**
 * Exact supplied Farewell Contribution Database (13 retained rows; Ady, Rishav, and
 * Supriyo Chakraborty excluded; 2 blank/incomplete rows noted from original 15 entries).
 */
export const SUPPLIED_FAREWELL_TSV = `Timestamp	Receipt ID	Name	Phone	Amount	UPI ID	Payment Screenshot	Status	Checked
9/15/2026 12:46:43	FE-20260915-124642-EC666D	Anik Nath	9674937614	50	8001192259@ybl	https://drive.google.com/file/d/1_pKEAenYYXuSij8xiFGZc966YgyARH_V/view?usp=drivesdk	Submitted	Yes
9/17/2026 22:05:48	FE-20260917-220548-E9A83A	Abhinav Majumder	9330450008	50	8001192259@ybl	https://drive.google.com/file/d/18_7VGntMZDCXN9ztICBx8iPdwxnbJAS2/view?usp=drivesdk	Submitted	Yes
9/17/2026 22:05:48	FE-20260917-220548-E9A83A	Swapneel Bhowmick	9123318923	50	8001192259@ybl	confirmed	Submitted	Yes
9/17/2026 22:51:19	FE-20260917-225118-E7A43B	Arjya Chanda	8670193214	50	8001192259@ybl	https://drive.google.com/file/d/120SyFlUyh6HPEaXxsRM35vYKCl0kuA-o/view?usp=drivesdk	Submitted	Yes
9/18/2026 10:14:49	FE-20260918-101448-925362	Angana Panda	8918114710	50	8001192259@ybl	https://drive.google.com/file/d/1AjXeX55gkuz7uymEhbJ9Cy_RW2wiCdb5/view?usp=drivesdk	Submitted	Yes
9/19/2026 22:47:46	FE-20260919-224746-00FF3C	Sourit Naskar	7980717700	50	8001192259@ybl	https://drive.google.com/file/d/1mZfXmJz8lC8KCIuIxkOhMKRptjBROmiu/view?usp=drivesdk	Submitted	Yes
9/19/2026 22:48:44	FE-20260919-224843-A9B319	Mohul Chatterjee	9830500464	50	8001192259@ybl	https://drive.google.com/file/d/18ABS6k_BR38YQd_cuiuyj0BicLwtGrqd/view?usp=drivesdk	Submitted	Yes
9/19/2026 23:03:13	FE-20260919-230313-EEA173	Shreya Mitra	7549636827	50	8001192259@ybl	https://drive.google.com/file/d/1zqcgWRSfU1fe9iJZyP8U89kXgKUuA42w8/view?usp=drivesdk	Submitted	
9/19/2026 23:09:54	FE-20260919-230953-133047	Arunava Bose	8017481524	50	8001192259@ybl	https://drive.google.com/file/d/1X2FaUmUf-4zEhF2DP4dTWxglcNs7CDAI/view?usp=drivesdk	Submitted	
9/20/2026 11:08:16	FE-20260920-110815-EBA07E	Ujjyani Das	7439303538	50	8001192259@ybl	https://drive.google.com/file/d/1-bkFb3yj5D7eUS_KyVgaQ0s1vlhNkr0o/view?usp=drivesdk	Submitted	
9/20/2026 19:17:49	FE-20260920-191748-72300E	Sumit Gurung	916290236662	50	8001192259@ybl	https://drive.google.com/file/d/1EyWs9RRuUMVPcTJMB_KSJFHTmCnOKF0w/view?usp=drivesdk	Submitted	
9/22/2026 23:29:06	FE-20260922-232905-E91A78	Pratyush Ghosh	9836782598	50	8001192259@ybl	https://drive.google.com/file/d/1snlE0KDFcMH3aZrLShiZRHO-7KGb_ou-/view?usp=drivesdk	Submitted	
9/23/2026 11:34:56	FE-20260923-113455-3592AE	Yajnaseni Das	9831526559	50	8001192259@ybl	https://drive.google.com/file/d/1lYkWf-lD953bONdfKmIaQryrpNzQINPE/view?usp=drivesdk	Submitted	`;

function parseTsv(tsv: string): Record<string, string>[] {
  const lines = tsv.trim().split('\n');
  if (lines.length < 2) return [];
  const headers = lines[0].split('\t').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split('\t');
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = (cells[i] ?? '').trim();
    });
    return obj;
  });
}

function isUnusualPhone(normPhone: string): boolean {
  if (!normPhone) return true;
  // Standard Indian mobile numbers are +91 followed by 10 digits starting with 6-9
  return !/^\+91[6-9]\d{9}$/.test(normPhone);
}

export interface PrepopulatedDatasetBundle {
  participants: (Omit<ParticipantRecord, 'createdAt' | 'updatedAt'> & { id: string })[];
  auditions: (Omit<AuditionSubmission, 'createdAt' | 'updatedAt'> & { id: string })[];
  farewell: (Omit<FarewellContribution, 'createdAt' | 'updatedAt'> & { id: string })[];
  report: {
    vocalRows: number;
    bandRows: number;
    farewellRows: number;
    totalSourceRows: number;
    uniqueProfilesCreated: number;
    multiDatabaseParticipants: number;
    duplicateSubmissionsRetained: number;
    excludedInFarewellNote: number;
    incompleteInFarewellNote: number;
    flaggedForManualReview: number;
    linkedToExistingProfiles: number;
    crossMatchedNames: { name: string; phone: string; datasets: string[] }[];
  };
}

/**
 * Deterministically builds the unified Participant Profiles + preserved Vocal, Band,
 * and Farewell records using phone number as primary identifier while flagging
 * conflicts and preserving duplicate submissions verbatim.
 */
export function buildPrepopulatedBundle(): PrepopulatedDatasetBundle {
  const vocalRows = parseTsv(SUPPLIED_VOCAL_TSV);
  const bandRows = parseTsv(SUPPLIED_BAND_TSV);
  const farewellRows = parseTsv(SUPPLIED_FAREWELL_TSV);

  const participantsById = new Map<
    string,
    Omit<ParticipantRecord, 'createdAt' | 'updatedAt'> & { id: string; _conflicts: string[] }
  >();
  const auditions: (Omit<AuditionSubmission, 'createdAt' | 'updatedAt'> & { id: string })[] = [];
  const farewell: (Omit<FarewellContribution, 'createdAt' | 'updatedAt'> & { id: string })[] = [];

  // Pre-count Receipt IDs to flag shared/duplicate Receipt IDs in Farewell
  const receiptCounts = new Map<string, number>();
  for (const row of farewellRows) {
    const rid = row['Receipt ID'] || '';
    if (rid) receiptCounts.set(rid, (receiptCounts.get(rid) ?? 0) + 1);
  }

  let duplicateSubmissionsRetained = 0;
  let linkedToExistingProfiles = 0;

  const ensureParticipant = (params: {
    fullName: string;
    rawPhone: string;
    email?: string;
    department?: string;
    yearSemester?: string;
    sourceDatabase: string;
    extraFlag?: string;
    isDuplicateInSameDb: boolean;
  }) => {
    const normPhone = normalizePhoneNumber(params.rawPhone);
    const digitsKey = (normPhone || params.fullName).replace(/[^a-zA-Z0-9]/g, '').slice(-16) || 'unknown';
    const id = `part_${digitsKey}`;
    const normDept = normalizeDepartment(params.department);
    const normSem = normalizeSemester(params.yearSemester);

    const existing = participantsById.get(id);
    if (!existing) {
      const conflicts: string[] = [];
      if (isUnusualPhone(normPhone)) {
        conflicts.push(`Unusual phone number format (${params.rawPhone || 'blank'}) — verify manually.`);
      }
      if (params.extraFlag) conflicts.push(params.extraFlag);

      participantsById.set(id, {
        id,
        fullName: params.fullName,
        phone: params.rawPhone,
        normalizedPhone: normPhone,
        email: params.email || '',
        college: 'Scottish Church College',
        department: params.department || '',
        normalizedDepartment: normDept,
        yearSemester: params.yearSemester || '',
        normalizedSemester: normSem,
        sourceDatabases: [params.sourceDatabase],
        linkedUserId: '',
        matchStatus: conflicts.length > 0 ? 'needs_review' : 'auto_matched',
        duplicateFlagReason: conflicts.join(' | ').slice(0, 400),
        mergedIntoId: '',
        totalEvents: 1,
        _conflicts: conflicts,
      });
      return { id, matchStatus: conflicts.length > 0 ? ('needs_review' as const) : ('auto_matched' as const) };
    }

    // Linked to existing profile — NEVER overwrite non-empty existing data!
    linkedToExistingProfiles += 1;
    if (!existing.sourceDatabases.includes(params.sourceDatabase)) {
      existing.sourceDatabases.push(params.sourceDatabase);
    }
    if (!params.isDuplicateInSameDb) {
      existing.totalEvents += 1;
    }

    if (!areNamesSimilar(existing.fullName, params.fullName)) {
      existing._conflicts.push(`Conflicting name: "${existing.fullName}" vs "${params.fullName}".`);
    }
    if (
      params.email &&
      existing.email &&
      params.email.toLowerCase() !== existing.email.toLowerCase()
    ) {
      existing._conflicts.push(`Alternate email preserved: ${params.email}.`);
    } else if (!existing.email && params.email) {
      existing.email = params.email;
    }
    if (!existing.department && params.department) {
      existing.department = params.department;
      existing.normalizedDepartment = normDept;
    }
    if (
      params.yearSemester &&
      existing.yearSemester &&
      normalizeSemester(params.yearSemester) !== normalizeSemester(existing.yearSemester)
    ) {
      existing._conflicts.push(
        `Conflicting semester: "${existing.yearSemester}" vs "${params.yearSemester}".`,
      );
    } else if (!existing.yearSemester && params.yearSemester) {
      existing.yearSemester = params.yearSemester;
      existing.normalizedSemester = normSem;
    }
    if (params.extraFlag && !existing._conflicts.includes(params.extraFlag)) {
      existing._conflicts.push(params.extraFlag);
    }

    if (existing._conflicts.length > 0) {
      existing.matchStatus = 'needs_review';
      existing.duplicateFlagReason = Array.from(new Set(existing._conflicts))
        .join(' | ')
        .slice(0, 400);
    }

    return {
      id,
      matchStatus: existing._conflicts.length > 0 ? ('needs_review' as const) : ('auto_matched' as const),
    };
  };

  // 1. Vocal Auditions (23 rows)
  const seenVocalPhones = new Map<string, string>();
  vocalRows.forEach((row, idx) => {
    const fullName = row['Full Name'];
    const rawPhone = row['Phone Number'];
    if (isExcludedName(fullName)) return;

    const normPhone = normalizePhoneNumber(rawPhone);
    const sourceRecordId = `VOC-${String(idx + 1).padStart(2, '0')}`;
    const isDuplicate = Boolean(normPhone && seenVocalPhones.has(normPhone));
    const duplicateOfRef = isDuplicate ? seenVocalPhones.get(normPhone) ?? '' : '';
    if (isDuplicate) duplicateSubmissionsRetained += 1;

    const { id: participantId, matchStatus } = ensureParticipant({
      fullName,
      rawPhone,
      email: row['Email'],
      department: row['Department'],
      yearSemester: row['Year/Semester'],
      sourceDatabase: 'vocal_auditions_2026',
      isDuplicateInSameDb: isDuplicate,
    });

    if (normPhone && !seenVocalPhones.has(normPhone)) {
      seenVocalPhones.set(normPhone, sourceRecordId);
    }

    const rawReviews = row['Reviews'] || '';
    const rawStatusNote = row['Status Note'] || '';
    // Note: in the supplied TSV, column 20 is Needs Backing Track and column 21 is Reviews;
    // preserve exact values as provided without inventing missing details.
    auditions.push({
      id: `aud_vocal_${String(idx + 1).padStart(2, '0')}`,
      sourceDatabase: 'vocal_auditions_2026',
      sourceRecordId,
      originalTimestamp: row['Timestamp'],
      track: 'vocal',
      userId: '',
      participantId,
      fullName,
      phone: rawPhone,
      normalizedPhone: normPhone,
      email: row['Email'],
      department: row['Department'],
      normalizedDepartment: normalizeDepartment(row['Department']),
      yearSemester: row['Year/Semester'],
      normalizedSemester: normalizeSemester(row['Year/Semester']),
      auditionMode: row['Audition Mode'],
      preferredDate: row['Preferred Date'],
      preferredTime: row['Preferred Time'],
      preferredTimeReadable: row['Preferred Time (Readable)'],
      customPreferredTime: row['Custom Preferred Time'],
      slotRequestType: row['Slot Request Type'],
      needsBackingTrack: row['Needs Backing Track'],
      backingTrackDetails: '',
      song: row['Song'],
      preferredGenre: row['Preferred Genre'],
      vocalRange: row['Vocal Range'],
      performedBefore: row['Performed Before'],
      previousExperience: row['Previous Experience'],
      anythingElse: row['Anything Else'],
      statusNote: rawStatusNote,
      reviews: rawReviews,
      auditionResult: '',
      finalSelection: '',
      instrument: '',
      otherInstruments: '',
      yearsOfExperience: '',
      videoLink: '',
      isDuplicate,
      duplicateOfRef,
      status: 'submitted',
      matchStatus,
      reviewerNotes: isDuplicate ? `Preserved repeated Vocal submission (first: ${duplicateOfRef}).` : '',
    });
  });

  // 2. Band Auditions (18 rows)
  const seenBandPhones = new Map<string, string>();
  bandRows.forEach((row, idx) => {
    const fullName = row['Full Name'];
    const rawPhone = row['Phone Number'];
    if (isExcludedName(fullName)) return;

    const normPhone = normalizePhoneNumber(rawPhone);
    const sourceRecordId = `BND-${String(idx + 1).padStart(2, '0')}`;
    const isDuplicate = Boolean(normPhone && seenBandPhones.has(normPhone));
    const duplicateOfRef = isDuplicate ? seenBandPhones.get(normPhone) ?? '' : '';
    if (isDuplicate) duplicateSubmissionsRetained += 1;

    const unusualSupriya =
      fullName.toLowerCase().includes('supriya chakraborty') ||
      (row['Department'] || '').toLowerCase() === 'polsxi' ||
      (row['Year/Semester'] || '').toLowerCase() === 'sem 69';

    const extraFlag = unusualSupriya
      ? 'Unusual department ("Polsxi"), semester ("Sem 69"), and phone format — flagged for manual verification.'
      : undefined;

    const { id: participantId, matchStatus } = ensureParticipant({
      fullName,
      rawPhone,
      email: row['Email'],
      department: row['Department'],
      yearSemester: row['Year/Semester'],
      sourceDatabase: 'band_auditions_2026',
      extraFlag,
      isDuplicateInSameDb: isDuplicate,
    });

    if (normPhone && !seenBandPhones.has(normPhone)) {
      seenBandPhones.set(normPhone, sourceRecordId);
    }

    auditions.push({
      id: `aud_band_${String(idx + 1).padStart(2, '0')}`,
      sourceDatabase: 'band_auditions_2026',
      sourceRecordId,
      originalTimestamp: row['Timestamp'],
      track: 'band',
      userId: '',
      participantId,
      fullName,
      phone: rawPhone,
      normalizedPhone: normPhone,
      email: row['Email'],
      department: row['Department'],
      normalizedDepartment: normalizeDepartment(row['Department']),
      yearSemester: row['Year/Semester'],
      normalizedSemester: normalizeSemester(row['Year/Semester']),
      auditionMode: '',
      preferredDate: '',
      preferredTime: '',
      preferredTimeReadable: '',
      customPreferredTime: '',
      slotRequestType: '',
      needsBackingTrack: '',
      backingTrackDetails: '',
      song: '',
      preferredGenre: row['Preferred Genre'],
      vocalRange: '',
      instrument: row['Instrument'],
      otherInstruments: row['Other Instruments'],
      yearsOfExperience: row['Years of Experience'],
      videoLink: row['Video Link'],
      performedBefore: row['Performed With Band Before'],
      previousExperience: row['Previous Experience'],
      anythingElse: row['Anything Else'],
      statusNote: '',
      reviews: '',
      auditionResult: '',
      finalSelection: '',
      isDuplicate,
      duplicateOfRef,
      status: 'submitted',
      matchStatus: unusualSupriya ? 'needs_review' : matchStatus,
      reviewerNotes: unusualSupriya
        ? 'Unusual department, semester, and phone number — review manually.'
        : isDuplicate
          ? `Preserved duplicate Band submission (first: ${duplicateOfRef}).`
          : '',
    });
  });

  // 3. Farewell Contributions (13 retained rows)
  const seenFarewellPhones = new Map<string, string>();
  farewellRows.forEach((row, idx) => {
    const fullName = row['Name'];
    const rawPhone = row['Phone'];
    if (isExcludedName(fullName)) return;

    const normPhone = normalizePhoneNumber(rawPhone);
    const receiptId = row['Receipt ID'];
    const sourceRecordId = `FAR-${String(idx + 1).padStart(2, '0')}`;
    const isDuplicate = Boolean(normPhone && seenFarewellPhones.has(normPhone));
    const duplicateOfRef = isDuplicate ? seenFarewellPhones.get(normPhone) ?? '' : '';
    const sharedReceipt = Boolean(receiptId && (receiptCounts.get(receiptId) ?? 0) > 1);
    const rawScreenshot = row['Payment Screenshot'] || '';
    const unverifiedProof = !rawScreenshot.startsWith('http');

    const flags: string[] = [];
    if (sharedReceipt) {
      flags.push(`Shared Receipt ID ${receiptId} appears on multiple Farewell rows.`);
    }
    if (unverifiedProof) {
      flags.push(`Payment proof reads "${rawScreenshot || 'blank'}" instead of a screenshot URL.`);
    }

    const { id: participantId } = ensureParticipant({
      fullName,
      rawPhone,
      sourceDatabase: 'farewell_final_encore_2026',
      extraFlag: flags.length > 0 ? flags.join(' ') : undefined,
      isDuplicateInSameDb: isDuplicate,
    });

    if (normPhone && !seenFarewellPhones.has(normPhone)) {
      seenFarewellPhones.set(normPhone, sourceRecordId);
    }

    const amount = Number((row['Amount'] || '50').replace(/[^0-9.]/g, '')) || 50;
    const isChecked = (row['Checked'] || '').toLowerCase() === 'yes';

    farewell.push({
      id: `far_${String(idx + 1).padStart(2, '0')}`,
      sourceDatabase: 'farewell_final_encore_2026',
      sourceRecordId,
      originalTimestamp: row['Timestamp'],
      eventTitle: 'The Final Encore — Farewell for Deepam Da',
      linkedUserId: '',
      participantId,
      fullName,
      phone: rawPhone,
      normalizedPhone: normPhone,
      amountInr: amount,
      upiId: row['UPI ID'] || '8001192259@ybl',
      paidToUpi: row['UPI ID'] || '8001192259@ybl',
      receiptId,
      screenshotUrl: rawScreenshot,
      checked: isChecked,
      isDuplicate: isDuplicate || sharedReceipt,
      duplicateOfRef: duplicateOfRef || (sharedReceipt ? receiptId : ''),
      status: sharedReceipt || unverifiedProof ? 'flagged' : 'pending_verification',
      matchStatus: sharedReceipt || unverifiedProof ? 'needs_review' : 'auto_matched',
      adminNotes: flags.join(' '),
    });
  });

  const participants = Array.from(participantsById.values()).map(({ _conflicts, ...rest }) => rest);
  const crossMatched = participants
    .filter((p) => p.sourceDatabases.length > 1)
    .map((p) => ({
      name: p.fullName,
      phone: p.phone || p.normalizedPhone || '',
      datasets: p.sourceDatabases,
    }));

  return {
    participants,
    auditions,
    farewell,
    report: {
      vocalRows: vocalRows.length,
      bandRows: bandRows.length,
      farewellRows: farewellRows.length,
      totalSourceRows: vocalRows.length + bandRows.length + farewellRows.length,
      uniqueProfilesCreated: participants.length,
      multiDatabaseParticipants: crossMatched.length,
      duplicateSubmissionsRetained,
      excludedInFarewellNote: 3, // Ady, Rishav, Supriyo Chakraborty
      incompleteInFarewellNote: 2, // Noted by user from original 15 entries
      flaggedForManualReview: participants.filter((p) => p.matchStatus === 'needs_review').length,
      linkedToExistingProfiles,
      crossMatchedNames: crossMatched,
    },
  };
}
