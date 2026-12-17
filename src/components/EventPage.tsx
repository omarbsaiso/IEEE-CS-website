import {useEffect, useRef, useState} from 'react';
import {Eye} from 'lucide-react';
import {
  ACADEMIC_YEARS,
  ROLES,
  TRACK_OPTIONS,
  getEventVisualStyle,
  type UpcomingEvent,
} from '../data/events';
import type {ScreenRect} from '../three/galleryEngine';
import type {EventRegistration} from '../types/submissions';
import {EventCard} from './EventCard';

interface EventPageProps {
  isOpen: boolean;
  events: UpcomingEvent[];
  eventIndex: number;
  isComingSoon: boolean;
  imageHidden: boolean;
  detailsRevealed: boolean;
  registrations: Record<string, EventRegistration>;
  onRegisterImageEl: (el: HTMLDivElement | null) => void;
  onViewInGallery: (eventIndex: number) => void;
  onSubmitRegistration: (registration: EventRegistration) => void;
  onSelectRelatedEvent: (eventIndex: number, fromRect: ScreenRect) => void;
}

export function EventPage({
  isOpen,
  events,
  eventIndex,
  isComingSoon,
  imageHidden,
  detailsRevealed,
  registrations,
  onRegisterImageEl,
  onViewInGallery,
  onSubmitRegistration,
  onSelectRelatedEvent,
}: EventPageProps) {
  const pageRef = useRef<HTMLElement>(null);
  const event = events[eventIndex] ?? events[0];
  const existingRegistration = registrations[event.id];

  const [role, setRole] = useState<string>(ROLES[0]);
  const [academicYear, setAcademicYear] = useState<string>(ACADEMIC_YEARS[1]);
  const [track, setTrack] = useState<string>(TRACK_OPTIONS[0]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [error, setError] = useState('');
  const [openAcc, setOpenAcc] = useState<'schedule' | 'requirements' | 'chapter' | null>(
    'schedule',
  );

  useEffect(() => {
    if (isOpen && pageRef.current) {
      pageRef.current.scrollTop = 0;
    }
    setError('');
  }, [isOpen, eventIndex]);

  const visualStyle = getEventVisualStyle(event.image);
  const relatedEvents = events
    .map((item, idx) => ({item, idx}))
    .filter(({idx}) => idx !== eventIndex);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid university or personal email address.');
      return;
    }
    setError('');
    onSubmitRegistration({
      eventId: event.id,
      fullName: trimmedName,
      email: trimmedEmail,
      studentId: studentId.trim(),
      role,
      academicYear,
      track,
    });
  };

  return (
    <section
      id="page"
      ref={pageRef}
      className={isOpen ? 'is-open' : ''}
      aria-hidden={!isOpen}
    >
      <div className="page-wrap">
        <div className="page-left">
          <div
            ref={onRegisterImageEl}
            className="page-poster-box"
            style={{
              ...visualStyle,
              opacity: imageHidden ? 0 : 1,
            }}
          >
            {(!event.image || isComingSoon) && (
              <div className="coming-soon-poster">
                <img
                  src="/assets/aistudio/CS_logo_e79e885a.png"
                  alt=""
                  aria-hidden="true"
                  width={175}
                  height={160}
                  className="coming-soon-logo"
                />
                <span className="coming-soon-badge">IEEE Computer Society</span>
                <span className="coming-soon-univ">Al-Balqa Applied University</span>
                <span className="coming-soon-title">
                  {isComingSoon ? 'Coming Soon' : event.title}
                </span>
                <span className="coming-soon-sub">
                  {isComingSoon ? 'Upcoming Chapter Session' : event.date}
                </span>
              </div>
            )}
          </div>

          <div className={`page-meta-row ${detailsRevealed ? 'is-revealed' : ''}`}>
            <button
              type="button"
              className="page-meta-view"
              onClick={() => onViewInGallery(eventIndex)}
            >
              <Eye className="page-meta-icon" strokeWidth={1.6} />
              <span>View frame in gallery</span>
            </button>
            <span className="page-meta-status">
              {existingRegistration
                ? 'Captured'
                : isComingSoon
                  ? 'Early Notify'
                  : 'Open'}
            </span>
          </div>
        </div>

        <div className={`page-right ${detailsRevealed ? 'is-revealed' : ''}`}>
          <p className="page-kicker page-stagger-item">
            IEEE Computer Society · Al-Balqa Applied University
          </p>
          <h2 className="page-title page-stagger-item">{event.title}</h2>
          <p className="page-speaker page-stagger-item">{event.speaker}</p>
          <p className="page-desc page-stagger-item">{event.description}</p>

          <div className="page-facts page-stagger-item">
            <div>
              <div className="fact-label">Date</div>
              <div className="fact-value">{event.date}</div>
            </div>
            <div>
              <div className="fact-label">Time</div>
              <div className="fact-value">{event.time}</div>
            </div>
            <div>
              <div className="fact-label">Location</div>
              <div className="fact-value">{event.location}</div>
            </div>
            <div>
              <div className="fact-label">Availability</div>
              <div className="fact-value">{event.capacity ?? 'Open to BAU Students'}</div>
            </div>
          </div>

          {existingRegistration ? (
            <div className="reg-confirmation motion-confirm-enter" role="status">
              <h3 className="reg-confirmation-title">
                {isComingSoon
                  ? 'Notification Request Validated'
                  : 'Event Registration Captured for This Session'}
              </h3>
              <p className="reg-confirmation-body">
                {existingRegistration.fullName} ({existingRegistration.email}) is registered as{' '}
                {existingRegistration.role} · {existingRegistration.academicYear} ·{' '}
                {existingRegistration.track}. This confirmation is client-side only; no
                backend submission or persistent registration has occurred.
              </p>
            </div>
          ) : (
            <form className="page-options page-stagger-item" onSubmit={handleSubmit} noValidate>
              <div>
                <div className="opt-group-label">
                  <span>Participation Role</span>
                  <span className="opt-group-value">{role}</span>
                </div>
                <div className="opt-chips">
                  {ROLES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`opt-chip ${role === item ? 'is-selected' : ''}`}
                      onClick={() => setRole(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="opt-group-label">
                  <span>Academic Year</span>
                  <span className="opt-group-value">{academicYear}</span>
                </div>
                <div className="opt-chips">
                  {ACADEMIC_YEARS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`opt-chip ${academicYear === item ? 'is-selected' : ''}`}
                      onClick={() => setAcademicYear(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              {!isComingSoon && (
                <div>
                  <div className="opt-group-label">
                    <span>Session Track</span>
                    <span className="opt-group-value">{track}</span>
                  </div>
                  <div className="opt-chips">
                    {TRACK_OPTIONS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`opt-chip ${track === item ? 'is-selected' : ''}`}
                        onClick={() => setTrack(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="reg-form-grid">
                <label className="reg-field">
                  <span className="reg-label">Full Name</span>
                  <input
                    type="text"
                    className="reg-input"
                    placeholder="e.g. Tariq Al-Mansoor"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </label>

                <label className="reg-field">
                  <span className="reg-label">BAU Student ID (Optional)</span>
                  <input
                    type="text"
                    className="reg-input"
                    placeholder="e.g. 32104019"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                  />
                </label>

                <label className="reg-field is-full">
                  <span className="reg-label">University / Contact Email</span>
                  <input
                    type="email"
                    className="reg-input"
                    placeholder="student@bau.edu.jo"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>
              </div>

              {error && <p className="reg-error">{error}</p>}

              <div className="reg-submit-row">
                <button type="submit" className="join-event-btn motion-cta-btn">
                  {isComingSoon ? 'Join Notification List' : 'Register & Join Event'}
                </button>
              </div>
            </form>
          )}

          <div className="accordion page-stagger-item">
            <div className={`acc-row ${openAcc === 'schedule' ? 'is-open' : ''}`}>
              <button
                type="button"
                className="acc-trigger"
                aria-expanded={openAcc === 'schedule'}
                onClick={() =>
                  setOpenAcc((prev) => (prev === 'schedule' ? null : 'schedule'))
                }
              >
                <span>Session Schedule</span>
                <span className="acc-plus">+</span>
              </button>
              <div className="acc-panel">
                <div className="acc-panel-inner">
                  <p className="acc-body">
                    {event.schedule ??
                      'Agenda and session milestones will be shared with registered BAU participants.'}
                  </p>
                </div>
              </div>
            </div>

            <div className={`acc-row ${openAcc === 'requirements' ? 'is-open' : ''}`}>
              <button
                type="button"
                className="acc-trigger"
                aria-expanded={openAcc === 'requirements'}
                onClick={() =>
                  setOpenAcc((prev) => (prev === 'requirements' ? null : 'requirements'))
                }
              >
                <span>Preparation & Prerequisites</span>
                <span className="acc-plus">+</span>
              </button>
              <div className="acc-panel">
                <div className="acc-panel-inner">
                  <p className="acc-body">
                    {event.requirements ??
                      'Open to all Al-Balqa Applied University students interested in computing and engineering.'}
                  </p>
                </div>
              </div>
            </div>

            <div className={`acc-row ${openAcc === 'chapter' ? 'is-open' : ''}`}>
              <button
                type="button"
                className="acc-trigger"
                aria-expanded={openAcc === 'chapter'}
                onClick={() =>
                  setOpenAcc((prev) => (prev === 'chapter' ? null : 'chapter'))
                }
              >
                <span>Organized by IEEE Computer Society · Al-Balqa Applied University</span>
                <span className="acc-plus">+</span>
              </button>
              <div className="acc-panel">
                <div className="acc-panel-inner">
                  <p className="acc-body">
                    Hosted by the IEEE Computer Society Student Branch at Al-Balqa Applied
                    University. Attendance confirmations and venue reminders are sent directly to
                    your email.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {relatedEvents.length > 0 && (
        <div className={`collection-band ${detailsRevealed ? 'is-revealed' : ''}`}>
          <h3 className="collection-heading">
            {isComingSoon ? 'Other Gallery Frames' : 'More Upcoming Events'}
          </h3>
          <div className="collection-row">
            {relatedEvents.map(({item, idx}) => (
              <EventCard
                key={item.id}
                event={item}
                index={idx}
                isComingSoon={isComingSoon}
                onSelect={onSelectRelatedEvent}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
