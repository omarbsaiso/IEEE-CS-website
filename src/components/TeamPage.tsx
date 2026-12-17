import {useRef, useState, type CSSProperties} from 'react';
import {ArrowRight, Users} from 'lucide-react';
import {TEAM_MEMBERS} from '../data/chapter';
import {OFFICIAL_COMMITTEES, type OfficialCommitteeId} from '../data/committees';
import {MaskedHeadline} from '../motion/MotionPrimitives';
import {MOTION_STAGGER} from '../motion/tokens';
import {usePageLifecycle, useScrollReveal} from '../motion/usePageMotion';
import type {NavSection} from './NavBar';
import {SiteFooter} from './SiteFooter';

interface TeamPageProps {
  isOpen: boolean;
  isTransitioning?: boolean;
  onNavigate: (section: NavSection) => void;
}

export function TeamPage({isOpen, isTransitioning = false, onNavigate}: TeamPageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const {stageReady, cycleKey, reducedMotion} = usePageLifecycle(isOpen, isTransitioning);

  const [activeCommitteeId, setActiveCommitteeId] = useState<OfficialCommitteeId>(
    OFFICIAL_COMMITTEES[0].id,
  );

  useScrollReveal(sectionRef, isOpen, stageReady, reducedMotion, `${cycleKey}-${activeCommitteeId}`);

  const activeCommittee =
    OFFICIAL_COMMITTEES.find((item) => item.id === activeCommitteeId) ??
    OFFICIAL_COMMITTEES[0];

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const handleExploreCommittee = (id: OfficialCommitteeId) => {
    setActiveCommitteeId(id);
    scrollToSection('team-committees');
  };

  return (
    <section
      id="team"
      ref={sectionRef}
      className={isOpen ? 'is-open' : ''}
      aria-hidden={!isOpen}
    >
      <div className="team-shell">
        {/* 1. Page Introduction */}
        <header className="team-hero">
          <div className="team-hero-copy">
            <p
              className="subpage-kicker"
              data-reveal="rise"
              style={{'--reveal-delay': '0ms'} as CSSProperties}
            >
              Teams &amp; Committees · Al-Balqa Applied University
            </p>

            <MaskedHeadline
              as="h1"
              text="Five Committees, One Student Community"
              className="team-hero-heading"
              active={stageReady}
              reducedMotion={reducedMotion}
              baseDelayMs={50}
              staggerMs={44}
            />

            <p
              className="team-hero-lead"
              data-reveal="rise"
              style={{'--reveal-delay': '210ms'} as CSSProperties}
            >
              The IEEE Computer Society at Al-Balqa Applied University brings together students
              across five working committees. Each team plays a vital part in advancing the
              chapter—from technical workshops and event logistics to partner outreach, social
              storytelling, and welcoming new members.
            </p>
            <div
              className="team-hero-actions"
              data-reveal="rise"
              style={{'--reveal-delay': '290ms'} as CSSProperties}
            >
              <button
                type="button"
                className="subpage-primary-btn motion-cta-btn"
                onClick={() => scrollToSection('team-committees')}
              >
                <span>Explore Our Committees</span>
                <ArrowRight size={16} strokeWidth={2} className="motion-cta-arrow" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="subpage-text-link motion-text-link"
                onClick={() => scrollToSection('team-members')}
              >
                Chapter Members →
              </button>
            </div>
          </div>

          <aside
            className="team-directory-card"
            aria-label="Chapter committees directory"
            data-reveal="slide-right"
            style={{'--reveal-delay': '130ms'} as CSSProperties}
          >
            <div className="team-directory-head">
              <span className="team-directory-title">Official Committees</span>
              <span className="team-directory-count tabular-nums">05 Teams</span>
            </div>
            <div className="team-directory-list">
              {OFFICIAL_COMMITTEES.map((committee, idx) => (
                <button
                  key={committee.id}
                  type="button"
                  data-reveal="rise"
                  style={
                    {
                      '--reveal-delay': `${180 + idx * MOTION_STAGGER.listRowMs}ms`,
                    } as CSSProperties
                  }
                  className={`team-directory-row ${
                    activeCommitteeId === committee.id ? 'is-selected' : ''
                  }`}
                  onClick={() => handleExploreCommittee(committee.id)}
                >
                  <span className="team-directory-num tabular-nums">{committee.index}</span>
                  <span className="team-directory-text">
                    <span className="team-directory-name">{committee.name}</span>
                    <span className="team-directory-sub">{committee.subtitle}</span>
                  </span>
                  <ArrowRight
                    size={15}
                    strokeWidth={2}
                    className="team-directory-arrow"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </aside>
        </header>

        {/* 2. Chapter Members / Our Team */}
        <section
          id="team-members"
          className="team-section"
          aria-labelledby="team-members-heading"
        >
          <div
            className="team-section-header"
            data-reveal="rise"
            style={{'--reveal-delay': '0ms'} as CSSProperties}
          >
            <div>
              <p className="subpage-kicker">Chapter Members</p>
              <h2 id="team-members-heading" className="team-section-heading">
                Our Team
              </h2>
            </div>
            <p className="team-section-aside">
              Student organizers and committee contributors supporting the IEEE Computer Society
              chapter at Al-Balqa Applied University.
            </p>
          </div>

          {TEAM_MEMBERS.length > 0 ? (
            <div className="team-grid">
              {TEAM_MEMBERS.map((member, idx) => (
                <article
                  key={member.id}
                  className="chapter-card team-card motion-interactive-card"
                  data-reveal="clip-up"
                  style={
                    {
                      '--reveal-delay': `${(idx % 3) * MOTION_STAGGER.cardMs}ms`,
                    } as CSSProperties
                  }
                >
                  <div className="team-identity">
                    <h3 className="team-name">{member.name}</h3>
                    <div className="team-role">{member.role}</div>
                  </div>
                  <div className="team-meta">
                    <span>{member.committee}</span>
                    <span aria-hidden="true">·</span>
                    <span>{member.major}</span>
                  </div>
                  <p className="chapter-card-body">{member.focus}</p>
                </article>
              ))}
            </div>
          ) : (
            <div
              className="team-empty-state"
              data-testid="team-members-empty"
              data-reveal="rise"
            >
              <div className="team-empty-icon" aria-hidden="true">
                <Users size={20} strokeWidth={1.75} />
              </div>
              <div className="team-empty-copy">
                <h3 className="team-empty-title">Team Roster Coming Soon</h3>
                <p className="team-empty-body">
                  Individual committee members and organizers will be published in this section
                  once finalized.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* 3. Our Committees */}
        <section
          id="team-committees"
          className="team-section"
          aria-labelledby="team-committees-heading"
        >
          <div
            className="team-section-header"
            data-reveal="rise"
            style={{'--reveal-delay': '0ms'} as CSSProperties}
          >
            <div>
              <p className="subpage-kicker">Official Structure</p>
              <h2 id="team-committees-heading" className="team-section-heading">
                Our Committees
              </h2>
            </div>
            <p className="team-section-aside">
              Select any committee below to review its purpose, core responsibilities, skills,
              and what you will gain as a student member.
            </p>
          </div>

          <div
            className="team-committee-tabs"
            role="tablist"
            aria-label="Official IEEE CS BAU committees"
            data-reveal="rise"
            style={{'--reveal-delay': '60ms'} as CSSProperties}
          >
            {OFFICIAL_COMMITTEES.map((committee) => {
              const selected = activeCommitteeId === committee.id;
              return (
                <button
                  key={committee.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`team-committee-tab ${selected ? 'is-active' : ''}`}
                  onClick={() => setActiveCommitteeId(committee.id)}
                >
                  <span className="team-tab-index tabular-nums">{committee.index}</span>
                  <span>{committee.name}</span>
                </button>
              );
            })}
          </div>

          <article
            key={activeCommittee.id}
            className="team-detail-stage team-stage-enter"
            aria-live="polite"
            aria-label={`${activeCommittee.name} details`}
            data-reveal="clip-up"
          >
            <div className="team-detail-summary">
              <div className="team-detail-meta">
                <span className="chapter-card-index tabular-nums">
                  {activeCommittee.index}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeCommittee.subtitle}</span>
              </div>

              <h3 className="team-detail-title">{activeCommittee.name}</h3>
              <p className="team-detail-purpose">{activeCommittee.purpose}</p>

              <div className="team-experience-box">
                <div className="fact-label">What You Will Learn &amp; Contribute</div>
                <p className="team-experience-copy">{activeCommittee.studentExperience}</p>
              </div>

              <div className="team-detail-actions">
                <button
                  type="button"
                  className="subpage-primary-btn motion-cta-btn"
                  onClick={() => onNavigate('join')}
                >
                  <span>Join {activeCommittee.name}</span>
                  <ArrowRight size={16} strokeWidth={2} className="motion-cta-arrow" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="team-detail-columns">
              <div className="team-detail-block">
                <h4 className="team-detail-subheading">Main Responsibilities</h4>
                <ul className="team-detail-list">
                  {activeCommittee.responsibilities.map((item, idx) => (
                    <li
                      key={item}
                      className="team-detail-bullet"
                      style={{'--bullet-idx': idx} as CSSProperties}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="team-detail-block">
                <h4 className="team-detail-subheading">Relevant Skills &amp; Interests</h4>
                <ul className="team-detail-list is-skills">
                  {activeCommittee.skillsAndInterests.map((skill, idx) => (
                    <li
                      key={skill}
                      className="team-detail-bullet"
                      style={{'--bullet-idx': idx + 2} as CSSProperties}
                    >
                      {skill}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        </section>

        <div className="subpage-footer-band" data-reveal="rise">
          <div className="subpage-footer-copy">
            Found a committee that matches your skills and interests? Apply to join our next
            onboarding cycle.
          </div>
          <button
            type="button"
            className="subpage-primary-btn motion-cta-btn"
            onClick={() => onNavigate('join')}
          >
            <span>Join a Committee</span>
            <ArrowRight size={16} strokeWidth={2} className="motion-cta-arrow" aria-hidden="true" />
          </button>
        </div>

        <SiteFooter />
      </div>
    </section>
  );
}
