import type {CSSProperties} from 'react';

/**
 * ============================================================================
 *  IEEE COMPUTER SOCIETY — AL-BALQA APPLIED UNIVERSITY (BAU)
 *  UPCOMING EVENTS CONFIGURATION FILE
 * ============================================================================
 *
 *  HOW TO ADD NEW EVENTS & PHOTOS:
 *  1. Place your event image inside the `public/events/` folder
 *     (for example: `public/events/ai-workshop.jpg`), or use an image URL.
 *  2. Add a new object inside the `UPCOMING_EVENTS` array below — one entry
 *     per event. The 3D corridor automatically loops through every event you add
 *     and adds frames as you add more entries.
 *  3. Leave `UPCOMING_EVENTS = []` (empty) to show the two "COMING SOON" frames
 *     (one on each wall of the gallery).
 *
 *  EXAMPLE ENTRY (copy and uncomment inside UPCOMING_EVENTS):
 *  {
 *    id: 'ai-symposium',
 *    title: 'Applied AI Symposium',
 *    category: 'Technical Workshop',
 *    date: 'Jan 18, 2027',
 *    time: '11:00 – 14:00 EET',
 *    location: 'BAU Main Engineering Auditorium',
 *    speaker: 'IEEE CS BAU Technical Team',
 *    image: '/events/ai-workshop.jpg',
 *    capacity: '80 Seats',
 *    description: 'Hands-on session covering modern machine learning pipelines and practical deployment.',
 *    schedule: '11:00 Welcome · 11:30 Technical Talk · 12:45 Live Lab & Q&A',
 *    requirements: 'Bring your laptop with Python 3 installed. Open to all BAU students.',
 *  },
 * ============================================================================
 */

export interface UpcomingEvent {
  id: string;
  title: string;
  category: string;
  date: string;
  time: string;
  location: string;
  speaker: string;
  /** Path to your image in public/events/... or full image URL */
  image: string;
  capacity?: string;
  description: string;
  schedule?: string;
  requirements?: string;
}

/**
 * Add your upcoming events here.
 * Currently empty -> renders 2 "COMING SOON" frames (one on each side).
 */
export const UPCOMING_EVENTS: UpcomingEvent[] = [];

export const COMING_SOON_FRAMES: UpcomingEvent[] = [
  {
    id: 'coming-soon-right',
    title: 'Coming Soon',
    category: 'Upcoming Event',
    date: 'To Be Announced',
    time: 'BAU Campus',
    location: 'Al-Balqa Applied University · Engineering Complex',
    speaker: 'IEEE Computer Society',
    image: '',
    capacity: 'Registration Opening Soon',
    description:
      'Our next technical workshop and hands-on engineering session is currently being prepared by the IEEE Computer Society team at Al-Balqa Applied University. Leave your details below to be notified as soon as registration opens.',
    schedule: 'Full session agenda and speaker lineup will be published upon announcement.',
    requirements: 'Open to all Al-Balqa Applied University students and IEEE members.',
  },
  {
    id: 'coming-soon-left',
    title: 'Coming Soon',
    category: 'Upcoming Event',
    date: 'To Be Announced',
    time: 'BAU Campus',
    location: 'Al-Balqa Applied University · IT & Innovation Hall',
    speaker: 'IEEE Computer Society',
    image: '',
    capacity: 'Registration Opening Soon',
    description:
      'New coding competitions, technical talks, and collaborative labs are on the way from our chapter team. Submit your university email to receive an early invitation when seats open.',
    schedule: 'Full session timeline and lab tracks will be announced shortly.',
    requirements: 'No prior registration required yet — join our notification list below.',
  },
];

export const ROLES = ['Attendee', 'Team Participant', 'Chapter Volunteer'] as const;
export const ACADEMIC_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th+ Year'] as const;
export const TRACK_OPTIONS = ['General Session', 'Hands-On Lab', 'Networking & Q&A'] as const;

export const TEAM_ABOUT = {
  chapterName: 'IEEE Computer Society — Al-Balqa Applied University',
  tagline: 'Advancing computing, software craft, and technical community across BAU.',
  intro:
    'We are the student branch chapter of the IEEE Computer Society at Al-Balqa Applied University. Our team organizes hands-on workshops, competitive programming sessions, research colloquia, and collaborative engineering events designed to bridge university coursework with real-world systems.',
  pillars: [
    {
      title: 'Technical Workshops',
      detail:
        'Practical labs in software architecture, artificial intelligence, cloud infrastructure, and cybersecurity led by engineers and senior students.',
    },
    {
      title: 'Problem Solving & Contests',
      detail:
        'Weekly algorithmic training and regional ICPC-style programming competitions fostering analytical thinking and teamwork.',
    },
    {
      title: 'Student Community',
      detail:
        'An open, collaborative network at BAU connecting computer science, software engineering, and computer engineering peers.',
    },
  ],
  contactEmail: 'ieeecsbau123@gmail.com',
  campusLocation:
    'Prince Abdullah Bin Ghazi Faculty of Information and Communication Technology, Al-Balqa Applied University, Center, Al-Salt, Jordan.',
};

export function getEventVisualStyle(image: string): CSSProperties {
  if (!image) {
    return {
      background:
        'radial-gradient(circle at 50% 34%, rgba(0, 98, 155, 0.34), #101D35 72%)',
    };
  }
  return {
    backgroundImage: `url("${image}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  };
}
