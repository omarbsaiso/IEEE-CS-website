export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  role: string;
  committee:
    | 'Public Relations'
    | 'Social Media'
    | 'Educational Workshops'
    | 'Membership Development'
    | 'Event Organizers Team';
  major: string;
  focus: string;
}

export interface ChapterProject {
  id: string;
  title: string;
  category: 'AI & Data' | 'Systems & Web' | 'Embedded & IoT' | 'Competitive Programming';
  semester: string;
  lead: string;
  stack: string;
  summary: string;
  outcome: string;
  highlights: string[];
}

export const HOME_ACTIVITY_AREAS = [
  {
    number: '01',
    title: 'Technical Workshops & Sessions',
    detail:
      'Peer-guided educational sessions covering software development, AI concepts, cybersecurity, computer networks, and Linux fundamentals.',
  },
  {
    number: '02',
    title: 'Programming & Problem Solving',
    detail:
      'Focused practice in computational thinking, algorithmic logic, and structured programming fundamentals.',
  },
  {
    number: '03',
    title: 'Technical Events & Competitions',
    detail:
      'Student-organized technical events, seminars, and campus competitions coordinated across chapter committees.',
  },
  {
    number: '04',
    title: 'Knowledge Sharing & Peer Learning',
    detail:
      'Open study discussions and collaborative learning spaces where students exchange technical resources and experience.',
  },
  {
    number: '05',
    title: 'Student Collaboration & Development',
    detail:
      'Teamwork, communication, and leadership growth developed by organizing activities and working alongside peers.',
  },
  {
    number: '06',
    title: 'Technology Initiatives',
    detail:
      'Encouraging BAU students to turn computing interests into structured concepts and collaborative technical practice.',
  },
] as const;

export const HOME_PROBLEM_SOLVING_PILLARS = [
  {
    title: 'Logical Thinking',
    detail:
      'Strengthening structured reasoning to break unfamiliar computing problems into clear, solvable steps.',
  },
  {
    title: 'Algorithmic Problem-Solving',
    detail:
      'Practicing core data structures, algorithms, and efficiency analysis beyond standard coursework.',
  },
  {
    title: 'Programming Knowledge',
    detail:
      'Reinforcing core programming concepts through guided practice and practical coding exercises.',
  },
  {
    title: 'Teamwork & Collaboration',
    detail:
      'Working alongside fellow students to compare approaches, review solutions, and prepare together.',
  },
] as const;

export const HOME_WHY_JOIN = [
  {
    number: '01',
    title: 'Learn Beyond Coursework',
    detail:
      'Explore practical computing tools, workflows, and modern topics that extend beyond lecture material.',
  },
  {
    number: '02',
    title: 'Develop Practical Skills',
    detail:
      'Build technical, analytical, and problem-solving abilities through hands-on student activities.',
  },
  {
    number: '03',
    title: 'Join Educational Activities',
    detail:
      'Take part in student-led sessions, technical discussions, and structured learning tracks.',
  },
  {
    number: '04',
    title: 'Collaborate With Peers',
    detail:
      'Connect with motivated students across computing and engineering disciplines at Al-Balqa Applied University.',
  },
  {
    number: '05',
    title: 'Improve Communication & Teamwork',
    detail:
      'Gain experience coordinating initiatives, presenting ideas, and working effectively within student teams.',
  },
  {
    number: '06',
    title: 'Explore Computing Interests',
    detail:
      'Discover areas that match your goals across software engineering, AI, security, networks, or outreach.',
  },
] as const;

export const TEAM_COMMITTEES = [
  'All',
  'Public Relations',
  'Social Media',
  'Educational Workshops',
  'Membership Development',
  'Event Organizers Team',
] as const;

/**
 * Intentionally empty until official BAU chapter team members are added manually.
 */
export const TEAM_MEMBERS: TeamMember[] = [];

export const PROJECT_CATEGORIES = [
  'All',
  'AI & Data',
  'Systems & Web',
  'Embedded & IoT',
  'Competitive Programming',
] as const;

/**
 * Intentionally empty until verified BAU student engineering projects are published manually.
 */
export const CHAPTER_PROJECTS: ChapterProject[] = [];

export const CHAPTER_CONTACT = {
  email: 'ieeecsbau123@gmail.com',
  emailHref: 'mailto:ieeecsbau123@gmail.com',
  location:
    'Prince Abdullah Bin Ghazi Faculty of Information and Communication Technology, Al-Balqa Applied University, Center, Al-Salt, Jordan.',
  phones: [
    {display: '+962 7 8725 0940', href: 'tel:+962787250940'},
    {display: '+962 7 7105 5530', href: 'tel:+962771055530'},
    {display: '+962 7 7642 8700', href: 'tel:+962776428700'},
  ],
  socials: [
    {
      id: 'instagram',
      label: 'Instagram',
      href: 'https://www.instagram.com/ieee.cs.bau?avpt=NG8yMGtzbzE3a3o1&utm_source=qr',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: 'https://www.facebook.com/share/1CazSXFiX9/?mibextid=wwXIfr',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/company/ieeecsbau/',
    },
  ],
} as const;

export const IEEE_RESOURCES = [
  {
    label: 'IEEE Home',
    href: 'https://www.ieee.org/',
  },
  {
    label: 'IEEE Privacy Policy',
    href: 'https://www.ieee.org/security-privacy.html',
  },
  {
    label: 'Terms and Conditions',
    href: 'https://www.ieee.org/about/help/site-terms-conditions.html',
  },
  {
    label: 'Nondiscrimination Policy',
    href: 'https://www.ieee.org/about/corporate/governance/p9-26.html',
  },
] as const;

export const CONTACT_TOPICS = [
  'General Inquiry',
  'Event Collaboration',
  'Technical Speaker / Workshop',
  'Industry Sponsorship',
] as const;

export const JOIN_MAJORS = [
  'Computer Science',
  'Software Engineering',
  'Computer Engineering',
  'Artificial Intelligence',
  'Cybersecurity',
  'Computer Information Systems',
] as const;

export const JOIN_COMMITTEES = [
  'Public Relations',
  'Social Media',
  'Educational Workshops',
  'Membership Development',
  'Event Organizers Team',
] as const;
