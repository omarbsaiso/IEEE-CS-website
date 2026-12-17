export type UserAccountStatus = 'not_registered' | 'registered';

export type MembershipApplicationStatus =
  | 'pending'
  | 'approved'
  | 'rejected';

export interface EventRegistration {
  eventId: string;
  fullName: string;
  email: string;
  studentId: string;
  role: string;
  academicYear: string;
  track: string;
}

export interface MembershipApplication {
  fullName: string;
  studentId: string;
  email: string;
  major: string;
  academicYear: string;
  committee: string;
  portfolioUrl: string;
  motivation: string;
  status: MembershipApplicationStatus;
}

export interface ContactMessage {
  name: string;
  email: string;
  topic: string;
  message: string;
}

export interface SubmittedInquiry {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  message: string;
}
