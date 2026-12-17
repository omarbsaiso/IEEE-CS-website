export const COMMITTEE_GUIDE_URL = 'https://ieeecsbau.netlify.app/IeeeCsBook.pdf';

export type OfficialCommitteeId =
  | 'public-relations'
  | 'social-media'
  | 'educational-workshops'
  | 'membership-development'
  | 'event-organizers';

export interface OfficialCommittee {
  id: OfficialCommitteeId;
  index: string;
  name:
    | 'Public Relations'
    | 'Social Media'
    | 'Educational Workshops'
    | 'Membership Development'
    | 'Event Organizers Team';
  subtitle: string;
  purpose: string;
  primaryFocus: string;
  responsibilities: string[];
  skillsAndInterests: string[];
  studentExperience: string;
  matcherPrompt: string;
}

export const OFFICIAL_COMMITTEES: OfficialCommittee[] = [
  {
    id: 'public-relations',
    index: '01',
    name: 'Public Relations',
    subtitle: 'External Partnerships & Corporate Outreach',
    purpose:
      'Focuses on organizing events and activities that strengthen communication between chapter members and companies, while building strong relationships with external entities to support the community and expand its impact.',
    primaryFocus:
      'Bridging student members with companies and cultivating external partnerships.',
    responsibilities: [
      'Organize activities and initiatives that strengthen communication between chapter members and companies.',
      'Build lasting relationships with external organizations to support the student community and extend its reach.',
      'Write formal emails and handle professional outreach with companies effectively.',
      'Coordinate outreach schedules and administrative workflows reliably under pressure.',
    ],
    skillsAndInterests: [
      'Strong organizational and administrative skills',
      'Formal email writing and professional corporate communication',
      'Strong interpersonal communication and composure under pressure',
    ],
    studentExperience:
      'Gain real experience writing formal proposals, communicating directly with companies and external partners, and managing structured outreach under real deadlines.',
    matcherPrompt:
      'Building external partnerships, writing formal emails, and connecting members with companies',
  },
  {
    id: 'social-media',
    index: '02',
    name: 'Social Media',
    subtitle: 'Digital Presence & Visual Storytelling',
    purpose:
      'Focuses on creating educational and engaging content that shares the IEEE Computer Society vision and goals across social platforms, strengthening the chapter’s digital presence through attractive and interactive posts.',
    primaryFocus:
      'Creating educational, interactive posts that strengthen the chapter’s digital presence.',
    responsibilities: [
      'Produce educational and engaging content that communicates the chapter’s vision and objectives.',
      'Strengthen the chapter’s online presence by designing visually compelling and interactive posts.',
      'Edit photography and video materials for consistent digital publication.',
      'Collaborate smoothly within a dedicated, professional student media team.',
    ],
    skillsAndInterests: [
      'Creativity in digital content creation and visual design',
      'Photo and video editing skills',
      'Ability to collaborate effectively within a media team',
    ],
    studentExperience:
      'Sharpen your graphic design, multimedia editing, and educational content skills while shaping how the chapter shares its events and ideas online.',
    matcherPrompt:
      'Designing interactive posts, editing photos or videos, and shaping digital storytelling',
  },
  {
    id: 'educational-workshops',
    index: '03',
    name: 'Educational Workshops',
    subtitle: 'Technical Training & Problem Solving',
    purpose:
      'Focuses on delivering technical courses and workshops that build members’ practical skills—emphasizing problem solving, logical programming thinking, and high-value content aligned with tech labor-market needs.',
    primaryFocus:
      'Delivering practical workshops, problem-solving training, and market-aligned technical education.',
    responsibilities: [
      'Deliver technical courses and hands-on workshops that strengthen members’ practical abilities.',
      'Train students in programming problem solving and logical computational thinking.',
      'Identify student technical needs and track modern technology and labor-market trends.',
      'Simplify technical concepts into structured educational sessions that prepare students practically.',
    ],
    skillsAndInterests: [
      'Passion for continuous learning and simplifying technical concepts for peers',
      'Proficiency in programming problem-solving fundamentals',
      'Active interest in emerging tech trends and labor-market expectations',
    ],
    studentExperience:
      'Deepen your technical fluency by teaching fellow students, preparing practical workshop content around real industry needs, and mentoring peers in problem solving.',
    matcherPrompt:
      'Teaching technical concepts, training in problem solving, and following tech market trends',
  },
  {
    id: 'membership-development',
    index: '04',
    name: 'Membership Development',
    subtitle: 'Member Onboarding & Community Growth',
    purpose:
      'Focuses on attracting new members, enhancing their engagement with the IEEE CS community, and helping integrate newcomers into a supportive environment suited to developing their skills.',
    primaryFocus:
      'Welcoming new members, boosting engagement, and building a cohesive student community.',
    responsibilities: [
      'Attract new students to the chapter and strengthen ongoing member engagement.',
      'Introduce new members to chapter activities and guide them into environments suited to their growth.',
      'Organize and supervise interactive activities focused on member participation.',
      'Coordinate continuously across teams and members while managing schedules effectively.',
    ],
    skillsAndInterests: [
      'Effective communication and genuine relationship building with members',
      'Creative thinking around outreach and welcoming new students',
      'Time management, activity supervision, and cross-team coordination',
    ],
    studentExperience:
      'Play a direct role in shaping the chapter’s welcoming culture, guiding incoming students into active teams, and coordinating interactive community experiences.',
    matcherPrompt:
      'Welcoming new students, encouraging engagement, and coordinating community activities',
  },
  {
    id: 'event-organizers',
    index: '05',
    name: 'Event Organizers Team',
    subtitle: 'Logistics & Live Event Execution',
    purpose:
      'Focuses on comprehensive logistical planning and end-to-end management of all IEEE CS events, conferences, and competitions—providing a professional environment where every event runs smoothly for attendees.',
    primaryFocus:
      'End-to-end logistical planning and smooth on-site execution of events, conferences, and competitions.',
    responsibilities: [
      'Plan logistics and manage IEEE CS events, conferences, and competitions from start to finish.',
      'Prepare halls, campus venues, and technical equipment ahead of every activity.',
      'Follow strict event schedules and handle unexpected situations or emergencies quickly.',
      'Collaborate closely with all other chapter committees to deliver a seamless attendee experience.',
    ],
    skillsAndInterests: [
      'Logistical operations, venue setup, and technical equipment coordination',
      'Quick problem solving and calm thinking during unexpected on-site situations',
      'Time management, teamwork, and close coordination across committees',
    ],
    studentExperience:
      'Build practical operations and coordination skills by running live conferences, competitions, and campus sessions from early planning through closing remarks.',
    matcherPrompt:
      'Planning event logistics, preparing halls and equipment, and managing live schedules',
  },
];
