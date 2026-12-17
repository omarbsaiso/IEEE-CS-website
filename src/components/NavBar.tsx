import {useEffect, useRef, useState} from 'react';
import {
  CalendarDays,
  ChevronDown,
  FolderOpen,
  Info,
  Mail,
  Users,
  X,
} from 'lucide-react';
import {IeeeCsLogo} from './IeeeCsLogo';

export type PageRoute =
  | 'home'
  | 'about'
  | 'team'
  | 'events'
  | 'list'
  | 'page'
  | 'projects'
  | 'contact'
  | 'join';

export type NavSection =
  | 'home'
  | 'about'
  | 'team'
  | 'events'
  | 'projects'
  | 'contact'
  | 'join';

interface NavBarProps {
  isSolid: boolean;
  activeView: PageRoute;
  isTransitioning?: boolean;
  onNavigate: (section: NavSection) => void;
}

const CENTER_LINKS: Array<{id: Exclude<NavSection, 'join'>; label: string}> = [
  {id: 'home', label: 'Home'},
  {id: 'about', label: 'About'},
  {id: 'team', label: 'Team'},
  {id: 'events', label: 'Events'},
  {id: 'projects', label: 'Projects'},
  {id: 'contact', label: 'Contact Us'},
];

const ABOUT_GROUP_LINKS: Array<{
  id: 'about' | 'team' | 'contact';
  label: string;
  icon: typeof Info;
}> = [
  {id: 'about', label: 'About', icon: Info},
  {id: 'team', label: 'Team', icon: Users},
  {id: 'contact', label: 'Contact Us', icon: Mail},
];

const EXPLORE_GROUP_LINKS: Array<{
  id: 'events' | 'projects';
  label: string;
  icon: typeof CalendarDays;
}> = [
  {id: 'events', label: 'Events', icon: CalendarDays},
  {id: 'projects', label: 'Projects', icon: FolderOpen},
];

export function NavBar({
  isSolid,
  activeView,
  isTransitioning = false,
  onNavigate,
}: NavBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutGroupOpen, setAboutGroupOpen] = useState(false);
  const [exploreGroupOpen, setExploreGroupOpen] = useState(false);

  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  const normalizedSection: NavSection =
    activeView === 'list' || activeView === 'page' ? 'events' : activeView;

  const isAboutGroupActive =
    normalizedSection === 'about' ||
    normalizedSection === 'team' ||
    normalizedSection === 'contact';
  const isExploreGroupActive =
    normalizedSection === 'events' || normalizedSection === 'projects';

  useEffect(() => {
    setMenuOpen(false);
  }, [activeView]);

  useEffect(() => {
    if (menuOpen) {
      const raf = requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
      wasOpenRef.current = true;
      return () => cancelAnimationFrame(raf);
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      setAboutGroupOpen(false);
      setExploreGroupOpen(false);
    }
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setMenuOpen(false);
        requestAnimationFrame(() => toggleButtonRef.current?.focus());
        return;
      }

      if (e.key === 'Tab' && drawerPanelRef.current) {
        const focusable = Array.from(
          drawerPanelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);

        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 1280) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [menuOpen]);

  const handleCloseDrawer = () => {
    setMenuOpen(false);
    requestAnimationFrame(() => toggleButtonRef.current?.focus());
  };

  const handleSelect = (section: NavSection) => {
    if (isTransitioning) return;
    setMenuOpen(false);
    onNavigate(section);
  };

  return (
    <>
      <header
        className={`nav ${isSolid ? 'is-solid' : ''} ${menuOpen ? 'has-mobile-menu' : ''} ${
          isTransitioning ? 'is-transitioning' : ''
        }`}
        aria-busy={isTransitioning}
      >
        <div className="nav-brand-zone">
          <button
            type="button"
            className="nav-logo nav-item-anim"
            style={{'--i': 5} as React.CSSProperties}
            onClick={() => handleSelect('home')}
            aria-label="IEEE Computer Society — Al-Balqa Applied University"
          >
            <IeeeCsLogo />
          </button>
        </div>

        <nav className="nav-links" aria-label="Primary">
          {CENTER_LINKS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link nav-item-anim ${normalizedSection === item.id ? 'is-active' : ''}`}
              style={{'--i': 6 + idx} as React.CSSProperties}
              onClick={() => handleSelect(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="nav-action-zone">
          <button
            type="button"
            className={`nav-join-btn nav-item-anim ${normalizedSection === 'join' ? 'is-active' : ''}`}
            style={{'--i': 12} as React.CSSProperties}
            onClick={() => handleSelect('join')}
          >
            Join Us
          </button>

          <button
            ref={toggleButtonRef}
            type="button"
            className={`nav-menu-toggle ${menuOpen ? 'is-open' : ''}`}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="site-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="nav-hamburger-icon" aria-hidden="true">
              <span className="nav-hamburger-bar" />
              <span className="nav-hamburger-bar" />
              <span className="nav-hamburger-bar" />
            </span>
          </button>
        </div>
      </header>

      <div
        id="site-nav-drawer"
        className={`nav-drawer-root ${menuOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={!menuOpen}
      >
        <div
          className="nav-drawer-backdrop"
          onClick={handleCloseDrawer}
          aria-hidden="true"
        />

        <div ref={drawerPanelRef} className="nav-drawer-panel">
          <div className="nav-drawer-header">
            <button
              type="button"
              className="nav-drawer-brand"
              onClick={() => handleSelect('home')}
              tabIndex={menuOpen ? 0 : -1}
              aria-label="IEEE Computer Society — Al-Balqa Applied University Home"
            >
              <IeeeCsLogo />
            </button>

            <button
              ref={closeButtonRef}
              type="button"
              className="nav-drawer-close"
              onClick={handleCloseDrawer}
              tabIndex={menuOpen ? 0 : -1}
              aria-label="Close menu"
            >
              <X size={20} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>

          <nav className="nav-drawer-nav" aria-label="Navigation menu">
            <ul className="nav-drawer-list">
              <li>
                <button
                  type="button"
                  className={`nav-drawer-item ${normalizedSection === 'home' ? 'is-active' : ''}`}
                  onClick={() => handleSelect('home')}
                  tabIndex={menuOpen ? 0 : -1}
                >
                  Home
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className={`nav-drawer-group-btn ${isAboutGroupActive ? 'has-active-child' : ''}`}
                  aria-expanded={aboutGroupOpen}
                  aria-controls="nav-drawer-about-group"
                  onClick={() => setAboutGroupOpen((prev) => !prev)}
                  tabIndex={menuOpen ? 0 : -1}
                >
                  <span>About us</span>
                  <ChevronDown
                    size={15}
                    strokeWidth={2}
                    className={`nav-drawer-chevron ${aboutGroupOpen ? 'is-rotated' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <div
                  id="nav-drawer-about-group"
                  className={`nav-drawer-collapse ${aboutGroupOpen ? 'is-expanded' : ''}`}
                >
                  <div className="nav-drawer-collapse-inner">
                    <ul className="nav-drawer-sub">
                      {ABOUT_GROUP_LINKS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              className={`nav-drawer-sublink ${normalizedSection === item.id ? 'is-active' : ''}`}
                              onClick={() => handleSelect(item.id)}
                              tabIndex={menuOpen && aboutGroupOpen ? 0 : -1}
                            >
                              <Icon size={16} strokeWidth={2} className="nav-drawer-subicon" aria-hidden="true" />
                              <span>{item.label}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </li>

              <li>
                <button
                  type="button"
                  className={`nav-drawer-group-btn ${isExploreGroupActive ? 'has-active-child' : ''}`}
                  aria-expanded={exploreGroupOpen}
                  aria-controls="nav-drawer-explore-group"
                  onClick={() => setExploreGroupOpen((prev) => !prev)}
                  tabIndex={menuOpen ? 0 : -1}
                >
                  <span>Explore</span>
                  <ChevronDown
                    size={15}
                    strokeWidth={2}
                    className={`nav-drawer-chevron ${exploreGroupOpen ? 'is-rotated' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <div
                  id="nav-drawer-explore-group"
                  className={`nav-drawer-collapse ${exploreGroupOpen ? 'is-expanded' : ''}`}
                >
                  <div className="nav-drawer-collapse-inner">
                    <ul className="nav-drawer-sub">
                      {EXPLORE_GROUP_LINKS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              className={`nav-drawer-sublink ${normalizedSection === item.id ? 'is-active' : ''}`}
                              onClick={() => handleSelect(item.id)}
                              tabIndex={menuOpen && exploreGroupOpen ? 0 : -1}
                            >
                              <Icon size={16} strokeWidth={2} className="nav-drawer-subicon" aria-hidden="true" />
                              <span>{item.label}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </li>
            </ul>
          </nav>

          <div className="nav-drawer-footer">
            <button
              type="button"
              className={`nav-drawer-primary-btn ${normalizedSection === 'join' ? 'is-active' : ''}`}
              onClick={() => handleSelect('join')}
              tabIndex={menuOpen ? 0 : -1}
            >
              Join Us
            </button>

            <button
              type="button"
              className={`nav-drawer-ghost-btn ${normalizedSection === 'contact' ? 'is-active' : ''}`}
              onClick={() => handleSelect('contact')}
              tabIndex={menuOpen ? 0 : -1}
            >
              <Mail size={15} strokeWidth={2} aria-hidden="true" />
              <span>Contact Us</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
