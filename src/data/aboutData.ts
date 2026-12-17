export interface ChapterStatistic {
  id: string;
  label: string;
  value: number;
}

export interface WhyJoinItem {
  id: string;
  index: string;
  title: string;
  description: string;
}

export interface FocusAreaItem {
  id: string;
  index: string;
  title: string;
  description: string;
}

export interface AchievementRecord {
  id: string;
  title: string;
  category: string;
  date: string;
  summary: string;
}

export interface AboutTeamMember {
  id: string;
  name: string;
  role: string;
  focus?: string;
}

export const ABOUT_INTRO = {
  kicker: 'About Us · Al-Balqa Applied University',
  heading: "Building Tomorrow's Technology Leaders",
  paragraphs: [
    'IEEE Computer Society at Al-Balqa Applied University is a student-driven community that brings together individuals passionate about computing, engineering, and emerging technologies.',
    'We aim to create an environment where students can explore their interests, develop practical skills, exchange knowledge, and turn innovative ideas into meaningful projects.',
    'Through collaboration, technical activities, and continuous learning, we encourage our members to grow academically and professionally while contributing to the broader technology community.',
  ],
  highlights: [
    {
      title: 'Student-Led Community',
      detail: 'Guided by computing and engineering peers across Al-Balqa Applied University.',
    },
    {
      title: 'Applied Practice',
      detail: 'Bridging university theory with hands-on technical experimentation and teamwork.',
    },
    {
      title: 'Open Knowledge Sharing',
      detail: 'A welcoming space to ask questions, exchange ideas, and mentor fellow learners.',
    },
    {
      title: 'Professional Readiness',
      detail: 'Building engineering habits, communication, and leadership beyond the classroom.',
    },
  ],
};

/**
 * Update these counters directly when verified chapter figures become available.
 * Initial baseline must remain 0 across all four metrics.
 */
export const CHAPTER_STATISTICS: ChapterStatistic[] = [
  {id: 'events-held', label: 'Events Held', value: 0},
  {id: 'workshops-conducted', label: 'Workshops Conducted', value: 0},
  {id: 'active-members', label: 'Active Members', value: 0},
  {id: 'projects-completed', label: 'Projects Completed', value: 0},
];

export const MISSION_VISION = {
  mission: {
    index: '01',
    title: 'Our Mission',
    statement:
      'To empower students with the knowledge, practical experience, and collaborative opportunities needed to explore computing and contribute to technological innovation.',
  },
  vision: {
    index: '02',
    title: 'Our Vision',
    statement:
      'To cultivate a connected community of capable, creative, and forward-thinking students who help shape the future of computing and technology.',
  },
};

export const WHY_JOIN_ITEMS: WhyJoinItem[] = [
  {
    id: 'practical-learning',
    index: '01',
    title: 'Practical Learning',
    description:
      'Gain hands-on experience through technical workshops, interactive activities, and real-world engineering challenges that extend beyond lecture slides.',
  },
  {
    id: 'professional-growth',
    index: '02',
    title: 'Professional Growth',
    description:
      'Develop both technical depth and workplace interpersonal skills—from teamwork and communication to structured problem solving—for future career paths.',
  },
  {
    id: 'collaboration',
    index: '03',
    title: 'Collaboration',
    description:
      'Work alongside motivated BAU students across disciplines, exchange diverse perspectives, and form meaningful peer connections.',
  },
  {
    id: 'innovation',
    index: '04',
    title: 'Innovation',
    description:
      'Explore emerging tools and modern computing paradigms while transforming promising student concepts into practical, working projects.',
  },
  {
    id: 'global-community',
    index: '05',
    title: 'Global Community',
    description:
      'Connect your campus involvement to the broader international IEEE Computer Society network of engineers, researchers, and student chapters.',
  },
];

export const WHAT_WE_DO_AREAS: FocusAreaItem[] = [
  {
    id: 'software-dev',
    index: '01',
    title: 'Software Development',
    description:
      'Exploring modern application design, version control, clean architecture, and collaborative full-stack engineering workflows.',
  },
  {
    id: 'ai-ml',
    index: '02',
    title: 'Artificial Intelligence & Machine Learning',
    description:
      'Studying foundational machine learning algorithms, data analysis concepts, and responsible applications of intelligent systems.',
  },
  {
    id: 'cybersecurity',
    index: '03',
    title: 'Cybersecurity',
    description:
      'Examining secure software principles, defensive thinking, common vulnerability classes, and core digital safety practices.',
  },
  {
    id: 'computer-networks',
    index: '04',
    title: 'Computer Networks',
    description:
      'Learning how network protocols, routing infrastructure, distributed communication, and modern connectivity operate under the hood.',
  },
  {
    id: 'linux-open-source',
    index: '05',
    title: 'Linux & Open Source Technologies',
    description:
      'Building fluency in Unix-like environments, shell tooling, system administration fundamentals, and open-source collaboration.',
  },
  {
    id: 'workshops-sessions',
    index: '06',
    title: 'Technical Workshops & Educational Sessions',
    description:
      'Creating accessible, peer-guided learning spaces for focused study sessions, demonstrations, and practical technical discussions.',
  },
];

/**
 * Populate this array when verified chapter achievements and competition records are ready.
 */
export const CHAPTER_ACHIEVEMENTS: AchievementRecord[] = [];

/**
 * Intentionally empty until official BAU chapter team members are published.
 */
export const ABOUT_TEAM_MEMBERS: AboutTeamMember[] = [];

export const ABOUT_CONTACT_COPY = {
  heading: "Let's Build Something Together",
  body:
    'Have a question, an idea, or an interest in becoming part of our community? We would love to hear from you. Whether you are a student looking to get involved or an organization interested in collaboration, feel free to reach out.',
};
