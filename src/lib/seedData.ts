import type { ClubEvent } from './types';

/**
 * Authentic club events catalog with zero AI-generated stock imagery and zero
 * fabricated participant records.
 */
export const CATALOG_EVENTS: ClubEvent[] = [
  {
    id: 'winter-music-festival-2026',
    title: 'Winter Music Festival 2026',
    category: 'competition',
    year: 2026,
    dateLabel: 'Five-Day Festival · Winter Season',
    venue: 'Scottish Church College Main Auditorium & Heritage Lawn',
    collaboration: 'Western Music Club × Eastern Music Club',
    shortSummary:
      'A five-day inter-collegiate singing competition bringing together Western and Eastern vocal traditions across solo, duet, and acoustic stages.',
    description:
      'Co-hosted by the Western Music Club and Eastern Music Club of Scottish Church College, the Winter Music Festival celebrates musical dialogue across five curated days — from preliminary video evaluations and genre showcases to live grand finales judged by guest musicians and alumni.',
    highlights: [
      'Five consecutive days of curated live vocal rounds',
      'Joint curatorial collaboration between Western & Eastern Music Clubs',
      'Categories spanning Contemporary, Indie, Rock, Jazz, Semi-Classical & Fusion',
      'Verified digital certificates for finalists, winners, and volunteers',
    ],
    results: [],
    sourceSystem: 'Live Portal',
    registrationOpen: true,
    published: true,
    featured: true,
  },
  {
    id: 'vocal-auditions-2026',
    title: 'Vocal Auditions 2026',
    category: 'audition',
    year: 2026,
    dateLabel: '19–21 September 2026',
    venue: 'Sri Abhay Charan De Seminar Hall & Google Meet',
    collaboration: 'Western Music Club',
    shortSummary:
      'Annual vocalist intake open to 1st and 2nd Semester students — offline in person at the Seminar Hall and online over Google Meet.',
    description:
      'Originally hosted on westernmusicclubbandauditions.netlify.app. 1st Semester candidates auditioned offline at Sri Abhay Charan De Seminar Hall (21 September, 1:30–2:30 PM), while 2nd Semester students chose between online Google Meet slots (19–20 September, 8–10 PM) or offline. Preserves all 21 original submission and review fields.',
    highlights: [
      'Dedicated 15-minute live slot booking per vocalist',
      'Custom preferred time requests and backing-track requirements preserved',
      'Internal status notes and panel reviews restricted to administrators',
    ],
    results: [],
    sourceSystem: 'westernmusicclubbandauditions.netlify.app (Vocal DB)',
    registrationOpen: false,
    published: true,
    featured: false,
  },
  {
    id: 'band-auditions-2026',
    title: 'Band Auditions 2026',
    category: 'audition',
    year: 2026,
    dateLabel: 'September 2026',
    venue: 'Online Video Submission Review',
    collaboration: 'Western Music Club',
    shortSummary:
      'Online audition track for instrumentalists across Electric Guitar, Acoustic Guitar, Bass, Keys, Drums, Cajón, Violin, Saxophone, and more.',
    description:
      'Hosted alongside Vocal Auditions on westernmusicclubbandauditions.netlify.app as a dedicated second database. Musicians submitted unlisted YouTube, Google Drive, or Dropbox performance links along with experience details, preferred genres, and secondary instruments for panel evaluation.',
    highlights: [
      'Nine instrument categories plus multi-instrumentalist tracking',
      'Instrument-wise filtering to explore potential band combinations',
      'Duplicate submissions preserved with original timestamps and linked to unified profiles',
    ],
    results: [],
    sourceSystem: 'westernmusicclubbandauditions.netlify.app (Band DB)',
    registrationOpen: false,
    published: true,
    featured: false,
  },
  {
    id: 'final-encore-farewell-2026',
    title: 'The Final Encore — Farewell for Deepam Da',
    category: 'farewell',
    year: 2026,
    dateLabel: '24 September 2026 · 12:30 PM',
    venue: 'JB 9, Scottish Church College',
    collaboration: 'Western Music Club',
    shortSummary:
      'One last gathering, one last chorus, and a heartfelt farewell tribute for Secretary Deepam Malakar.',
    description:
      'Originally organised through eventcontributions.netlify.app with ₹50 community contributions supporting cake, stage arrangements, and farewell keepsakes via UPI (8001192259@ybl). Preserves Receipt IDs, payment screenshots, Checked status, and admin-only payment verification.',
    highlights: [
      'Honouring Secretary Deepam Malakar',
      'Intimate acoustic evening hosted at JB 9',
      'Exact Receipt IDs and screenshot evidence preserved for treasurer verification',
    ],
    results: [],
    sourceSystem: 'eventcontributions.netlify.app (Farewell DB)',
    registrationOpen: false,
    published: true,
    featured: false,
  },
];

export const WINTER_FESTIVAL_SCHEDULE = [
  {
    day: 'Day 01',
    title: 'Opening Overture & Acoustic Preliminaries',
    focus: 'Western Solo Vocals & Unplugged Entries',
    details: 'Opening ceremony by both club secretaries, welcome ensemble piece, and Round 1 acoustic performances.',
  },
  {
    day: 'Day 02',
    title: 'Eastern Horizons & Contemporary Voice',
    focus: 'Modern, Indie, Rabindra Sangeet & Fusion Crossover',
    details: 'Curated by the Eastern Music Club celebrating classical roots alongside contemporary arrangements.',
  },
  {
    day: 'Day 03',
    title: 'Harmony Sessions & Duet Showcase',
    focus: 'Collaborative Duets & Cross-Genre Arrangements',
    details: 'Participants pair across Western and Eastern traditions for live acoustic arrangement rounds.',
  },
  {
    day: 'Day 04',
    title: 'Semi-Finals Under the Dusk Lights',
    focus: 'Top Shortlisted Contestants & Alumni Jam',
    details: 'Extended live sets with house band accompaniment and guest jury critiques ahead of the finale.',
  },
  {
    day: 'Day 05',
    title: 'The Grand Finale & Recognition Night',
    focus: 'Final Showdown, Awards & Certificates',
    details: 'Final championship round, combined Western–Eastern showcase, winner announcements, and formal certificate distribution.',
  },
];

export const WINTER_FESTIVAL_FAQS = [
  {
    q: 'Who can participate in the Winter Music Festival?',
    a: 'Undergraduate and postgraduate students across recognised colleges and universities may register. Inter-college participants must mention their institution name during registration.',
  },
  {
    q: 'What video formats are accepted for the audition upload?',
    a: 'Upload a clear singing performance video (MP4, MOV, or WebM, up to 100 MB) without heavy studio autotune or pitch correction. An unlisted YouTube or Google Drive link is also supported if your connection prefers link submission.',
  },
  {
    q: 'How do I receive my registration ID and track my status?',
    a: 'As soon as you submit the form, a unique Registration ID (WMF-2026-XXXXXX) is issued and linked directly to your member profile so you can follow review updates anytime.',
  },
  {
    q: 'Is there a difference between Western and Eastern singing categories?',
    a: 'Yes — contestants may enter under Western Contemporary/Pop/Indie, Western Rock/Alternative, Eastern Semi-Classical/Modern, Acoustic Folk, or Cross-Tradition Fusion.',
  },
  {
    q: 'When are certificates issued?',
    a: 'Official participation, finalist, winner, and volunteer certificates are reviewed and issued by club administrators after the finale and become verifiable by unique Certificate ID.',
  },
];

export const BAND_INSTRUMENTS = [
  'Electric Guitar',
  'Acoustic Guitar',
  'Bass Guitar',
  'Keyboard/Piano',
  'Drums',
  'Cajón/Percussion',
  'Violin',
  'Saxophone',
  'Other',
];

export const DONATION_AMOUNTS = [10, 20, 50, 100, 200];

export const DONATION_PURPOSES = [
  'General Club Activities',
  'Music Equipment & Maintenance',
  'Winter Music Festival Production',
  'Workshops & Guest Sessions',
  'Stage Audio & Microphones',
  'Upcoming Student Initiatives',
];
