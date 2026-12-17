import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {ArrowRight, Award, Users} from 'lucide-react';
import {
  ABOUT_CONTACT_COPY,
  ABOUT_INTRO,
  ABOUT_TEAM_MEMBERS,
  CHAPTER_ACHIEVEMENTS,
  CHAPTER_STATISTICS,
  MISSION_VISION,
  WHAT_WE_DO_AREAS,
  WHY_JOIN_ITEMS,
} from '../data/aboutData';
import {CountUpMetric, MaskedHeadline} from '../motion/MotionPrimitives';
import {MOTION_STAGGER} from '../motion/tokens';
import {
  useContainerParallax,
  usePageLifecycle,
  useScrollReveal,
} from '../motion/usePageMotion';
import type {SubmittedInquiry} from '../types/submissions';
import {SiteFooter} from './SiteFooter';

interface AboutPageProps {
  isOpen: boolean;
  isTransitioning?: boolean;
  onGoEvents: () => void;
}

export function AboutPage({isOpen, isTransitioning = false, onGoEvents}: AboutPageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const {stageReady, cycleKey, reducedMotion} = usePageLifecycle(isOpen, isTransitioning);

  useScrollReveal(sectionRef, isOpen, stageReady, reducedMotion, cycleKey);
  useContainerParallax(sectionRef, isOpen, reducedMotion);

  const statsGridRef = useRef<HTMLDivElement>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<SubmittedInquiry | null>(null);
  const [statsVisible, setStatsVisible] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStatsVisible(false);
      return;
    }
    if (reducedMotion) {
      setStatsVisible(true);
      return;
    }
    const container = sectionRef.current;
    const grid = statsGridRef.current;
    if (!container || !grid || !stageReady) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStatsVisible(true);
          io.disconnect();
        }
      },
      {root: container, threshold: 0.12},
    );
    io.observe(grid);
    return () => io.disconnect();
  }, [isOpen, reducedMotion, stageReady]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedMessage = message.trim();

    if (!trimmedFirst) {
      setError('Please enter your first name.');
      return;
    }
    if (!trimmedLast) {
      setError('Please enter your last name.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (trimmedPhone) {
      const digitsOnly = trimmedPhone.replace(/[^\d]/g, '');
      if (!/^[+\d\s()-]{7,20}$/.test(trimmedPhone) || digitsOnly.length < 7) {
        setError('Please enter a valid phone number or leave the field blank.');
        return;
      }
    }
    if (trimmedMessage.length < 10) {
      setError('Please enter a message of at least 10 characters.');
      return;
    }

    setError('');
    setSubmitted({
      firstName: trimmedFirst,
      lastName: trimmedLast,
      email: trimmedEmail,
      phone: trimmedPhone,
      message: trimmedMessage,
    });
  };

  return (
    <section
      id="about"
      ref={sectionRef}
      className={isOpen ? 'is-open' : ''}
      aria-hidden={!isOpen}
    >
      <div className="about-shell">
        {/* 1. About Us – Introduction */}
        <header className="about-intro-section">
          <div className="about-intro-grid">
            <div className="about-intro-copy">
              <p
                className="subpage-kicker"
                data-reveal="rise"
                style={{'--reveal-delay': '0ms'} as CSSProperties}
              >
                {ABOUT_INTRO.kicker}
              </p>

              <MaskedHeadline
                as="h1"
                text={ABOUT_INTRO.heading}
                className="about-hero-heading"
                active={stageReady}
                reducedMotion={reducedMotion}
                baseDelayMs={50}
                staggerMs={46}
              />

              <div className="about-intro-paragraphs">
                {ABOUT_INTRO.paragraphs.map((paragraph, idx) => (
                  <p
                    key={paragraph}
                    data-reveal="rise"
                    style={
                      {
                        '--reveal-delay': `${180 + idx * 75}ms`,
                      } as CSSProperties
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
              <div
                className="about-intro-actions"
                data-reveal="rise"
                style={{'--reveal-delay': '380ms'} as CSSProperties}
              >
                <button
                  type="button"
                  className="subpage-primary-btn motion-cta-btn"
                  onClick={onGoEvents}
                >
                  <span>Explore Upcoming Events</span>
                  <ArrowRight size={16} strokeWidth={2} className="motion-cta-arrow" />
                </button>
                <button
                  type="button"
                  className="subpage-text-link motion-text-link"
                  onClick={() =>
                    document
                      .getElementById('about-contact')
                      ?.scrollIntoView({behavior: 'smooth', block: 'start'})
                  }
                >
                  Get Involved →
                </button>
              </div>
            </div>

            <div
              className="about-architectural-panel about-parallax-panel"
              data-reveal="scale-settle"
              style={{'--reveal-delay': '140ms'} as CSSProperties}
              aria-hidden="true"
            >
              <svg
                className="about-geometric-diagram about-parallax-diagram"
                viewBox="0 0 320 280"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <pattern
                    id="aboutGridDots"
                    x="0"
                    y="0"
                    width="24"
                    height="24"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle cx="2" cy="2" r="1.2" fill="rgba(255,255,255,0.16)" />
                  </pattern>
                </defs>
                <rect x="8" y="8" width="304" height="264" rx="10" fill="url(#aboutGridDots)" />
                <circle
                  cx="160"
                  cy="140"
                  r="86"
                  stroke="rgba(242,140,40,0.45)"
                  strokeWidth="1.25"
                />
                <circle
                  className="about-diagram-orbit"
                  cx="160"
                  cy="140"
                  r="58"
                  stroke="rgba(88,178,230,0.42)"
                  strokeWidth="1.25"
                  strokeDasharray="4 6"
                />
                <path
                  d="M74 140 H246 M160 54 V226"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1"
                />
                <polygon
                  className="about-diagram-diamond"
                  points="160,84 216,140 160,196 104,140"
                  stroke="rgba(245,245,247,0.34)"
                  strokeWidth="1.2"
                />
                <circle cx="160" cy="54" r="3.5" fill="#F28C28" />
                <circle cx="246" cy="140" r="3.5" fill="#58B2E6" />
                <circle cx="160" cy="226" r="3.5" fill="#F28C28" />
                <circle cx="74" cy="140" r="3.5" fill="#58B2E6" />
                <circle className="about-diagram-core" cx="160" cy="140" r="6" fill="#F28C28" />
              </svg>
              <div className="about-diagram-caption">
                <span>IEEE Computer Society</span>
                <span aria-hidden="true">·</span>
                <span>Al-Balqa Applied University</span>
              </div>
            </div>
          </div>

          <div className="about-highlights-strip">
            {ABOUT_INTRO.highlights.map((item, idx) => (
              <div
                key={item.title}
                className="about-highlight-cell"
                data-reveal="rise"
                style={
                  {
                    '--reveal-delay': `${idx * MOTION_STAGGER.stripItemMs}ms`,
                  } as CSSProperties
                }
              >
                <h2 className="about-highlight-title">{item.title}</h2>
                <p className="about-highlight-detail">{item.detail}</p>
              </div>
            ))}
          </div>
        </header>

        {/* 2. Chapter Statistics */}
        <section className="about-section" aria-labelledby="about-stats-heading">
          <div
            className="about-section-header"
            data-reveal="rise"
            style={{'--reveal-delay': '0ms'} as CSSProperties}
          >
            <div>
              <p className="subpage-kicker">Chapter Overview</p>
              <h2 id="about-stats-heading" className="about-section-heading">
                Chapter Statistics
              </h2>
            </div>
            <p className="about-section-aside">
              Verified chapter records updated as events and activities take place.
            </p>
          </div>

          <div ref={statsGridRef} className="about-stats-grid" data-reveal="rise">
            {CHAPTER_STATISTICS.map((stat, idx) => (
              <div
                key={stat.id}
                className="about-stat-card motion-interactive-card"
                data-reveal="clip-up"
                style={
                  {
                    '--reveal-delay': `${idx * MOTION_STAGGER.cardMs}ms`,
                  } as CSSProperties
                }
              >
                <div className="about-stat-value tabular-nums">
                  <CountUpMetric
                    value={stat.value}
                    active={statsVisible}
                    reducedMotion={reducedMotion}
                  />
                </div>
                <div className="about-stat-label">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Our Mission & Vision */}
        <section className="about-section" aria-labelledby="about-mission-heading">
          <div
            className="about-section-header"
            data-reveal="rise"
            style={{'--reveal-delay': '0ms'} as CSSProperties}
          >
            <div>
              <p className="subpage-kicker">Purpose & Direction</p>
              <h2 id="about-mission-heading" className="about-section-heading">
                Our Mission &amp; Vision
              </h2>
            </div>
          </div>

          <div className="about-mv-grid">
            <article
              className="about-mv-card motion-interactive-card"
              data-reveal="slide-left"
              style={{'--reveal-delay': '40ms'} as CSSProperties}
            >
              <div className="chapter-card-index tabular-nums">
                {MISSION_VISION.mission.index}
              </div>
              <h3 className="about-mv-title">{MISSION_VISION.mission.title}</h3>
              <p className="about-mv-body">{MISSION_VISION.mission.statement}</p>
            </article>

            <article
              className="about-mv-card motion-interactive-card"
              data-reveal="slide-right"
              style={{'--reveal-delay': '130ms'} as CSSProperties}
            >
              <div className="chapter-card-index tabular-nums">
                {MISSION_VISION.vision.index}
              </div>
              <h3 className="about-mv-title">{MISSION_VISION.vision.title}</h3>
              <p className="about-mv-body">{MISSION_VISION.vision.statement}</p>
            </article>
          </div>
        </section>

        {/* 4. Why Join IEEE Computer Society? */}
        <section className="about-section" aria-labelledby="about-why-heading">
          <div
            className="about-section-header"
            data-reveal="rise"
            style={{'--reveal-delay': '0ms'} as CSSProperties}
          >
            <div>
              <p className="subpage-kicker">Member Value</p>
              <h2 id="about-why-heading" className="about-section-heading">
                Why Join IEEE Computer Society?
              </h2>
            </div>
            <p className="about-section-aside">
              Built for BAU students eager to practice computing in a collaborative peer
              environment.
            </p>
          </div>

          <div className="about-why-grid">
            {WHY_JOIN_ITEMS.map((item, idx) => (
              <article
                key={item.id}
                className="chapter-card about-why-card motion-interactive-card"
                data-reveal="clip-up"
                style={
                  {
                    '--reveal-delay': `${(idx % 3) * MOTION_STAGGER.cardMs}ms`,
                  } as CSSProperties
                }
              >
                <div className="chapter-card-index tabular-nums">{item.index}</div>
                <h3 className="chapter-card-title">{item.title}</h3>
                <p className="chapter-card-body">{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 5. What We Do */}
        <section className="about-section" aria-labelledby="about-activities-heading">
          <div
            className="about-section-header"
            data-reveal="rise"
            style={{'--reveal-delay': '0ms'} as CSSProperties}
          >
            <div>
              <p className="subpage-kicker">Areas of Exploration</p>
              <h2 id="about-activities-heading" className="about-section-heading">
                What We Do
              </h2>
            </div>
            <p className="about-section-aside">
              Core technical subjects and learning domains our student community focuses on.
            </p>
          </div>

          <div className="about-activities-grid">
            {WHAT_WE_DO_AREAS.map((area, idx) => (
              <article
                key={area.id}
                className="chapter-card about-activity-card motion-interactive-card"
                data-reveal="clip-up"
                style={
                  {
                    '--reveal-delay': `${(idx % 3) * MOTION_STAGGER.cardMs}ms`,
                  } as CSSProperties
                }
              >
                <div className="about-activity-top">
                  <span className="chapter-card-index tabular-nums">{area.index}</span>
                </div>
                <h3 className="chapter-card-title">{area.title}</h3>
                <p className="chapter-card-body">{area.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 6. Achievements & Highlights */}
        <section className="about-section" aria-labelledby="about-achievements-heading">
          <div
            className="about-section-header"
            data-reveal="rise"
            style={{'--reveal-delay': '0ms'} as CSSProperties}
          >
            <div>
              <p className="subpage-kicker">Milestones</p>
              <h2 id="about-achievements-heading" className="about-section-heading">
                Achievements &amp; Highlights
              </h2>
            </div>
          </div>

          {CHAPTER_ACHIEVEMENTS.length > 0 ? (
            <div className="about-achievements-grid">
              {CHAPTER_ACHIEVEMENTS.map((item, idx) => (
                <article
                  key={item.id}
                  className="chapter-card motion-interactive-card"
                  data-reveal="clip-up"
                  style={
                    {
                      '--reveal-delay': `${(idx % 3) * MOTION_STAGGER.cardMs}ms`,
                    } as CSSProperties
                  }
                >
                  <div className="about-achievement-meta">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.date}</span>
                  </div>
                  <h3 className="chapter-card-title">{item.title}</h3>
                  <p className="chapter-card-body">{item.summary}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="about-empty-state" data-reveal="rise">
              <div className="about-empty-icon" aria-hidden="true">
                <Award size={20} strokeWidth={1.75} />
              </div>
              <div className="about-empty-copy">
                <h3 className="about-empty-title">Achievements Coming Soon</h3>
                <p className="about-empty-body">
                  Verified chapter milestones, competition results, and member recognitions
                  will be published in this section as they are recorded.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* 7. Meet Our Team */}
        <section className="about-section" aria-labelledby="about-team-heading">
          <div
            className="about-section-header"
            data-reveal="rise"
            style={{'--reveal-delay': '0ms'} as CSSProperties}
          >
            <div>
              <p className="subpage-kicker">Chapter Organizers</p>
              <h2 id="about-team-heading" className="about-section-heading">
                Meet Our Team
              </h2>
            </div>
            <p className="about-section-aside">
              Student organizers supporting workshops, peer sessions, and chapter operations
              at Al-Balqa Applied University.
            </p>
          </div>

          {ABOUT_TEAM_MEMBERS.length > 0 ? (
            <div className="team-grid">
              {ABOUT_TEAM_MEMBERS.map((member, idx) => (
                <article
                  key={member.id}
                  className="chapter-card motion-interactive-card"
                  data-reveal="clip-up"
                  style={
                    {
                      '--reveal-delay': `${(idx % 3) * MOTION_STAGGER.cardMs}ms`,
                    } as CSSProperties
                  }
                >
                  <h3 className="chapter-card-title">{member.name}</h3>
                  <div className="team-role">{member.role}</div>
                  {member.focus && <p className="chapter-card-body">{member.focus}</p>}
                </article>
              ))}
            </div>
          ) : (
            <div
              className="about-empty-state"
              data-testid="about-team-empty"
              data-reveal="rise"
            >
              <div className="about-empty-icon" aria-hidden="true">
                <Users size={20} strokeWidth={1.75} />
              </div>
              <div className="about-empty-copy">
                <h3 className="about-empty-title">Team Roster Pending Publication</h3>
                <p className="about-empty-body">
                  Official chapter team members will be listed here once finalized.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* 8. Contact & Get Involved */}
        <section
          id="about-contact"
          className="about-section about-contact-section"
          aria-labelledby="about-contact-heading"
        >
          <div className="split-page-grid">
            <div
              className="split-page-info"
              data-reveal="slide-left"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              <p className="subpage-kicker">Contact &amp; Get Involved</p>
              <h2 id="about-contact-heading" className="about-section-heading">
                {ABOUT_CONTACT_COPY.heading}
              </h2>
              <p className="subpage-intro">{ABOUT_CONTACT_COPY.body}</p>
            </div>

            <div
              className="split-page-form-wrap"
              data-reveal="slide-right"
              style={{'--reveal-delay': '100ms'} as CSSProperties}
            >
              {submitted ? (
                <div className="reg-confirmation motion-confirm-enter" role="status">
                  <h3 className="reg-confirmation-title">Inquiry Validated</h3>
                  <p className="reg-confirmation-body">
                    Thank you, {submitted.firstName} {submitted.lastName}. Your inquiry
                    from {submitted.email}
                    {submitted.phone ? ` (${submitted.phone})` : ''} has passed this page&apos;s
                    validation. It has not been sent or stored because backend integration is
                    not enabled yet.
                  </p>
                  <button
                    type="button"
                    className="subpage-secondary-btn"
                    onClick={() => {
                      setSubmitted(null);
                      setMessage('');
                    }}
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form className="page-options" onSubmit={handleSubmit} noValidate>
                  <div className="reg-form-grid">
                    <label className="reg-field">
                      <span className="reg-label">First Name</span>
                      <input
                        type="text"
                        name="firstName"
                        className="reg-input"
                        placeholder="First name"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                      />
                    </label>

                    <label className="reg-field">
                      <span className="reg-label">Last Name</span>
                      <input
                        type="text"
                        name="lastName"
                        className="reg-input"
                        placeholder="Last name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                      />
                    </label>

                    <label className="reg-field">
                      <span className="reg-label">Email Address</span>
                      <input
                        type="email"
                        name="email"
                        className="reg-input"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </label>

                    <label className="reg-field">
                      <span className="reg-label">Phone Number (Optional)</span>
                      <input
                        type="tel"
                        name="phone"
                        className="reg-input"
                        placeholder="Optional phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </label>

                    <label className="reg-field is-full">
                      <span className="reg-label">Message</span>
                      <textarea
                        name="message"
                        className="reg-textarea"
                        rows={5}
                        placeholder="Share your question, project idea, or how you would like to collaborate..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        required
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
                      Send Message
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        <SiteFooter />
      </div>
    </section>
  );
}
