import {useRef, useState, type CSSProperties} from 'react';
import {JOIN_COMMITTEES, JOIN_MAJORS} from '../data/chapter';
import {ACADEMIC_YEARS} from '../data/events';
import {MaskedHeadline} from '../motion/MotionPrimitives';
import {usePageLifecycle, useScrollReveal} from '../motion/usePageMotion';
import type {MembershipApplication} from '../types/submissions';
import {SiteFooter} from './SiteFooter';

interface JoinPageProps {
  isOpen: boolean;
  isTransitioning?: boolean;
}

export function JoinPage({isOpen, isTransitioning = false}: JoinPageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const {stageReady, cycleKey, reducedMotion} = usePageLifecycle(isOpen, isTransitioning);

  const [major, setMajor] = useState<string>(JOIN_MAJORS[0]);
  const [academicYear, setAcademicYear] = useState<string>(ACADEMIC_YEARS[1]);
  const [committee, setCommittee] = useState<string>(JOIN_COMMITTEES[0]);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [motivation, setMotivation] = useState('');
  const [error, setError] = useState('');
  const [application, setApplication] = useState<MembershipApplication | null>(null);

  useScrollReveal(
    sectionRef,
    isOpen,
    stageReady,
    reducedMotion,
    `${cycleKey}-${Boolean(application)}`,
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedId = studentId.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!trimmedId) {
      setError('Please enter your Al-Balqa Applied University student ID.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid university or personal email address.');
      return;
    }

    setError('');
    setApplication({
      fullName: trimmedName,
      studentId: trimmedId,
      email: trimmedEmail,
      major,
      academicYear,
      committee,
      portfolioUrl: portfolioUrl.trim(),
      motivation: motivation.trim(),
      status: 'pending',
    });
  };

  return (
    <section
      id="join"
      ref={sectionRef}
      className={isOpen ? 'is-open' : ''}
      aria-hidden={!isOpen}
    >
      <div className="subpage-container">
        <div className="split-page-grid">
          <div className="split-page-info">
            <p
              className="subpage-kicker"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              Membership & Committees · BAU Chapter
            </p>

            <MaskedHeadline
              as="h1"
              text="Join IEEE Computer Society"
              className="subpage-title"
              active={stageReady}
              reducedMotion={reducedMotion}
              baseDelayMs={45}
              staggerMs={46}
            />

            <p
              className="subpage-intro"
              data-reveal="rise"
              style={{'--reveal-delay': '160ms'} as CSSProperties}
            >
              Open to all Al-Balqa Applied University students passionate about computing,
              software engineering, competitive programming, and collaborative research.
            </p>

            <div className="join-steps-list">
              <div
                className="join-step-item"
                data-reveal="slide-left"
                style={{'--reveal-delay': '210ms'} as CSSProperties}
              >
                <div className="chapter-card-index tabular-nums">01</div>
                <div>
                  <h2 className="join-step-title">Submit Chapter Profile</h2>
                  <p className="chapter-card-body">
                    Share your academic track, BAU student ID, and technical area of interest.
                  </p>
                </div>
              </div>

              <div
                className="join-step-item"
                data-reveal="slide-left"
                style={{'--reveal-delay': '295ms'} as CSSProperties}
              >
                <div className="chapter-card-index tabular-nums">02</div>
                <div>
                  <h2 className="join-step-title">Choose a Working Committee</h2>
                  <p className="chapter-card-body">
                    Collaborate directly with workshop leads, ICPC coaches, or student R&D builders.
                  </p>
                </div>
              </div>

              <div
                className="join-step-item"
                data-reveal="slide-left"
                style={{'--reveal-delay': '380ms'} as CSSProperties}
              >
                <div className="chapter-card-index tabular-nums">03</div>
                <div>
                  <h2 className="join-step-title">Start Building on Campus</h2>
                  <p className="chapter-card-body">
                    Receive orientation details and weekly session invitations to your email.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div
            className="split-page-form-wrap"
            data-reveal="scale-settle"
            style={{'--reveal-delay': '120ms'} as CSSProperties}
          >
            {application ? (
              <div className="reg-confirmation motion-confirm-enter" role="status">
                <h2 className="reg-confirmation-title">Application Validated</h2>
                <p className="reg-confirmation-body">
                  Welcome, {application.fullName} (ID {application.studentId}). Your
                  application for {application.committee} ({application.major} ·{' '}
                  {application.academicYear}) has passed this page&apos;s validation and is
                  marked Pending in this session. It has not been sent or stored by a backend.
                </p>
                <button
                  type="button"
                  className="subpage-secondary-btn"
                  onClick={() => setApplication(null)}
                >
                  Update Application
                </button>
              </div>
            ) : (
              <form className="page-options" onSubmit={handleSubmit} noValidate>
                <div>
                  <div className="opt-group-label">
                    <span>Major / Department</span>
                    <span className="opt-group-value">{major}</span>
                  </div>
                  <div className="opt-chips">
                    {JOIN_MAJORS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`opt-chip ${major === item ? 'is-selected' : ''}`}
                        onClick={() => setMajor(item)}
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

                <div>
                  <div className="opt-group-label">
                    <span>Preferred Committee</span>
                    <span className="opt-group-value">{committee}</span>
                  </div>
                  <div className="opt-chips">
                    {JOIN_COMMITTEES.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`opt-chip ${committee === item ? 'is-selected' : ''}`}
                        onClick={() => setCommittee(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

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
                    <span className="reg-label">BAU Student ID</span>
                    <input
                      type="text"
                      className="reg-input"
                      placeholder="e.g. 32104019"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      required
                    />
                  </label>

                  <label className="reg-field">
                    <span className="reg-label">University Email</span>
                    <input
                      type="email"
                      className="reg-input"
                      placeholder="student@bau.edu.jo"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </label>

                  <label className="reg-field">
                    <span className="reg-label">GitHub / LinkedIn (Optional)</span>
                    <input
                      type="url"
                      className="reg-input"
                      placeholder="https://github.com/username"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                    />
                  </label>

                  <label className="reg-field is-full">
                    <span className="reg-label">
                      What would you like to learn or contribute? (Optional)
                    </span>
                    <textarea
                      className="reg-textarea"
                      rows={3}
                      placeholder="Share your technical interests or past projects..."
                      value={motivation}
                      onChange={(e) => setMotivation(e.target.value)}
                    />
                  </label>
                </div>

                {error && (
                  <p className="reg-error" role="alert">
                    {error}
                  </p>
                )}

                <div className="reg-submit-row">
                  <button type="submit" className="join-event-btn motion-cta-btn">
                    Submit Membership Application
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        <SiteFooter />
      </div>
    </section>
  );
}
