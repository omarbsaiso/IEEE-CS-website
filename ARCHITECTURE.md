# IEEE CS – BAU Firebase Backend Architecture Plan

## 1. Architecture Decision

The approved backend architecture is Firebase:

- Firebase Authentication
- Cloud Firestore
- Firebase Storage
- Firebase Cloud Functions
- Firestore Security Rules

No Firebase SDK, configuration, credentials, collections, rules, or functions are implemented at this stage. This document is planning only and does not authorize implementation.

The existing React 19, TypeScript, and Vite frontend is retained. The earlier MERN SRS is superseded by this Firebase decision. This does not require changing the frontend layout or animation architecture.

### Confirmed architectural decisions

- Firebase Authentication, Cloud Firestore, Firebase Storage, Firebase Cloud Functions, and Firestore Security Rules are the approved backend.
- `users/{uid}.accountStatus` is the only account-status source of truth.
- Firebase UID is the canonical member and account relationship ID.
- Admin authorization is server-authoritative through `authorize(uid, section, action)`.
- Privileged authorization actions are limited to `view`, `create`, `update`, `delete`, `approve`, and `export`.
- Firebase custom claims are only coarse role mirrors, never the sole authorization source.
- Public member data is read only from `publicMemberProfiles/{uid}`.
- Private account data is read only from `users/{uid}` through server-authorized operations.
- Safe owner-editable profile data is stored separately in `userProfiles/{uid}`.
- Cloud Functions issue short-lived signed Storage upload and download URLs.
- Membership applications use explicit Pending, Approved, and Rejected states.
- Event registration and cancellation capacity changes run in Cloud Functions transactions.
- Password recovery uses Firebase Authentication's built-in recovery flow; no custom Cloud Function performs password recovery.

### Unresolved policy decisions

- Whether unauthenticated membership applications are allowed.
- Whether unauthenticated event registrations are allowed.
- Membership application cycle definition and resubmission model.
- Waitlist automatic promotion versus explicit confirmation.
- Institutional email-domain and email-verification policy.
- Retention, deletion, and anonymization periods.
- Storage MIME types, limits, download URL lifetime, and public-cache behavior.
- Firebase region, hosting, backup, and restore requirements.
- Export format and synchronous/asynchronous delivery.
- Article rich-text format.

Institutional policy decisions listed here must not be inferred during implementation.

## 2. Existing Frontend Mapping

Public content is primarily hardcoded in:

- `src/data/aboutData.ts`
- `src/data/chapter.ts`
- `src/data/committees.ts`
- `src/data/events.ts`
- `src/types/submissions.ts`

Current frontend submissions are React-state-only:

- `MembershipApplication`
- `EventRegistration`
- `ContactMessage`
- `SubmittedInquiry`

No current array or component proves the existence of real members, events, projects, achievements, statistics, or articles. The migration must not seed unverified values.

The existing frontend interfaces may remain as presentation models. Future Firestore read adapters should map server documents into those interfaces instead of exposing raw backend documents to components.

## 3. Firestore Conventions

Use Firebase `Timestamp` values for persisted times. Use IANA timezone strings or explicit UTC conversion for event display.

Common audit fields:

```text
createdAt: Timestamp
createdBy: uid | "system"
updatedAt: Timestamp
updatedBy: uid | "system"
archivedAt: Timestamp | null
archivedBy: uid | null
isArchived: boolean
```

Avoid generic status fields on documents where a specific state name is clearer. For example:

- Account state belongs in `users.accountStatus`.
- Membership state belongs in `membershipApplications.status`.
- Member state belongs to member-specific fields.
- Event and registration state belong to their respective documents.

Do not store passwords, raw recovery tokens, or Firebase Admin credentials in Firestore.

## 4. Firestore Collection Structure

### 4.1 `users/{uid}`

Private account and authentication metadata only:

```text
{
  uid: string,
  emailLower: string,
  accountStatus: "active" | "disabled",
  emailVerified: boolean,
  membershipApplicationId: string | null,
  memberId: uid | null,
  providerIds: string[],
  createdAt: Timestamp,
  updatedAt: Timestamp,
  lastLoginAt: Timestamp | null
}
```

Rules:

- No public or general owner read of this private document.
- Owner access is limited to explicitly authorized server functions that return only required account-safe fields.
- Client Firestore reads or writes to `users/{uid}` are denied.
- Authentication, accountStatus, UID relationships, provider IDs, and last-login metadata are server-managed.
- A user account is independent of membership application state.
- An account is not proof of approved membership.

Email and authentication metadata must remain in this private collection and must never be returned by public queries.

### 4.1.1 `userProfiles/{uid}`

User-readable profile document:

```text
{
  uid: string,
  displayName: string,
  photoURL: string | null,
  bio: string | null,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Owner-readable and owner-updateable fields:

- `displayName`
- `photoURL`
- `bio`

Server-only fields:

- `uid`
- `createdAt`
- `updatedAt`

Security Rules must allow the owner to read `userProfiles/{uid}` and update only `displayName`, `photoURL`, and `bio`. The owner must not be able to write UID, timestamps, account status, authorization, membership, or administrative fields.

The profile document must contain no email address, student ID, provider metadata, account status, member relationship, or authorization data.

### 4.2 `membershipApplications/{applicationId}`

```text
{
  applicantUid: uid | null,
  applicationCycleId: string,
  fullName: string,
  studentId: string,
  emailLower: string,
  major: string,
  academicYear: string,
  committeeId: string | null,
  portfolioUrl: string | null,
  motivation: string | null,
  status: "pending" | "approved" | "rejected",
  submittedAt: Timestamp,
  reviewedAt: Timestamp | null,
  reviewedBy: uid | null,
  reviewNote: string | null,
  memberId: uid | null,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Use `applicantUid` for account-linked applications and `null` only for a deliberately approved unauthenticated application flow. The policy for unauthenticated applications is unresolved and must be approved before implementation.

`applicationCycleId` is required for every application and must be assigned by the server. It identifies the enrollment or onboarding cycle that makes duplicate rules meaningful. The institutional cycle format and how cycles are created are unresolved policy decisions. Do not derive it from a display name or year string entered by a user.

Duplicate application checks use `applicantUid + applicationCycleId` for authenticated applicants and normalized email + `applicationCycleId` for approved anonymous submissions. The server only blocks active `pending` or `approved` applications; `rejected` applications are handled by the separately approved resubmission policy.

Rejected applications:

- Do not create a member.
- May be corrected and resubmitted only through an explicit server operation.
- A resubmission is a new application or a server-controlled transition back to pending. The chosen model is unresolved.
- A rejected application must not become approved by direct frontend updates.

### 4.3 `members/{uid}`

Use Firebase UID as `memberId`. This avoids duplicate account/member identifiers and keeps one approved member record per UID.

Private member document:

```text
{
  uid: uid,
  fullName: string,
  emailLower: string,
  studentId: string,
  major: string,
  academicYear: string,
  committeeIds: string[],
  membershipApplicationId: string,
  membershipStartAt: Timestamp,
  membershipEndAt: Timestamp | null,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

`membershipStatus` is intentionally removed. A document in `members/{uid}` exists only after server-authorized approval, so its existence represents approved membership. Membership end or suspension is expressed through `membershipEndAt`, `isArchived`, and the account's separate `users/{uid}.accountStatus`.

Public profile projection:

`publicMemberProfiles/{uid}`

```text
{
  uid: uid,
  name: string,
  role: string,
  committeeNames: string[],
  photoURL: string | null,
  displayOrder: number,
  isPublished: boolean,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Public website queries must read `publicMemberProfiles`, not `members`. `members` must deny public reads and contain no public-only denormalized profile that would accidentally expose private information.

Public reads are restricted to documents where `isPublished == true` and `isArchived == false`. Unpublished and archived public profile projections remain inaccessible to general website queries.

No real member names or profiles may be seeded. If no public profile is published, the frontend remains empty.

### 4.4 `adminRoles/{uid}`

Authoritative server role assignment:

```text
{
  uid: uid,
  role: "super_admin" | "admin",
  isEnabled: boolean,
  assignedBy: uid,
  assignedAt: Timestamp,
  updatedAt: Timestamp
}
```

There is no separate account role on `users` for authorization purposes. `users.role` must not be used. Admin authorization uses `adminRoles`, `adminPermissions`, and account status.

### 4.5 `adminPermissions/{uid}`

One document per Admin:

```text
{
  adminUid: uid,
  sections: {
    membershipApplications: {
      view: false,
      create: false,
      update: false,
      delete: false,
      approve: false,
      export: false
    },
    members: {...},
    events: {...},
    eventRegistrations: {...},
    workshops: {...},
    projects: {...},
    articles: {...},
    teamMembers: {...},
    committees: {...},
    contactMessages: {...},
    websiteContent: {...},
    statistics: {...},
    auditLogs: {...}
  },
  updatedAt: Timestamp,
  updatedBy: uid
}
```

Super Admin is not represented by a permissions document. It always receives all actions. The role document is authoritative.

### 4.6 `teamMembers/{teamMemberId}`

Public team roster and organizational role:

```text
{
  name: string,
  initials: string,
  role: string,
  committeeId: string,
  major: string | null,
  focus: string | null,
  uid: uid | null,
  photoURL: string | null,
  displayOrder: number,
  isPublished: boolean,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Do not copy private email or student ID into this collection. Use `uid` only when linking to an existing approved member, and keep private fields in `members/{uid}`.

### 4.7 `committees/{committeeId}`

```text
{
  slug: string,
  index: string,
  name: string,
  subtitle: string,
  purpose: string,
  primaryFocus: string,
  responsibilities: string[],
  skillsAndInterests: string[],
  studentExperience: string,
  matcherPrompt: string,
  displayOrder: number,
  isPublished: true,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

The current five committee entries may remain static until verification. They must not be assumed to be editable or migrated as real backend records before review.

### 4.8 `events/{eventId}`

```text
{
  title: string,
  category: string,
  startsAt: Timestamp,
  endsAt: Timestamp | null,
  timeLabel: string,
  timezone: string,
  location: string,
  speaker: string,
  posterStoragePath: string | null,
  capacity: number | null,
  capacityLabel: string | null,
  description: string,
  schedule: string | null,
  requirements: string | null,
  registrationStatus: "coming_soon" | "open" | "closed" | "full",
  waitlistEnabled: boolean,
  isPublished: boolean,
  workshopId: string | null,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Remove `posterURL` if it would duplicate Storage state. The canonical poster is `posterStoragePath`; download URLs are generated only for the public object when published.

The existing `date`, `time`, and `capacity` display strings must be mapped to typed timestamp, timezone, and numeric fields. Do not copy display text as an alternative source of truth.

### 4.9 `eventRegistrationCounters/{eventId}`

Use a low-contention aggregate document:

```text
{
  confirmedCount: number,
  waitlistCount: number,
  updatedAt: Timestamp
}
```

Capacity is enforced by transaction against this document and `events/{eventId}`. For extremely high concurrency, the implementation should consider a server-owned waitlist queue or serialized counter partitioning. The selected counter model requires load testing before implementation.

### 4.10 `eventRegistrations/{registrationId}`

```text
{
  eventId: string,
  uid: uid | null,
  fullName: string,
  emailLower: string,
  studentId: string | null,
  role: string,
  academicYear: string,
  track: string,
  status: "confirmed" | "cancelled" | "waitlisted",
  submittedAt: Timestamp,
  confirmedAt: Timestamp | null,
  cancelledAt: Timestamp | null,
  waitlistedAt: Timestamp | null,
  waitlistOrderKey: string | null,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

For authenticated users, use deterministic ID `eventId_uid`. For explicitly approved anonymous registrations, use a random ID and server-controlled duplicate checks. Email uniqueness alone is not reliable and must not be the only key.

Duplicate prevention and all capacity changes use the Cloud Function transaction described below.

### 4.11 `workshops/{workshopId}`

```text
{
  title: string,
  description: string,
  category: "workshop" | "session" | "training",
  committeeId: string | null,
  startsAt: Timestamp,
  endsAt: Timestamp | null,
  timezone: string,
  location: string,
  speakerIds: string[],
  capacity: number | null,
  waitlistEnabled: boolean,
  posterStoragePath: string | null,
  isPublished: boolean,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Event/workshop relationship:

- A workshop may optionally be represented as a public event.
- `events/{eventId}.workshopId` is the canonical relationship when a workshop is also an event.
- `workshops/{workshopId}.eventId` may be omitted unless a workshop-to-event lookup is required.
- Do not require both IDs to duplicate the relationship.
- Registration belongs to the event if the workshop is exposed as an event. If registrations are directly workshop-specific, use `workshops/{id}` and the same registration pattern, but this relationship must be decided before implementation.

The currently available frontend has no workshop records. A separate workshop collection will not alter public UI until content is created.

### 4.12 `projects/{projectId}`

Map from `ChapterProject`:

```text
{
  title: string,
  category: "AI & Data" | "Systems & Web" | "Embedded & IoT" | "Competitive Programming",
  semester: string,
  lead: string,
  leadUid: uid | null,
  stack: string,
  summary: string,
  outcome: string,
  highlights: string[],
  repositoryUrl: string | null,
  imageStoragePath: string | null,
  isFeatured: false,
  isPublished: false,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

The current `CHAPTER_PROJECTS` array remains empty until verified.

### 4.13 `articles/{articleId}`

```text
{
  title: string,
  slug: string,
  excerpt: string,
  body: {},
  category: "article" | "news" | "blog",
  authorName: string,
  authorUid: uid | null,
  coverImageStoragePath: string | null,
  tags: string[],
  status: "draft" | "published" | "archived",
  publishedAt: Timestamp | null,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

The implementation decision for article rich text remains open:

- Structured JSON is preferred for controlled rendering.
- Sanitized HTML is acceptable only if a server-side sanitizer and strict field policy are added.
- Arbitrary HTML must not be accepted.

Status is single-source. Do not also maintain an independent `isPublished` field for articles.

### 4.14 `contactMessages/{messageId}`

```text
{
  name: string,
  emailLower: string,
  phone: string | null,
  topic: string,
  message: string,
  source: "contact" | "about",
  status: "new" | "in_review" | "responded" | "closed",
  submittedAt: Timestamp,
  handledAt: Timestamp | null,
  handledBy: uid | null,
  internalNote: string | null,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Public reads are denied. Public create access requires a server function, rate limiting or App Check, and field validation.

### 4.15 `websiteContent/{contentId}`

```text
{
  key: string,
  page: "home" | "about" | "team" | "projects" | "contact" | "join",
  section: string,
  language: "en",
  payload: {},
  status: "draft" | "published",
  publishedAt: Timestamp | null,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Public copy, mission/vision, contact details, social links, and static page sections should migrate behind controlled content keys. Arbitrary executable markup is forbidden.

### 4.16 `achievements/{achievementId}`

Use a dedicated collection. It is clearer than mixing achievements with general website copy:

```text
{
  title: string,
  category: string,
  date: Timestamp,
  summary: string,
  isPublished: boolean,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Map the existing `AchievementRecord` to this collection. The current `CHAPTER_ACHIEVEMENTS` array remains empty.

### 4.17 `statistics/{statisticId}`

```text
{
  key: "events-held" | "workshops-conducted" | "active-members" | "projects-completed",
  label: string,
  value: number,
  unit: string | null,
  source: "manual" | "derived",
  isPublic: true,
  verifiedAt: Timestamp | null,
  verifiedBy: uid | null,
  isArchived: false,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

Do not seed derived values. Existing values remain zero until verified.

### 4.18 `auditLogs/{logId}`

```text
{
  actorUid: uid | "system",
  actorRole: "super_admin" | "admin" | "system",
  section: string,
  action: string,
  resourceType: string,
  resourceId: string | null,
  result: "success" | "denied" | "failed",
  reasonCode: string | null,
  metadata: {},
  requestId: string,
  createdAt: Timestamp
}
```

Do not store full before/after documents by default.

## 5. Centralized Authorization Model

The authoritative server-side function is:

```text
authorize(uid, section, action)
```

The only supported authorization action names are:

- `view`
- `create`
- `update`
- `delete`
- `approve`
- `export`

Every privileged Cloud Function must pass one of these exact action names. It must also pass the exact section identifiers listed below. Unknown sections or actions must deny.

Section identifiers:

- `membershipApplications`
- `members`
- `events`
- `eventRegistrations`
- `workshops`
- `projects`
- `articles`
- `teamMembers`
- `committees`
- `contactMessages`
- `websiteContent`
- `statistics`
- `auditLogs`
- `users`
- `adminRoles`
- `adminPermissions`
- `storage`

Privileged function mappings must use these exact action names:

| Operation type | Section | Action |
|---|---|---|
| List/read private or management records | Relevant section | `view` |
| Create a managed record or application | Relevant section | `create` |
| Edit an existing managed record | Relevant section | `update` |
| Archive or permanently delete an existing record | Relevant section | `delete` |
| Membership approval/rejection | `membershipApplications` | `approve` |
| Publish or verify an approval-sensitive record | Relevant section | `approve` where the section defines approval; otherwise `update` |
| Export records or files | Relevant section | `export` |

Account disable/enable uses `section: "users"` and `action: "update"`. Role changes use `section: "adminRoles"` and `action: "update"`. Permission changes use `section: "adminPermissions"` and `action: "update"`. Storage operations use `section: "storage"` with the matching create/view/delete/export action. These administrative sections remain Super Admin-only and are not ordinary delegated Admin sections unless explicitly added to the permission model.

It must verify, in order:

1. Firebase Authentication identity exists.
2. `users/{uid}.accountStatus == "active"`.
3. `adminRoles/{uid}.isEnabled == true`.
4. Role equals `super_admin` or `admin`.
5. For `super_admin`, permit all approved actions.
6. For `admin`, read `adminPermissions/{uid}.sections[section][action]`.
7. Return allowed only if the boolean is true.

An implementation-level pseudo-contract:

```text
authorize(uid, section, action):
  - verify active account
  - read and verify admin role
  - if Super Admin: allow
  - if Admin: verify permission flag
  - otherwise deny
```

`authorize` is required in every privileged Cloud Function. It must be shared server-side code, not duplicated in frontend components.

The following operations must call `authorize` unless the function is explicitly an owner-only or public-submission function:

- account disable/enable
- role and permission assignment
- membership review and approval
- member private-data updates
- event/workshop/content mutations
- publication and archive transitions
- contact-message internal updates
- statistic verification
- export and permanent deletion
- Storage authorization and publication mapping

Public submission functions may omit section/role authorization only when they validate a declared public operation, apply App Check/rate limits, and use server-side ownership or duplicate checks. They must not write privileged fields.

Every Admin SDK operation that crosses an authorization boundary must call this centralized function before reading sensitive data or applying mutations.

Firebase Security Rules may use coarse custom-claim checks for structural protection, but the authoritative value is the server transaction result of the account, role, and permission documents.

### Firestore public-query requirements

Firestore Security Rules are authorization guards, not query filters. A rule that permits public reads does not remove unpublished or archived documents from a query result. Every public client or server query must independently constrain the documents it requests.

Every public query must explicitly include:

- `isPublished == true`
- `isArchived == false`

This requirement applies to public reads of:

- `publicMemberProfiles`
- `teamMembers`
- `committees`
- `events`
- `workshops`
- `projects`
- `achievements`

The implementation must not rely on a Security Rule to hide documents that a broad collection query can otherwise return. Admin or privileged queries may use separate, authorized paths and must not accidentally include unpublished or private content in public-facing projections.

Owner updates to `userProfiles/{uid}` must validate all of the following:

- Field names: only `displayName`, `photoURL`, and `bio` are editable.
- Field types: strings only for the editable fields, with `photoURL` and `bio` permitted to be `null` where the schema allows.
- Allowed values: `photoURL` must use an approved Storage or profile-image reference format; arbitrary protocol or executable values are not allowed.
- Length limits: `displayName` and `bio` must have server/documented maximum lengths, and `photoURL` must have a maximum length and format constraint.
- Server-owned fields: UID, timestamps, account status, authorization, membership, and administrative fields must remain unchanged.

Firestore Rules must enforce or reject allowed field names and types that can be expressed safely. Sensitive format and length validation that is not reliable as a Rule-only check must be repeated by the Cloud Function profile-update path.

The implementation must test both:

1. Firestore Security Rules directly, including denied access to private collections and unpublished/unauthorized documents.
2. The actual client queries, including queries that omit publication/archive constraints, and verify that they fail or return no unauthorized records.

## 6. Admin Roles, Permissions, Users, and Custom Claims

Relationships:

- `users/{uid}` identifies the Firebase account and account status.
- `adminRoles/{uid}` identifies an enabled Super Admin or Admin role.
- `adminPermissions/{uid}` identifies per-section actions for an Admin.
- Firebase custom claims mirror the role for fast coarse checks and UI bootstrap.
- None of these may be writable by normal users.

Permission changes:

1. `setAdminPermissions` authorizes the caller.
2. The function updates `adminPermissions/{uid}` transactionally.
3. The function audits the action.
4. It updates a permission-version field or token-version field.
5. It updates custom claims if required for coarse rule or UI checks.
6. The UI should refresh the ID token and may also force a re-login.

Never rely on stale claims for server-authoritative authorization. `authorize` always re-reads Firestore role and permission state.

Role changes:

- Add or remove `adminRoles/{uid}` atomically.
- Update custom claims.
- Increment a role/token version.
- Require a token refresh for the affected account.
- Revoke active refresh tokens if removing all administrative access or disabling the account.

The frontend may use claims for hiding controls, but the UI is not a security boundary.

## 7. Super Admin Bootstrap and Recovery

### Initial Super Admin Bootstrap

The first Super Admin must be created outside public frontend actions:

1. Verify the account through an approved Firebase Authentication creation process.
2. Confirm the user's identity through an institutional owner-controlled process.
3. Use a one-time privileged setup mechanism protected by project-owner access.
4. Create `adminRoles/{uid}` and set `isEnabled: true`.
5. Set custom claims.
6. Create a bootstrap audit log.
7. Destroy or invalidate bootstrap credentials.

Acceptable bootstrap mechanisms are not selected here. Examples for later review include a secure Firebase Admin script run by an authorized project owner or a temporary one-time Cloud Function disabled immediately after use. The public frontend must never expose this function or assignment path.

No institution-owned identity or approval source is assumed.

### Independent Super Admin Recovery

Recovery must not depend on a frontend route or a lost Super Admin login:

- Maintain at least one independently documented recovery owner.
- Require out-of-band identity verification.
- Perform recovery through Firebase project-owner access or a separately protected administrative process.
- The recovery process must add or re-enable only the minimum necessary Super Admin.
- It must invalidate or rotate stale bootstrap credentials.
- It must create an audit record after the fact.

A fixed emergency password or secret in frontend code is forbidden.

The number of recovery administrators and institutional approval requirements are unresolved policy decisions.

## 8. Membership Scenarios

### Application without account

Only supported if the institution approves anonymous applications. Submission must use a Cloud Function with App Check/rate limiting and a server-generated application ID. `applicantUid` remains `null`. The account can later be linked during account creation or approval.

Unresolved: whether an official account must exist before an application.

### Account without application

The user may have an active account and no membership application. They remain a student account, not a member.

### Pending application

Status is `pending`. No `members/{uid}` document is created. The account may remain independent.

### Approved application

Approval runs in a transaction:

1. Re-check application status.
2. Create or update `members/{uid}`.
3. Set application status to `approved`.
4. Set `membershipApplicationId`.
5. Set `memberId`.
6. Add no public profile unless explicitly published.
7. Audit the approval.

`uid` must exist for an account-linked approval. If the application is anonymous, identity linking is a separate verified operation.

### Rejected application

Status becomes `rejected`. No member is created.

Resubmission policy must be selected:

- Preferred: create a new application document and invalidate or supersede the previous one.
- Alternative: reopen the same application through a server-controlled status transition.

The policy is unresolved. A direct user edit or status change is forbidden.

### Duplicate prevention

Server-side checks must prevent duplicate active applications:

- Authenticated: one active `pending` or `approved` application per UID for the same application cycle.
- Anonymous: enforce a duplicate key based on normalized email plus a server-controlled application cycle.
- Repeated email submissions are not allowed to bypass a pending or approved state.

When a deterministic key is used, authenticated applications use `applicationId = applicationCycleId_uid`; approved anonymous applications use `applicationId = applicationCycleId_sha256(normalizedEmail)`. The email hash is only a server-generated duplicate key and must not replace the private application email field.

No institutional application cycle or duplicate window is assumed.

## 9. Event Registration Concurrency

`registerForEvent` must run in a transaction:

1. Read `events/{eventId}` and `eventRegistrationCounters/{eventId}`.
2. Verify the event is published, unarchived, and open.
3. Verify registration is allowed for the user's account state or approved anonymous policy.
4. Verify the deterministic duplicate key.
5. If a duplicate exists, return an idempotent result or existing registration.
6. If capacity is available, create a `confirmed` registration.
7. Increment `confirmedCount`.
8. If full and waitlist is enabled, create a `waitlisted` registration.
9. If full and waitlist is disabled, reject the registration.
10. Update event `registrationStatus` to `full` only when capacity is reached.
11. Audit success or denial.

`cancelEventRegistration` must run in a transaction:

1. Verify ownership or registration admin permission.
2. Read the current registration.
3. If status is already `cancelled`, return the existing cancellation result without writing or auditing a duplicate mutation.
4. If status is `waitlisted`, mark it `cancelled`, decrement `waitlistCount`, set `cancelledAt`, clear `waitlistOrderKey`, and return.
5. If status is `confirmed`, mark it `cancelled`, set `cancelledAt`, decrement `confirmedCount`, and promote the earliest eligible waitlisted registration.
6. For promotion, atomically re-read the selected waitlisted registration, verify its event and status, set it to `confirmed`, set `confirmedAt`, set `waitlistOrderKey` to `null`, decrement `waitlistCount`, increment `confirmedCount`, and update event status.
7. Update event status: keep `open` if there is remaining capacity, or `full` if promotion and capacity do not leave any slot.
8. Audit only the first cancellation and each successful promotion. Repeated cancel calls are idempotent and do not create duplicate audit records or counter changes.

Waitlist behavior:

- A waitlist entry receives `waitlistedAt` and `waitlistOrderKey`.
- `waitlistOrderKey` is `waitlistedAt` represented as a fixed-width UTC milliseconds string followed by `_` and the registration document ID.
- Deterministic tie-breaking is registration document ID ascending.
- Waitlist promotion reads the earliest `waitlistOrderKey` for `eventId/status=waitlisted` and revalidates the registration inside the transaction.
- If a promotion candidate is already cancelled or changed, the transaction skips it and considers the next eligible candidate.
- A waitlist may remain until capacity is available or the event closes.
- Promotion must be notification-safe and cannot be based solely on client reads.
- Automatic promotion versus required waitlisted-user confirmation is unresolved. The approved default for the first implementation is not selected until policy review.

Capacity is not enforced by frontend checks or direct Firestore writes.

## 10. Client SDK versus Cloud Functions

### Firebase Client SDK operations

Permitted for:

- Firebase Authentication sign-in, registration, password recovery, sign-out, and token refresh.
- Public `isPublished && !isArchived` content reads.
- Public `publicMemberProfiles` reads.
- Calling callable HTTPS or callable Functions.
- Downloading a public asset only after the frontend receives a server-issued, short-lived download URL.
- Reading or updating `userProfiles/{uid}` only for the explicitly owner-editable safe fields.

Password recovery is initiated through Firebase Authentication's built-in `sendPasswordResetEmail` flow or equivalent provider SDK API. No custom password-recovery Cloud Function is planned.

Direct client Firestore writes must not be used for:

- Membership approval/rejection
- Registration capacity changes
- Role or permission changes
- Statistics verification
- Audit logs
- Publication state
- Archive/permanent-deletion state
- Contact-message internal fields

### Cloud Functions with Admin SDK

Required for:

- Membership submission and approval
- Event registration and cancellation
- Capacity enforcement
- Role assignment
- Permission assignment
- User enable/disable
- Protected content mutations
- Storage upload completion and publication mapping
- Export operations
- Audit-log creation
- Derived statistics
- Permanent deletion
- Server-side sensitive reads

Admin SDK bypasses Security Rules. Every privileged function must call `authorize` or an approved ownership-specific validator.

## 11. Cloud Functions Modules

### Authentication & Accounts

- `onAuthUserCreated`
- `onAuthUserDeleted`
- `syncCurrentUserProfile`
- `disableAccount`
- `enableAccount`

### Membership

- `submitMembershipApplication`
- `approveMembershipApplication`
- `rejectMembershipApplication`
- `resubmitMembershipApplication`
- `archiveMembershipApplication`
- `exportMembershipApplications`

### Admin & Permissions

- `assignAdminRole`
- `removeAdminRole`
- `setAdminPermissions`
- `getAdminPermissions`
- `assignSuperAdmin`
- `revokeSuperAdmin`
- `bootstrapSuperAdmin`
- `recoverSuperAdmin`

Bootstrap and recovery functions must be non-public and inaccessible through normal frontend deployment.

### Events & Registrations

- `createEvent`
- `updateEvent`
- `archiveEvent`
- `registerForEvent`
- `cancelEventRegistration`
- `checkInEventRegistration`
- `promoteWaitlistedRegistration`
- `exportEventRegistrations`
- workshop equivalents

### Content Management

- `createUpdateTeamMember`
- `createUpdateCommittee`
- `createUpdateProject`
- `createUpdateArticle`
- `publishOrArchiveArticle`
- `createUpdateWebsiteContent`
- `createUpdateAchievement`

### Storage

- `createUploadAuthorization`
- `completeUpload`
- `deleteAuthorizedStorageObject`
- `refreshPublicObjectAccess`
- `exportSectionFiles`

Storage functions must verify ownership, section permissions, publication intent, MIME type, size, and path.

### Audit & Statistics

- `writeAuditLog` is an internal server-side helper only
- `exportAuditLogs`
- `recalculateDerivedStatistics`
- `verifyStatistic`
- `runRetentionJobs`

`writeAuditLog` must not be deployed as a callable, HTTP, or public function endpoint. It may be called only from trusted server modules after an operation has been authorized and the event is available to the server. Direct client writes to `auditLogs` are denied, and no API route may permit a client to supply actor identity or actor role.

## 12. Storage Authorization and Access

**Selected upload architecture: Cloud Functions issuing Google Cloud Storage signed upload URLs.**

This plan does not use direct Firebase Client SDK uploads. A short-lived signed URL is issued by a Cloud Function only after server-side authorization and ownership checks. Storage Security Rules are therefore not the primary upload authorization mechanism. The bucket/object policy must default to denying public access, and direct client reads must not be assumed to work.

GCS bucket IAM and signed-URL requirements:

- The bucket must not grant `allUsers` or `allAuthenticatedUsers` objectViewer or storage permissions.
- Uniform bucket-level access is required unless an explicit bucket policy review resolves a different model.
- Public Website objects must not become anonymously downloadable merely through bucket IAM.
- The Cloud Function runtime service account may be granted only the least-privilege object and signed-URL permissions needed for server-issued operations.
- Signed upload URLs must contain the exact approved object path, allowed content type, maximum size where supported, short expiry, and server-generated object name.
- Signed download URLs must be short-lived and must be issued only after a separate server check of the caller and publication state.
- Upload URLs must not allow content-type substitution, path replacement, or overwrite of objects outside the approved namespace.
- Public download URL issuance must verify that the linked Firestore record is published and unarchived. The server must re-check publication before each URL issuance.
- Private download URL issuance must call `authorize` for staff access or verify ownership for the applicant/member.
- Delete and overwrite operations must use authenticated Cloud Functions and least-privilege Admin SDK or GCS IAM; signed upload URLs must not grant separate delete capability.
- Test cases must include direct object URL access, expired URL access, unauthorized content-type/size upload, cross-resource path upload, unpublished object download, archived object download, private object access by a different user, and private object access after account disable.

Public-download implications:

- Public assets remain private by default.
- A Cloud Function or server-side publication process verifies that the linked Firestore record is published and unarchived.
- The server returns a short-lived signed download URL or a signed download cookie for public assets.
- Archiving or unpublishing a record does not revoke a URL already held by a visitor until its configured expiry; URL lifetime must therefore be short.
- Signed public URLs must not reveal private application/member data.
- Private member, application, export, and audit objects require a freshly signed URL based on caller identity and authorization.
- Long-lived public Firebase download tokens are not selected because they remain usable independently of Firestore publication state.

Recommended paths:

```text
public/site/{fileId}
public/events/{eventId}/{fileId}
public/workshops/{workshopId}/{fileId}
public/projects/{projectId}/{fileId}
public/articles/{articleId}/{fileId}
public/team/{teamMemberId}/{fileId}
public/committees/{committeeId}/{fileId}
private/applications/{applicationId}/{fileId}
private/members/{uid}/{fileId}
private/admin-exports/{exportId}/{fileName}
private/audit/{date}/{fileName}
```

Upload authorization:

1. Authenticate the caller.
2. Call `authorize(uid, section, action)` for content uploads.
3. Verify the caller owns the private application or member resource when ownership is required.
4. Verify the target resource exists.
5. Verify the MIME type and file size.
6. Verify the path matches the resource ID.
7. Issue a short-lived GCS signed upload URL for a server-generated object name.
8. Validate the completed object metadata and checksum where available.
9. Update the Firestore reference only after successful upload validation.
10. For public publication, require a separate authorized publication operation after upload.

Public access:

- A public Storage path is readable only while linked by an `isPublished && !isArchived` document.
- Security Rules cannot rely only on Storage path names.
- Storage objects should not be downloadable from public URLs if a Firestore publication record is unpublished or archived.
- Public objects should not contain private member or application information.
- An upload must not become public until the resource publication operation is approved.

Private access:

- Application files require applicant ownership or authorized membership review permission.
- Member files require member ownership or authorized member permission.
- Export files require the relevant `export` permission.
- Audit exports require `auditLogs.export`.

Allowed MIME types and maximum sizes remain implementation decisions. Until resolved, executable files, archives, and arbitrary HTML/SVG uploads must remain prohibited.

## 13. Audit Log Data Minimization

Audit logs must contain:

- Actor UID
- Actor role snapshot
- Section
- Action
- Resource type
- Resource ID
- Result
- Reason code
- Request ID
- Timestamp
- Minimal metadata such as status transition and field names

Audit logs must not contain by default:

- Full application documents
- Student IDs
- Email addresses
- Phone numbers
- Contact-message bodies
- Event registration personal fields
- Member private fields
- Raw file contents
- Full authorization permission documents

If before/after values are necessary, store only a field allowlist or hashes of sensitive values. Sensitive values should be referenced by document ID only.

Audit records are append-only and should not be edited or deleted by frontend clients. Retention and export policy remain unresolved.

## 14. Permission Matrix

| Section | View | Create | Update | Delete | Approve | Export |
|---|---|---|---|---|---|---|
| Membership Applications | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Members | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Events | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Event Registrations | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Workshops | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Projects | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Articles | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Team Members | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Committees | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Contact Messages | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Website Content | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Statistics | Configurable | Configurable | Configurable | Configurable | Configurable | Configurable |
| Audit Logs | Configurable | Never | Never | Never | Never | Configurable |

Super Admin receives all actions. Admin receives only explicit values from `adminPermissions`.

Delete should represent permanent or soft-delete workflow according to the lifecycle policy. Archive is not represented as Delete unless that is explicitly confirmed in implementation.

## 15. Required Indexes

- `membershipApplications`: `status ASC`, `submittedAt DESC`
- `membershipApplications`: `committeeId ASC`, `status ASC`, `submittedAt DESC`
- `membershipApplications`: `applicantUid ASC`, `status ASC`, `submittedAt DESC`
- `membershipApplications`: `applicationCycleId ASC`, `status ASC`, `submittedAt DESC`
- `membershipApplications`: `applicantUid ASC`, `applicationCycleId ASC`, `status ASC`
- `membershipApplications`: `emailLower ASC`, `applicationCycleId ASC`, `status ASC`
- `members`: `isArchived ASC`, `committeeIds ARRAY`, `membershipStartAt DESC`
- `publicMemberProfiles`: `isPublished ASC`, `isArchived ASC`, `displayOrder ASC`
- `teamMembers`: `isPublished ASC`, `isArchived ASC`, `displayOrder ASC`
- `committees`: `isPublished ASC`, `isArchived ASC`, `displayOrder ASC`
- `events`: `isPublished ASC`, `isArchived ASC`, `startsAt ASC`
- `events`: `registrationStatus ASC`, `startsAt ASC`
- `eventRegistrations`: `eventId ASC`, `status ASC`, `submittedAt DESC`
- `eventRegistrations`: `eventId ASC`, `status ASC`, `waitlistOrderKey ASC`
- `eventRegistrations`: `uid ASC`, `submittedAt DESC`
- `workshops`: `isPublished ASC`, `isArchived ASC`, `startsAt ASC`
- `projects`: `isPublished ASC`, `isArchived ASC`, `category ASC`, `isFeatured DESC`
- `articles`: `status ASC`, `publishedAt DESC`
- `articles`: `category ASC`, `status ASC`, `publishedAt DESC`
- `achievements`: `isPublished ASC`, `isArchived ASC`, `date DESC`
- `contactMessages`: `status ASC`, `submittedAt DESC`
- `websiteContent`: `page ASC`, `status ASC`, `updatedAt DESC`
- `auditLogs`: `section ASC`, `createdAt DESC`
- `auditLogs`: `actorUid ASC`, `createdAt DESC`

Every public or admin query must be checked against generated or explicit composite indexes during implementation.

## 16. Archive and Permanent Deletion

Use archive as the default lifecycle.

| Data type | Archive strategy | Permanent deletion |
|---|---|---|
| Users/accounts | Disable and set account archive state | Only for approved privacy deletion after dependent handling |
| Membership applications | Soft archive after retention/closure | Restricted after retention policy |
| Members | Archive/suspend and unpublish public profile | Restricted; anonymize when historical records require retention |
| Admin roles/permissions | Disable/revoke; retain audit history | Rare; never lose accountability trail |
| Team members | Unpublish and archive | Rare and only after dependencies are resolved |
| Committees | Unpublish and archive | Rare; preserve historical IDs |
| Events | Archive after completion and unpublish | Rare; preserve registrations when required |
| Event registrations | Archive with event or cancellation | Privacy deletion/anonymization after policy period |
| Workshops | Archive after completion | Rare |
| Projects | Archive and unpublish | Rare |
| Articles | Use status `archived` | Permanent delete only for approved removal or unneeded draft |
| Achievements | Unpublish and archive | Rare |
| Contact messages | Close and archive | After retention/anonymization policy |
| Website content | Draft/published/archive versioning | Normally replace or archive, not delete |
| Statistics | Supersede or archive incorrect versions | Rare |
| Audit logs | Retain and export | Normally prohibited |

Permanent deletion must be a Cloud Function, require Super Admin approval, verify dependencies and backups, and write a minimal audit result.

## 17. Data Relationship Rules

- `users/{uid}` is the account identity.
- `userProfiles/{uid}` is the separate owner-readable safe profile.
- `members/{uid}` is the private approved-member record.
- `publicMemberProfiles/{uid}` is the public projection.
- `membershipApplications/{applicationId}` has an optional `applicantUid`.
- `adminRoles/{uid}` and `adminPermissions/{uid}` use UID.
- `teamMembers/{id}` may link to `uid`, but must not duplicate private member fields.
- `events/{id}` may link to `workshops/{id}` through `workshopId`.
- `eventRegistrations/{id}` links to `events/{id}` and optional UID.
- `workshops/{id}` is separate unless an event explicitly references it.
- `articles/{id}` may link to author UID.
- `projects/{id}` may link to an approved member UID.
- `achievements/{id}` is independent.

## 18. Migration Plan

1. Approve Firebase project, environment, region, and retention decisions.
2. Create no real records without verified source data.
3. Build schema adapters for existing frontend interfaces.
4. Migrate verified committees.
5. Leave member, project, achievement, event, article, and workshop arrays empty until verified.
6. Seed existing statistics only as zero values.
7. Move verified contact details to controlled `websiteContent` or a chapter profile.
8. Preserve static fallbacks during migration.
9. Add loading, error, empty, and permission-denied states.
10. Replace React-only form success states with server responses.
11. Verify public queries never read private collections.
12. Remove static fallbacks only after public-content smoke tests pass.

No migration script or Firebase initialization is part of this architecture phase.

## 19. Implementation Blockers

These decisions are required before implementation:

1. Initial and recovery Super Admin identities or bootstrap owner.
2. Anonymous versus authenticated membership applications.
3. Anonymous versus authenticated event registrations.
4. Membership application cycle and resubmission policy.
5. Member privacy and deletion/anonymization policy.
6. Retention periods for applications, registrations, contacts, accounts, and exports.
7. BAU official email domain policy and email-verification policy.
8. Waitlist promotion behavior.
9. Workshop versus event relationship choice.
10. Article rich-text format.
11. Storage allowed MIME types and size limits.
12. Public registration anti-abuse mechanism, App Check, and rate limits.
13. Export format and asynchronous/synchronous behavior.
14. Firebase region, hosting, backup, and restore requirements.
15. Recovery policy for lost Super Admin access.

## 20. Decisions That Can Be Postponed

These can be deferred without blocking the initial architecture:

- Advanced analytics
- Optional social authentication providers
- Rich public member search
- Export scheduling
- Automated article recommendation
- Multiple-language content
- Fine-grained committee-level registrations
- Separate workshop capacity counter implementation optimization
- Sophisticated waitlist notifications
- External backup automation beyond minimum policy

Postponed decisions must not be silently treated as implemented requirements.

## 21. Risks and Assumptions

Assumptions:

- Firebase Hosting may serve the Vite build, but deployment choice is unresolved.
- Firebase custom claims are used only for coarse UI/rule checks.
- Server role and permission documents are authoritative.
- Public content may be read by unauthenticated visitors.
- The current static committees are not assumed to represent an approved Firestore migration.

Risks:

- Stale custom claims could hide or expose UI controls but must not grant server access.
- Public Storage URLs can bypass publication state if rules are not tied to Firestore state.
- Direct client writes could bypass authorization or capacity enforcement.
- Personal fields could leak into public member or team records.
- Hot event counters can become write bottlenecks.
- Membership applications may be duplicated or incorrectly linked.
- Audit logs can become sensitive if full documents are stored.

## 22. Implementation Guardrails

- Do not initialize Firebase or install packages during architecture review.
- Do not trust frontend roles or permission checks.
- Never expose private member or application fields to public queries.
- Never create fake content.
- Every privileged operation must call `authorize(uid, section, action)`.
- Every role, permission, membership, registration, and publication change must be audited.
- Every public query must exclude archived and unpublished records.
- Every permanent deletion must use a restricted Cloud Function.
- Every Storage upload must require server authorization and ownership checks.
- Security Rules, custom claims, permission documents, and Cloud Functions must be tested together.
