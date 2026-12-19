import { MEDIA_ASSETS } from './nigerianRoutes';

export const STORY_MEDIA = {
  safetyHighway: '/src/assets/images/story_safety_highway_1797472726084.webp',
  luxuryInterior: '/src/assets/images/story_luxury_interior_1797472724198.webp',
  securityBoarding: '/src/assets/images/story_security_boarding_1797472725018.webp',
  blogCorridor: '/src/assets/images/blog_campus_corridor_1797472725058.webp',
} as const;

export type BlogCategory =
  | 'Safety & Security'
  | 'Fleet & Luxury'
  | 'Student Travel'
  | 'Corridor Guides'
  | 'Driver Stories';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  authorName: string;
  authorRole: string;
  publishedAt: string;
  readMinutes: number;
  coverImage: string;
  corridorTag: string;
  paragraphs: string[];
  keyTakeaways: string[];
}

export interface ReviewItem {
  id: string;
  authorName: string;
  reviewerType: 'student' | 'driver';
  affiliation: string;
  corridor: string;
  vehicleClass: string;
  rating: number;
  headline: string;
  story: string;
  verifiedDate: string;
}

export interface ContactTicket {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  campus: string;
  topic: string;
  message: string;
  createdAt: string;
}

export interface CampusHub {
  id: string;
  university: string;
  terminalName: string;
  cityState: string;
  dispatchHours: string;
  helpline: string;
  corridorsServed: string[];
}

export const BLOG_CATEGORIES: BlogCategory[] = [
  'Safety & Security',
  'Fleet & Luxury',
  'Student Travel',
  'Corridor Guides',
  'Driver Stories',
];

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    id: 'post_01',
    slug: 'safe-semester-resumption-verified-campus-shuttles',
    title: 'Safe Semester Resumption: Why Campus-to-Campus Shuttles Outperform Roadside Parks',
    excerpt:
      'Every resumption week sees thousands of students navigating unpredictable interstate parks. Here is how locked gate pickups, GPS telemetry, and 4-digit boarding PINs reshape student safety.',
    category: 'Safety & Security',
    authorName: 'Dr. Oluwaseun Adeyemi',
    authorRole: 'Head of Corridor Safety & Operations',
    publishedAt: 'December 2026',
    readMinutes: 5,
    coverImage: STORY_MEDIA.securityBoarding,
    corridorTag: 'UNILAG · UI · OAU',
    paragraphs: [
      'Across Nigeria, the transition between academic sessions moves hundreds of thousands of students along major interstate corridors including Lagos–Ibadan, Abuja–Zaria, and Nsukka–Abuja. Historically, students lugging suitcases into busy roadside motor parks faced unverified touts, unscheduled diversions, and opaque pricing.',
      'CampusRide Nigeria replaces uncertainty with an audited terminal-to-terminal dispatch loop. Every departure begins inside designated university park bays—such as UNILAG Akoka Terminal, UI Main Gate Park, or UNIABUJA Campus Bay—where only verified matriculated students and pre-vetted drivers gain manifest access.',
      'Before an engine turns, both the passenger app and the driver console perform a cryptographic 4-digit boarding PIN handshake. This prevents impersonation, guarantees every seat on the manifest is accounted for, and activates continuous Google Maps GPS corridor monitoring visible to fleet safety coordinators.',
      'Students can also share live trip telemetry with parents or coursemates and rely on our offline boarding pass cache whenever mobile reception fluctuates across rural highway stretches.',
    ],
    keyTakeaways: [
      'Direct campus-gate boarding eliminates roadside park transfers and touts.',
      '4-digit digital PIN verification binds passenger identity to each vehicle manifest.',
      'Real-time GPS telemetry streams route progress directly to fleet safety desks.',
    ],
  },
  {
    id: 'post_02',
    slug: 'inside-executive-cabin-luxury-suvs-18-seater-coaches',
    title: 'Inside the Cabin: Engineering Quiet Comfort Across Long Nigerian Highways',
    excerpt:
      'From acoustic insulation and multi-zone climate control in our private luxury SUVs to wide-pitch seating in 18-seater shuttles, comfort changes how students arrive for exams.',
    category: 'Fleet & Luxury',
    authorName: 'Folake Ogunleye',
    authorRole: 'Fleet Experience Director',
    publishedAt: 'December 2026',
    readMinutes: 4,
    coverImage: STORY_MEDIA.luxuryInterior,
    corridorTag: 'LAG-IFE · LAG-BEN',
    paragraphs: [
      'Arriving in Ibadan, Ile-Ife, or Benin City exhausted after five hours in cramped seating disrupts the entire first week of lectures. When we designed the CampusRide fleet tiers, interior ergonomics ranked alongside mechanical inspection.',
      'Our Private Luxury Car Hire tier deploys late-model executive SUVs and saloons featuring stitched leather seating, independent rear climate vents, high-output USB-C charging ports, and quiet cabin damping built for studying or resting en route.',
      'Equally important, our flagship 18-Seater Campus Shuttle Buses reject overcrowding. Every high-roof Toyota Hiace and Ford Transit in active service enforces single-passenger seat geometry, dedicated luggage bays for one full suitcase, and dual-evaporator air conditioning calibrated for midday Nigerian heat.',
    ],
    keyTakeaways: [
      'Every fleet vehicle undergoes weekly HVAC and cabin suspension audits.',
      'Zero standing or aisle-stool passengers across all 18-seater interstate runs.',
      'Executive SUVs include onboard Wi-Fi hotspots and silent cabin glazing.',
    ],
  },
  {
    id: 'post_03',
    slug: 'zero-signal-resilience-offline-boarding-abuja-zaria',
    title: 'Zero-Signal Resilience: Boarding Without Data Along the Abuja–Zaria Corridor',
    excerpt:
      'Interstate highways do not guarantee uninterrupted 4G coverage. Learn how our Progressive Web App caches boarding passes and queues bookings locally for automatic sync.',
    category: 'Corridor Guides',
    authorName: 'Ibrahim Danjuma',
    authorRole: 'Lead Transit Systems Architect',
    publishedAt: 'November 2026',
    readMinutes: 6,
    coverImage: STORY_MEDIA.safetyHighway,
    corridorTag: 'ABJ-ZAR · NSK-ABJ',
    paragraphs: [
      'Digital ticketing fails the moment a student reaches a campus junction with edge-only connectivity or zero cellular bars along highway stretches between Abuja and Zaria. A travel platform built for Nigeria must assume intermittent connectivity from day one.',
      'CampusRide stores verified trip tickets, seat manifests, and 4-digit boarding PINs directly inside encrypted browser storage backed by a full Service Worker cache. Even in airplane mode, riders pull up crisp boarding credentials instantly at the park gate.',
      'If a booking is initiated during a signal drop, our offline outbox captures the encrypted reservation locally and synchronizes cleanly to Firestore the instant 3G or 4G returns—never double-charging or losing your seat priority.',
    ],
    keyTakeaways: [
      'Full PWA installability loads campus schedules even without network bars.',
      'Digital 4-digit boarding PINs remain readable offline at highway checkpoints.',
      'Queued requests sync automatically to Cloud Firestore upon signal recovery.',
    ],
  },
  {
    id: 'post_04',
    slug: 'fare-splitting-luxury-charter-price-of-bus-seat',
    title: 'How Wallet Fare Splitting Makes Private Executive Cars Accessible on a Student Budget',
    excerpt:
      'Four coursemates travelling from UNILAG to UI or OAU can charter a door-to-door executive car and settle equal shares directly through the integrated Naira wallet.',
    category: 'Student Travel',
    authorName: 'Chisom Nwankwo',
    authorRole: 'Student Community Lead',
    publishedAt: 'November 2026',
    readMinutes: 4,
    coverImage: MEDIA_ASSETS.luxuryHire,
    corridorTag: 'All 8 Corridors',
    paragraphs: [
      'Hiring a private executive vehicle used to mean front-loading the entire charter cost onto one student and chasing bank transfers for weeks afterward. Most students defaulted back to crowded roadside buses even when travelling in study groups.',
      'Our integrated Naira Wallet introduces instant peer-to-peer fare splitting for up to four riders. The lead student creates a ride charter, enters up to three coursemate emails, and locks the booking with transparent per-person accounting.',
      'Combined with the 15% verified Matriculation ID subsidy on eligible corridors, group travel delivers executive door-to-door comfort at a per-rider cost remarkably close to standard park fares.',
    ],
    keyTakeaways: [
      'Split charters up to 4 ways with automated settlement tracking.',
      '15% verified student subsidy applies automatically once Matric ID is approved.',
      'Zero hidden park surcharges—exact Naira breakdown displayed upfront.',
    ],
  },
  {
    id: 'post_05',
    slug: 'driver-safety-standards-five-point-inspection-pin',
    title: 'Inside Our Driver Standards: 5-Point Pre-Trip Checks and Reliable Fleet Earnings',
    excerpt:
      'Great journeys rely on respected drivers. See how CampusRide captains complete pre-departure inspections, verify riders via PIN, and receive transparent 85% trip settlements.',
    category: 'Driver Stories',
    authorName: 'Tunde Bakare',
    authorRole: 'Senior Fleet Captain · LAG-IBD',
    publishedAt: 'October 2026',
    readMinutes: 5,
    coverImage: MEDIA_ASSETS.bus18,
    corridorTag: 'UNILAG ↔ UI',
    paragraphs: [
      'Before any driver accepts an interstate dispatch on the CampusRide console, our operations desk verifies their FRSC license, roadworthiness documentation, comprehensive passenger insurance, and live vehicle condition.',
      'From the driver perspective, CampusRide eliminates empty return deadheads and terminal negotiation stress. Digital manifests show exact student counts, luggage expectations, and pre-funded wallet settlements before departure.',
      'With an industry-leading 85% driver take-home share and transparent per-trip dashboards, captains focus 100% on calm, defensive highway driving and courteous campus service.',
    ],
    keyTakeaways: [
      'Every captain completes verified license and highway safety orientation.',
      'Drivers retain 85% of settled fares with clear ledger histories.',
      'Dedicated Master Admin operations desk monitors live route health.',
    ],
  },
  {
    id: 'post_06',
    slug: 'lagos-to-ife-ibadan-travel-checklist-freshers',
    title: 'Lagos to Ibadan & Ile-Ife: The Complete First-Time Student Transit Checklist',
    excerpt:
      'Preparing for your first semester at UI or OAU? Pack smart, verify your student profile early, and time your morning departure for a stress-free highway run.',
    category: 'Student Travel',
    authorName: 'Zainab Abdullahi',
    authorRole: 'Campus Ambassador · OAU Ile-Ife',
    publishedAt: 'October 2026',
    readMinutes: 4,
    coverImage: STORY_MEDIA.blogCorridor,
    corridorTag: 'LAG-IFE · LAG-IBD',
    paragraphs: [
      'Leaving Lagos for your first semester at the University of Ibadan or Obafemi Awolowo University is an unforgettable milestone. Planning your departure between 6:30 AM and 8:30 AM avoids peak expressway congestion and ensures daylight arrival at your hostel gate.',
      'Upload your jamb/matriculation number in the CampusRide onboarding screen 48 hours ahead of travel so our verification desk unlocks your 15% student fare discount before checkout.',
      'Top up your Naira wallet the evening prior, invite friends sharing your hostel direction to split a Budget Ride-Share Sedan, and save the installed web app to your home screen for effortless offline boarding.',
    ],
    keyTakeaways: [
      'Complete Student ID verification 48 hours early for the 15% discount.',
      'Morning campus terminal departures reach Ibadan and Ile-Ife before dusk.',
      'Keep one main suitcase plus one cabin backpack for rapid park loading.',
    ],
  },
];

export const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: 'rev_st_01',
    authorName: 'Adebisi Oluwafemi',
    reviewerType: 'student',
    affiliation: '400L Mechanical Engineering · UNILAG',
    corridor: 'UNILAG Akoka → UI Ibadan',
    vehicleClass: '18-Seater Shuttle Bus',
    rating: 5,
    headline: 'Zero park touts and crisp AC the entire Lagos–Ibadan run',
    story:
      'I used to queue two hours at Berger under the sun before catching a bus to Ibadan. Last month I verified my matric ID, paid ₦4,080 with the 15% student discount, boarded right inside Akoka with my 4-digit PIN, and arrived at UI Main Gate in 2 hours 10 minutes.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'rev_st_02',
    authorName: 'Hauwa Suleiman',
    reviewerType: 'student',
    affiliation: '300L Medicine · ABU Zaria',
    corridor: 'UNIABUJA → ABU Samaru',
    vehicleClass: 'Budget Ride-Share Sedan',
    rating: 5,
    headline: 'My parents watched my live GPS all the way to Samaru',
    story:
      'Travelling the Abuja–Zaria highway used to worry my family. With CampusRide, I matched with three fellow medical students in a clean Camry Hybrid, kept our offline boarding pass ready during a brief network dip, and felt genuinely protected from gate to gate.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'rev_st_03',
    authorName: 'Kelechi Eze',
    reviewerType: 'student',
    affiliation: 'Final Year Law · UNN Nsukka',
    corridor: 'UNN Nsukka → UNIABUJA Utako',
    vehicleClass: 'Private Luxury Car Hire',
    rating: 5,
    headline: 'Split an executive SUV 4 ways after bar finals prep',
    story:
      'Three coursemates and I had heavy luggage returning to Abuja. Instead of squeezing into roadside minivans, we chartered the Private Luxury SUV through Fare Split in the wallet. Quiet leather cabin, Wi-Fi on board, and effortless door-to-door drop-off.',
    verifiedDate: 'November 2026',
  },
  {
    id: 'rev_st_04',
    authorName: 'Temilade Arowolo',
    reviewerType: 'student',
    affiliation: '200L Architecture · OAU Ile-Ife',
    corridor: 'UNILAG → OAU Campus Gate',
    vehicleClass: '18-Seater Shuttle Bus',
    rating: 5,
    headline: 'Offline boarding saved me when my network dropped at Ife gate',
    story:
      'My data bundle expired right before boarding check. Because I installed the CampusRide app on my phone, my 4-digit PIN and seat manifest opened instantly offline so the captain checked me in without delay.',
    verifiedDate: 'November 2026',
  },
  {
    id: 'rev_dr_01',
    authorName: 'Tunde Bakare',
    reviewerType: 'driver',
    affiliation: 'Senior Fleet Captain · 142 Trips Completed',
    corridor: 'Lagos ↔ Ibadan Corridor',
    vehicleClass: 'Toyota Hiace 18-Seater High Roof',
    rating: 5,
    headline: 'Manifest certainty and 85% earnings transform daily operations',
    story:
      'Before joining CampusRide, waiting at motor parks meant hours of uncertainty and commission arguments. Now every passenger is pre-verified, wallet settlements clear cleanly after PIN boarding confirmation, and I retain 85% of every run.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'rev_dr_02',
    authorName: 'Amina Bello',
    reviewerType: 'driver',
    affiliation: 'Executive Chauffeur Partner · 64 Trips Completed',
    corridor: 'Lagos ↔ Ile-Ife Corridor',
    vehicleClass: 'Mercedes-Benz GLE Executive',
    rating: 5,
    headline: 'Respected riders, scheduled pickups, and live ops support',
    story:
      'Students booking our luxury charters treat the vehicle with respect because every rider profile is tied to their university matriculation record. The GPS console updates automatically and the operations desk always answers within seconds.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'rev_dr_03',
    authorName: 'Chidi Okafor',
    reviewerType: 'driver',
    affiliation: 'Ride-Share Partner · 89 Trips Completed',
    corridor: 'Abuja ↔ Zaria Corridor',
    vehicleClass: 'Toyota Camry Hybrid 2022',
    rating: 5,
    headline: 'Zero deadhead miles returning from Zaria campus',
    story:
      'The corridor dispatch matching fills both directions of my Abuja–Zaria run with verified university riders. My vehicle maintenance stays funded and the PIN boarding flow keeps every pickup orderly.',
    verifiedDate: 'November 2026',
  },
];

export const CAMPUS_HUBS: CampusHub[] = [
  {
    id: 'hub_lagos',
    university: 'University of Lagos (UNILAG)',
    terminalName: 'Akoka Main Gate Transit Pavilion',
    cityState: 'Yaba, Lagos State',
    dispatchHours: 'Mon–Sun · 05:30 AM – 06:30 PM',
    helpline: '+234 (0) 800-CAMPUS-LAG',
    corridorsServed: ['LAG-IBD', 'LAG-IFE', 'LAG-BEN'],
  },
  {
    id: 'hub_ibadan',
    university: 'University of Ibadan (UI)',
    terminalName: 'UI Main Gate Student Shuttle Bay',
    cityState: 'Ibadan, Oyo State',
    dispatchHours: 'Mon–Sun · 06:00 AM – 06:00 PM',
    helpline: '+234 (0) 800-CAMPUS-IBD',
    corridorsServed: ['LAG-IBD', 'AKR-IBD', 'OTA-IBD'],
  },
  {
    id: 'hub_abuja',
    university: 'University of Abuja (UNIABUJA)',
    terminalName: 'Main Campus & Utako Dispatch Hub',
    cityState: 'FCT Abuja',
    dispatchHours: 'Mon–Sun · 05:45 AM – 05:30 PM',
    helpline: '+234 (0) 800-CAMPUS-ABJ',
    corridorsServed: ['ABJ-ZAR', 'NSK-ABJ'],
  },
  {
    id: 'hub_portharcourt',
    university: 'University of Port Harcourt (UNIPORT)',
    terminalName: 'Choba Campus Express Terminal',
    cityState: 'Port Harcourt, Rivers State',
    dispatchHours: 'Mon–Sun · 06:00 AM – 05:30 PM',
    helpline: '+234 (0) 800-CAMPUS-PHC',
    corridorsServed: ['PHC-OWR'],
  },
];

export const FAQ_ITEMS = [
  {
    q: 'How do I unlock the 15% verified student fare subsidy?',
    a: 'Sign in with Google, enter your university name and matriculation number during the 2-step onboarding, and our verification officers review your campus credentials so the 15% subsidy applies automatically across eligible routes.',
  },
  {
    q: 'What happens if mobile internet disconnects during my trip?',
    a: 'CampusRide runs as an offline-resilient Progressive Web App. Your 4-digit boarding PIN and ticket manifest stay cached locally on your device, and any offline booking requests queue safely until 3G/4G returns.',
  },
  {
    q: 'How does Naira fare splitting work for luxury car hire?',
    a: 'Select Private Luxury Car Hire or Budget Ride-Share, enable Fare Split at checkout, and add up to three coursemate emails. Each participant settles their exact share through their integrated Naira wallet.',
  },
  {
    q: 'How are CampusRide drivers and vehicles vetted?',
    a: 'Every driver passes FRSC license checks, vehicle roadworthiness verification, live corridor GPS onboarding, and ongoing passenger rating audits managed by our Master Admin operations tier.',
  },
];

const BLOG_STORAGE_KEY = 'campusride_custom_blog_posts_v1';
const REVIEW_STORAGE_KEY = 'campusride_custom_reviews_v1';
const CONTACT_STORAGE_KEY = 'campusride_contact_tickets_v1';

export function loadAllBlogPosts(): BlogPost[] {
  try {
    const raw = localStorage.getItem(BLOG_STORAGE_KEY);
    if (!raw) return INITIAL_BLOG_POSTS;
    const custom = JSON.parse(raw) as BlogPost[];
    return [...custom, ...INITIAL_BLOG_POSTS];
  } catch {
    return INITIAL_BLOG_POSTS;
  }
}

export function saveCustomBlogPost(post: BlogPost): BlogPost[] {
  try {
    const raw = localStorage.getItem(BLOG_STORAGE_KEY);
    const existing = raw ? (JSON.parse(raw) as BlogPost[]) : [];
    const updated = [post, ...existing];
    localStorage.setItem(BLOG_STORAGE_KEY, JSON.stringify(updated));
    return [...updated, ...INITIAL_BLOG_POSTS];
  } catch {
    return [post, ...INITIAL_BLOG_POSTS];
  }
}

export function loadAllReviews(): ReviewItem[] {
  try {
    const raw = localStorage.getItem(REVIEW_STORAGE_KEY);
    if (!raw) return INITIAL_REVIEWS;
    const custom = JSON.parse(raw) as ReviewItem[];
    return [...custom, ...INITIAL_REVIEWS];
  } catch {
    return INITIAL_REVIEWS;
  }
}

export function saveCustomReview(review: ReviewItem): ReviewItem[] {
  try {
    const raw = localStorage.getItem(REVIEW_STORAGE_KEY);
    const existing = raw ? (JSON.parse(raw) as ReviewItem[]) : [];
    const updated = [review, ...existing];
    localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(updated));
    return [...updated, ...INITIAL_REVIEWS];
  } catch {
    return [review, ...INITIAL_REVIEWS];
  }
}

export function loadContactTickets(): ContactTicket[] {
  try {
    const raw = localStorage.getItem(CONTACT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ContactTicket[]) : [];
  } catch {
    return [];
  }
}

export function saveContactTicket(ticket: ContactTicket): ContactTicket[] {
  try {
    const existing = loadContactTickets();
    const updated = [ticket, ...existing].slice(0, 10);
    localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [ticket];
  }
}
