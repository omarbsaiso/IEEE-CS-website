import {useRef, useState, type CSSProperties} from 'react';
import {ArrowRight, ChevronDown, FolderOpen} from 'lucide-react';
import {CHAPTER_PROJECTS, PROJECT_CATEGORIES} from '../data/chapter';
import {MaskedHeadline} from '../motion/MotionPrimitives';
import {MOTION_STAGGER} from '../motion/tokens';
import {usePageLifecycle, useScrollReveal} from '../motion/usePageMotion';
import type {NavSection} from './NavBar';
import {SiteFooter} from './SiteFooter';

interface ProjectsPageProps {
  isOpen: boolean;
  isTransitioning?: boolean;
  onNavigate: (section: NavSection) => void;
}

export function ProjectsPage({
  isOpen,
  isTransitioning = false,
  onNavigate,
}: ProjectsPageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const {stageReady, cycleKey, reducedMotion} = usePageLifecycle(isOpen, isTransitioning);

  const [selectedCategory, setSelectedCategory] =
    useState<(typeof PROJECT_CATEGORIES)[number]>('All');
  const [expandedId, setExpandedId] = useState<string | null>(
    CHAPTER_PROJECTS[0]?.id ?? null,
  );

  useScrollReveal(
    sectionRef,
    isOpen,
    stageReady,
    reducedMotion,
    `${cycleKey}-${selectedCategory}`,
  );

  const hasProjects = CHAPTER_PROJECTS.length > 0;
  const visibleProjects =
    selectedCategory === 'All'
      ? CHAPTER_PROJECTS
      : CHAPTER_PROJECTS.filter((project) => project.category === selectedCategory);

  return (
    <section
      id="projects"
      ref={sectionRef}
      className={isOpen ? 'is-open' : ''}
      aria-hidden={!isOpen}
    >
      <div className="subpage-container">
        <p
          className="subpage-kicker"
          data-reveal="rise"
          style={{'--reveal-delay': '0ms'} as CSSProperties}
        >
          Student R&D · Al-Balqa Applied University
        </p>

        <MaskedHeadline
          as="h1"
          text="Chapter Engineering Projects"
          className="subpage-title"
          active={stageReady}
          reducedMotion={reducedMotion}
          baseDelayMs={45}
          staggerMs={44}
        />

        <p
          className="subpage-intro"
          data-reveal="rise"
          style={{'--reveal-delay': '170ms'} as CSSProperties}
        >
          Open-source tools, campus utilities, and applied hardware prototypes developed
          by IEEE Computer Society student teams at BAU.
        </p>

        {hasProjects ? (
          <>
            <div
              className="filter-bar"
              role="tablist"
              aria-label="Filter projects by domain"
              data-reveal="rise"
              style={{'--reveal-delay': '240ms'} as CSSProperties}
            >
              {PROJECT_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === category}
                  className={`filter-tab ${selectedCategory === category ? 'is-active' : ''}`}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="projects-grid">
              {visibleProjects.map((project, index) => {
                const isExpanded = expandedId === project.id;
                const isFeatured = index === 0;
                return (
                  <article
                    key={`${selectedCategory}-${project.id}`}
                    className={`chapter-card project-card motion-interactive-card ${
                      isFeatured ? 'is-featured-project' : ''
                    }`}
                    data-reveal={isFeatured ? 'scale-settle' : 'clip-up'}
                    style={
                      {
                        '--reveal-delay': `${(index % 2) * MOTION_STAGGER.cardMs + (index > 1 ? 80 : 0)}ms`,
                      } as CSSProperties
                    }
                  >
                    <div className="project-meta-line">
                      <span className="tabular-nums">0{index + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.semester}</span>
                    </div>

                    <h2 className="project-title">{project.title}</h2>

                    <div className="project-stack-line">
                      <span>{project.lead}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.stack}</span>
                    </div>

                    <p className="chapter-card-body">{project.summary}</p>

                    <div className="project-outcome">{project.outcome}</div>

                    <div className="project-card-actions">
                      <button
                        type="button"
                        className="project-details-toggle"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedId((prev) => (prev === project.id ? null : project.id))
                        }
                      >
                        <span>
                          {isExpanded ? 'Hide Architecture Notes' : 'Read Architecture Notes'}
                        </span>
                        <ChevronDown
                          size={15}
                          strokeWidth={2}
                          className={`project-chevron ${isExpanded ? 'is-open' : ''}`}
                        />
                      </button>
                    </div>

                    <div className={`project-notes-accordion ${isExpanded ? 'is-open' : ''}`}>
                      <div className="project-notes-inner">
                        <ul className="project-highlights-list">
                          {project.highlights.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <div
            className="team-empty-state projects-empty-state"
            data-testid="projects-empty-state"
            data-reveal="rise"
            style={{'--reveal-delay': '240ms'} as CSSProperties}
          >
            <div className="team-empty-icon" aria-hidden="true">
              <FolderOpen size={20} strokeWidth={1.75} />
            </div>
            <div className="team-empty-copy">
              <h2 className="team-empty-title">Projects Coming Soon</h2>
              <p className="team-empty-body">
                Student engineering builds, repositories, and project showcases will be
                published here once documented by our chapter teams.
              </p>
            </div>
          </div>
        )}

        <div className="subpage-footer-band" data-reveal="rise">
          <div className="subpage-footer-copy">
            Have an engineering idea you want to build with a student team at BAU?
          </div>
          <button
            type="button"
            className="subpage-primary-btn motion-cta-btn"
            onClick={() => onNavigate('contact')}
          >
            <span>Pitch a Project</span>
            <ArrowRight size={16} strokeWidth={2} className="motion-cta-arrow" />
          </button>
        </div>

        <SiteFooter />
      </div>
    </section>
  );
}
