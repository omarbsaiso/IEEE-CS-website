import {useRef, type CSSProperties} from 'react';
import {ArrowRight, CalendarDays, FolderOpen} from 'lucide-react';
import {WHAT_WE_DO_AREAS} from '../data/aboutData';
import {
  CHAPTER_CONTACT,
  CHAPTER_PROJECTS,
  HOME_ACTIVITY_AREAS,
  HOME_PROBLEM_SOLVING_PILLARS,
  HOME_WHY_JOIN,
} from '../data/chapter';
import {OFFICIAL_COMMITTEES} from '../data/committees';
import {UPCOMING_EVENTS} from '../data/events';
import {MaskedHeadline} from '../motion/MotionPrimitives';
import {MOTION_STAGGER} from '../motion/tokens';
import {
  useContainerParallax,
  usePageLifecycle,
  useScrollReveal,
} from '../motion/usePageMotion';
import {IeeeParticleLogo} from './IeeeParticleLogo';
import type {NavSection} from './NavBar';
import {SiteFooter} from './SiteFooter';

interface HomePageProps {
  isOpen: boolean;
  isTransitioning?: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenEvent?: (eventIndex: number) => void;
}

export function HomePage({
  isOpen,
  isTransitioning = false,
  onNavigate,
  onOpenEvent,
}: HomePageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const {stageReady, cycleKey, reducedMotion} = usePageLifecycle(isOpen, isTransitioning);

  useScrollReveal(sectionRef, isOpen, stageReady, reducedMotion, cycleKey);
  useContainerParallax(sectionRef, isOpen, reducedMotion);

  const featuredEvents = UPCOMING_EVENTS.slice(0, 3);
  const workshopEntries = UPCOMING_EVENTS.map((event, index) => ({event, index})).filter(
    ({event}) => /workshop|lab|course|training|session/i.test(`${event.category} ${event.title}`),
  );
  const workshopsCommittee = OFFICIAL_COMMITTEES.find(
    (committee) => committee.id === 'educational-workshops',
  );
  const workshopDomains = WHAT_WE_DO_AREAS.slice(0, 5).map((area) => area.title);
  const featuredProjects = CHAPTER_PROJECTS.slice(0, 4);

  const openRealEvent = (index: number) => {
    if (onOpenEvent) {
      onOpenEvent(index);
    } else {
      onNavigate('events');
    }
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      className={isOpen ? 'is-open' : ''}
      aria-hidden={!isOpen}
    >
      <div className="home-ambient-field" aria-hidden="true" />

      <div className="subpage-container home-motion-root">
        {/* A. Hero Content */}
        <div className="home-hero">
          <div className="home-hero-main">
            <p
              className="subpage-kicker"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              Student Branch Chapter · Al-Balqa Applied University
            </p>

            <MaskedHeadline
              as="h1"
              text="IEEE Computer Society – BAU"
              className="home-hero-title"
              active={stageReady}
              reducedMotion={reducedMotion}
              baseDelayMs={55}
              staggerMs={38}
            />

            <p
              className="home-hero-lead"
              data-reveal="rise"
              style={{'--reveal-delay': '260ms'} as CSSProperties}
            >
              A student-led computing branch at Al-Balqa Applied University dedicated to
              computer science, software engineering, technology, continuous learning, and
              practical student development.
            </p>

            <div
              className="home-hero-actions"
              data-reveal="rise"
              style={{'--reveal-delay': '340ms'} as CSSProperties}
            >
              <button
                type="button"
                className="subpage-primary-btn motion-cta-btn"
                onClick={() => onNavigate('about')}
              >
                <span>About Our Chapter</span>
                <ArrowRight size={16} strokeWidth={2} className="motion-cta-arrow" />
              </button>
              <button
                type="button"
                className="subpage-text-link motion-text-link"
                onClick={() => onNavigate('join')}
              >
                Learn About Joining →
              </button>
            </div>
          </div>

          <div
            className="home-hero-visual"
            data-reveal="scale-settle"
            style={{'--reveal-delay': '120ms'} as CSSProperties}
          >
            <IeeeParticleLogo isActive={isOpen} />
          </div>
        </div>

        <div className="home-tracks-section about-shell">
          {/* B. Introduction / About Us */}
          <section aria-labelledby="home-about-heading">
            <div
              className="home-section-head"
              data-reveal="rise"
              style={{'--reveal-delay': '40ms'} as CSSProperties}
            >
              <div>
                <p className="subpage-kicker">Who We Are</p>
                <h2 id="home-about-heading" className="about-section-heading">
                  Introduction to IEEE Computer Society – BAU
                </h2>
              </div>
              <button
                type="button"
                className="subpage-text-link motion-text-link"
                onClick={() => onNavigate('about')}
              >
                Explore About Us →
              </button>
            </div>

            <div className="about-mv-grid">
              <article
                className="about-mv-card motion-interactive-card"
                data-reveal="clip-up"
                style={{'--reveal-delay': '0ms'} as CSSProperties}
              >
                <div className="chapter-card-index tabular-nums">01</div>
                <h3 className="about-mv-title">Our Student Branch at BAU</h3>
                <p className="about-mv-body">
                  IEEE Computer Society – BAU brings together students at Al-Balqa Applied
                  University who share an interest in computing, software engineering, and
                  emerging technologies—creating a welcoming campus space to ask questions,
                  practice skills, and learn collaboratively.
                </p>
              </article>

              <article
                className="about-mv-card motion-interactive-card"
                data-reveal="clip-up"
                style={{'--reveal-delay': `${MOTION_STAGGER.cardMs}ms`} as CSSProperties}
              >
                <div className="chapter-card-index tabular-nums">02</div>
                <h3 className="about-mv-title">Connected to the IEEE Community</h3>
                <p className="about-mv-body">
                  As part of the broader IEEE Computer Society community, our student branch
                  connects BAU learners with global technical standards, peer knowledge
                  sharing, and educational initiatives that support academic and
                  professional growth in computing.
                </p>
              </article>
            </div>
          </section>

          {/* C. What We Do */}
          <section className="about-section" aria-labelledby="home-what-we-do-heading">
            <div
              className="about-section-header"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              <div>
                <p className="subpage-kicker">Chapter Activities</p>
                <h2 id="home-what-we-do-heading" className="about-section-heading">
                  What We Do
                </h2>
              </div>
              <p className="about-section-aside">
                Core areas of student activity organized across our branch committees and
                technical tracks.
              </p>
            </div>

            <div className="about-activities-grid">
              {HOME_ACTIVITY_AREAS.map((area, idx) => (
                <article
                  key={area.number}
                  className="chapter-card motion-interactive-card"
                  data-reveal="clip-up"
                  style={
                    {
                      '--reveal-delay': `${(idx % 3) * MOTION_STAGGER.cardMs}ms`,
                    } as CSSProperties
                  }
                >
                  <div className="chapter-card-index tabular-nums">{area.number}</div>
                  <h3 className="chapter-card-title">{area.title}</h3>
                  <p className="chapter-card-body">{area.detail}</p>
                </article>
              ))}
            </div>
          </section>

          {/* D. Featured Events */}
          <section className="about-section" aria-labelledby="home-events-heading">
            <div
              className="home-section-head"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              <div>
                <p className="subpage-kicker">Events Calendar</p>
                <h2 id="home-events-heading" className="about-section-heading">
                  Featured Events
                </h2>
              </div>
              <button
                type="button"
                className="subpage-text-link motion-text-link"
                onClick={() => onNavigate('events')}
              >
                Explore Events Page →
              </button>
            </div>

            {featuredEvents.length > 0 ? (
              <div className="home-highlights-grid">
                {featuredEvents.map((event, idx) => (
                  <article
                    key={event.id}
                    className="chapter-card motion-interactive-card"
                    data-reveal="clip-up"
                    style={
                      {
                        '--reveal-delay': `${idx * MOTION_STAGGER.cardMs}ms`,
                      } as CSSProperties
                    }
                  >
                    <div className="project-meta-line">
                      <span>{event.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{event.date}</span>
                    </div>
                    <h3 className="chapter-card-title">{event.title}</h3>
                    <p className="chapter-card-body">{event.description}</p>
                    <button
                      type="button"
                      className="chapter-card-link"
                      onClick={() => openRealEvent(idx)}
                    >
                      <span>View Event Details</span>
                      <ArrowRight size={14} strokeWidth={2} className="motion-cta-arrow" />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div
                className="about-empty-state"
                data-reveal="rise"
                style={{'--reveal-delay': '60ms'} as CSSProperties}
              >
                <div className="about-empty-icon" aria-hidden="true">
                  <CalendarDays size={20} strokeWidth={1.75} />
                </div>
                <div className="about-empty-copy">
                  <h3 className="about-empty-title">No Upcoming Events Announced Yet</h3>
                  <p className="about-empty-body">
                    There are currently no scheduled chapter events published. Upcoming
                    sessions, competitions, and announcements will appear here once finalized.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* E. Workshops and Learning Opportunities */}
          <section className="about-section" aria-labelledby="home-workshops-heading">
            <div
              className="home-section-head"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              <div>
                <p className="subpage-kicker">Learning Opportunities</p>
                <h2 id="home-workshops-heading" className="about-section-heading">
                  Workshops &amp; Educational Sessions
                </h2>
              </div>
              <button
                type="button"
                className="subpage-text-link motion-text-link"
                onClick={() => onNavigate('events')}
              >
                Check Upcoming Workshops →
              </button>
            </div>

            {workshopEntries.length > 0 ? (
              <div className="home-highlights-grid">
                {workshopEntries.slice(0, 3).map(({event, index}, idx) => (
                  <article
                    key={event.id}
                    className="chapter-card motion-interactive-card"
                    data-reveal="clip-up"
                    style={
                      {
                        '--reveal-delay': `${idx * MOTION_STAGGER.cardMs}ms`,
                      } as CSSProperties
                    }
                  >
                    <div className="project-meta-line">
                      <span>{event.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>{event.location}</span>
                    </div>
                    <h3 className="chapter-card-title">{event.title}</h3>
                    <p className="chapter-card-body">{event.description}</p>
                    <button
                      type="button"
                      className="chapter-card-link"
                      onClick={() => openRealEvent(index)}
                    >
                      <span>View Session Details</span>
                      <ArrowRight size={14} strokeWidth={2} className="motion-cta-arrow" />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="about-mv-grid">
                <article
                  className="about-mv-card motion-interactive-card"
                  data-reveal="clip-up"
                  style={{'--reveal-delay': '0ms'} as CSSProperties}
                >
                  <div className="chapter-card-index tabular-nums">01</div>
                  <h3 className="about-mv-title">Educational Workshops Focus</h3>
                  <p className="about-mv-body">
                    {workshopsCommittee?.purpose ??
                      'Our Educational Workshops committee prepares practical courses and student sessions aligned with modern computing fields.'}{' '}
                    Core technical areas include {workshopDomains.join(', ')}.
                  </p>
                  <button
                    type="button"
                    className="chapter-card-link"
                    onClick={() => onNavigate('team')}
                  >
                    <span>Explore Educational Workshops Committee</span>
                    <ArrowRight size={14} strokeWidth={2} className="motion-cta-arrow" />
                  </button>
                </article>

                <article
                  className="about-mv-card motion-interactive-card"
                  data-reveal="clip-up"
                  style={{'--reveal-delay': `${MOTION_STAGGER.cardMs}ms`} as CSSProperties}
                >
                  <div className="chapter-card-index tabular-nums">02</div>
                  <h3 className="about-mv-title">Session Schedules &amp; Announcements</h3>
                  <p className="about-mv-body">
                    No workshop currently has open registration. When new sessions, dates,
                    and seat details are announced by the branch team, they will be
                    published on our Events page.
                  </p>
                  <button
                    type="button"
                    className="chapter-card-link"
                    onClick={() => onNavigate('events')}
                  >
                    <span>Go to Events Page</span>
                    <ArrowRight size={14} strokeWidth={2} className="motion-cta-arrow" />
                  </button>
                </article>
              </div>
            )}
          </section>

          {/* F. Problem Solving and Programming */}
          <section className="about-section" aria-labelledby="home-ps-heading">
            <div
              className="about-section-header"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              <div>
                <p className="subpage-kicker">Technical Foundations</p>
                <h2 id="home-ps-heading" className="about-section-heading">
                  Problem Solving &amp; Programming
                </h2>
              </div>
              <p className="about-section-aside">
                Supporting student interest in programming, problem solving, and competitive
                programming through structured analytical practice.
              </p>
            </div>

            <div className="about-highlights-strip">
              {HOME_PROBLEM_SOLVING_PILLARS.map((pillar, idx) => (
                <div
                  key={pillar.title}
                  className="about-highlight-cell"
                  data-reveal="rise"
                  style={
                    {
                      '--reveal-delay': `${idx * MOTION_STAGGER.stripItemMs}ms`,
                    } as CSSProperties
                  }
                >
                  <h3 className="about-highlight-title">{pillar.title}</h3>
                  <p className="about-highlight-detail">{pillar.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* G. Committees and Student Participation */}
          <section className="about-section" aria-labelledby="home-committees-heading">
            <div
              className="home-section-head"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              <div>
                <p className="subpage-kicker">Get Involved</p>
                <h2 id="home-committees-heading" className="about-section-heading">
                  Committees &amp; Student Participation
                </h2>
              </div>
              <button
                type="button"
                className="subpage-text-link motion-text-link"
                onClick={() => onNavigate('team')}
              >
                Explore All Committees on Teams →
              </button>
            </div>

            <div className="about-why-grid">
              {OFFICIAL_COMMITTEES.map((committee, idx) => (
                <article
                  key={committee.id}
                  className="chapter-card about-why-card motion-interactive-card"
                  data-reveal="clip-up"
                  style={
                    {
                      '--reveal-delay': `${(idx % 3) * MOTION_STAGGER.cardMs}ms`,
                    } as CSSProperties
                  }
                >
                  <div className="chapter-card-index tabular-nums">{committee.index}</div>
                  <h3 className="chapter-card-title">{committee.name}</h3>
                  <p className="chapter-card-body">{committee.primaryFocus}</p>
                  <button
                    type="button"
                    className="chapter-card-link"
                    onClick={() => onNavigate('team')}
                  >
                    <span>Explore Committee</span>
                    <ArrowRight size={14} strokeWidth={2} className="motion-cta-arrow" />
                  </button>
                </article>
              ))}
            </div>
          </section>

          {/* H. Why Join Us? */}
          <section className="about-section" aria-labelledby="home-why-join-heading">
            <div
              className="home-section-head"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              <div>
                <p className="subpage-kicker">Member Value</p>
                <h2 id="home-why-join-heading" className="about-section-heading">
                  Why Join IEEE Computer Society – BAU?
                </h2>
              </div>
              <button
                type="button"
                className="subpage-text-link motion-text-link"
                onClick={() => onNavigate('join')}
              >
                Visit Join Us Page →
              </button>
            </div>

            <div className="about-activities-grid">
              {HOME_WHY_JOIN.map((benefit, idx) => (
                <article
                  key={benefit.number}
                  className="chapter-card motion-interactive-card"
                  data-reveal="clip-up"
                  style={
                    {
                      '--reveal-delay': `${(idx % 3) * MOTION_STAGGER.cardMs}ms`,
                    } as CSSProperties
                  }
                >
                  <div className="chapter-card-index tabular-nums">{benefit.number}</div>
                  <h3 className="chapter-card-title">{benefit.title}</h3>
                  <p className="chapter-card-body">{benefit.detail}</p>
                </article>
              ))}
            </div>
          </section>

          {/* I. Projects Highlights */}
          <section className="about-section" aria-labelledby="home-projects-heading">
            <div
              className="home-section-head"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              <div>
                <p className="subpage-kicker">Student Work</p>
                <h2 id="home-projects-heading" className="about-section-heading">
                  Projects Highlights
                </h2>
              </div>
              <button
                type="button"
                className="subpage-text-link motion-text-link"
                onClick={() => onNavigate('projects')}
              >
                Explore Projects Page →
              </button>
            </div>

            {featuredProjects.length > 0 ? (
              <div className="projects-grid">
                {featuredProjects.map((project, idx) => (
                  <article
                    key={project.id}
                    className="chapter-card motion-interactive-card"
                    data-reveal="clip-up"
                    style={
                      {
                        '--reveal-delay': `${(idx % 2) * MOTION_STAGGER.cardMs}ms`,
                      } as CSSProperties
                    }
                  >
                    <div className="project-meta-line">
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.semester}</span>
                    </div>
                    <h3 className="project-title">{project.title}</h3>
                    <div className="project-stack-line">{project.stack}</div>
                    <p className="chapter-card-body">{project.summary}</p>
                    <div className="project-outcome">{project.outcome}</div>
                  </article>
                ))}
              </div>
            ) : (
              <div
                className="about-empty-state"
                data-reveal="rise"
                style={{'--reveal-delay': '60ms'} as CSSProperties}
              >
                <div className="about-empty-icon" aria-hidden="true">
                  <FolderOpen size={20} strokeWidth={1.75} />
                </div>
                <div className="about-empty-copy">
                  <h3 className="about-empty-title">Student Projects Coming Soon</h3>
                  <p className="about-empty-body">
                    Verified student engineering projects and repositories from IEEE Computer
                    Society – BAU will be highlighted here once documented on the Projects
                    page.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* J. Call to Action / Contact */}
          <div className="subpage-footer-band" data-reveal="rise">
            <div className="subpage-footer-copy">
              Questions, workshop suggestions, or collaboration ideas? Connect with IEEE
              Computer Society – BAU through our Contact page, email us at{' '}
              <a href={CHAPTER_CONTACT.emailHref} className="contact-detail-link">
                {CHAPTER_CONTACT.email}
              </a>
              , or follow our official social channels below.
            </div>
            <button
              type="button"
              className="subpage-primary-btn motion-cta-btn"
              onClick={() => onNavigate('contact')}
            >
              <span>Contact Us</span>
              <ArrowRight size={16} strokeWidth={2} className="motion-cta-arrow" />
            </button>
          </div>
        </div>

        <SiteFooter />
      </div>
    </section>
  );
}
