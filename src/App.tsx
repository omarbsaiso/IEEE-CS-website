import {useCallback, useEffect, useRef, useState} from 'react';
import {
  COMING_SOON_FRAMES,
  UPCOMING_EVENTS,
  getEventVisualStyle,
} from './data/events';
import {
  GalleryEngine,
  type EventSlot,
  type ScreenRect,
} from './three/galleryEngine';
import {NavBar, type NavSection, type PageRoute} from './components/NavBar';
import {EventsListPage} from './components/EventsListPage';
import {EventPage} from './components/EventPage';
import {AboutPage} from './components/AboutPage';
import {HomePage} from './components/HomePage';
import {TeamPage} from './components/TeamPage';
import {ProjectsPage} from './components/ProjectsPage';
import {ContactPage} from './components/ContactPage';
import {JoinPage} from './components/JoinPage';
import {
  ParticleDiveOverlay,
  type ParticleDiveHandle,
} from './components/ParticleDiveOverlay';
import type {EventRegistration} from './types/submissions';

const HASH_ROUTES: ReadonlyArray<PageRoute> = [
  'home',
  'about',
  'team',
  'events',
  'list',
  'projects',
  'contact',
  'join',
  'page',
];

function getInitialRouteFromHash(): PageRoute {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#/, '') as PageRoute;
  return HASH_ROUTES.includes(raw) ? raw : 'home';
}

function syncRouteHash(route: PageRoute, replace = false) {
  if (typeof window === 'undefined') return;
  const nextHash = `#${route}`;
  if (window.location.hash === nextHash) return;
  if (replace) {
    window.history.replaceState({route}, '', nextHash);
  } else {
    window.history.pushState({route}, '', nextHash);
  }
}

export default function App() {
  const isEmptyEvents = UPCOMING_EVENTS.length === 0;
  const activeEvents = isEmptyEvents ? COMING_SOON_FRAMES : UPCOMING_EVENTS;

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GalleryEngine | null>(null);
  const pageImageElRef = useRef<HTMLDivElement | null>(null);

  const revealTimerRef = useRef<number>(0);
  const flyerAnimRef = useRef<Animation | null>(null);
  const flyerElRef = useRef<HTMLDivElement | null>(null);
  const diveOverlayRef = useRef<ParticleDiveHandle>(null);
  const diveLockRef = useRef(false);

  const [introReady, setIntroReady] = useState(false);
  const [view, setView] = useState<PageRoute>(() => getInitialRouteFromHash());
  const viewRef = useRef<PageRoute>(view);
  viewRef.current = view;
  const [isDiveActive, setIsDiveActive] = useState(false);
  const [eventsGuiCycle, setEventsGuiCycle] = useState(0);
  const [activeEventIndex, setActiveEventIndex] = useState(0);
  const [lastEventIndex, setLastEventIndex] = useState(0);

  const [focusedSlot, setFocusedSlot] = useState<EventSlot | null>(null);
  const [hoveringFrame, setHoveringFrame] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pill, setPill] = useState({
    visible: false,
    x: 0,
    y: 0,
    clickable: false,
  });

  const [imageHidden, setImageHidden] = useState(false);
  const [detailsRevealed, setDetailsRevealed] = useState(true);
  const [registrations, setRegistrations] = useState<Record<string, EventRegistration>>({});

  useEffect(() => {
    syncRouteHash(viewRef.current, true);
  }, []);

  const reducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cleanupFlyer = useCallback(() => {
    if (flyerAnimRef.current) {
      flyerAnimRef.current.cancel();
      flyerAnimRef.current = null;
    }
    if (flyerElRef.current) {
      flyerElRef.current.remove();
      flyerElRef.current = null;
    }
  }, []);

  const openEventWithFlyer = useCallback(
    (eventIndex: number, fromRect: ScreenRect) => {
      if (diveLockRef.current) return;
      cleanupFlyer();
      window.clearTimeout(revealTimerRef.current);

      const safeIdx = Math.max(0, Math.min(eventIndex, activeEvents.length - 1));
      setActiveEventIndex(safeIdx);
      setLastEventIndex(safeIdx);
      setView('page');
      syncRouteHash('page');

      if (reducedMotion()) {
        setImageHidden(false);
        setDetailsRevealed(true);
        return;
      }

      setImageHidden(true);
      setDetailsRevealed(false);

      requestAnimationFrame(() => {
        const targetEl = pageImageElRef.current;
        if (!targetEl) {
          setImageHidden(false);
        } else {
          const toRect = targetEl.getBoundingClientRect();
          if (toRect.width <= 0 || toRect.height <= 0) {
            setImageHidden(false);
          } else {
            const eventItem = activeEvents[safeIdx];
            const visual = getEventVisualStyle(eventItem?.image ?? '');
            const flyer = document.createElement('div');
            flyer.style.position = 'fixed';
            flyer.style.left = `${toRect.left}px`;
            flyer.style.top = `${toRect.top}px`;
            flyer.style.width = `${toRect.width}px`;
            flyer.style.height = `${toRect.height}px`;
            flyer.style.zIndex = '28';
            flyer.style.pointerEvents = 'none';
            flyer.style.transformOrigin = 'top left';
            flyer.style.boxShadow =
              '0 0 0 10px #F2A828, 0 20px 44px rgba(0, 0, 0, 0.48)';
            flyer.style.backgroundColor = '#101D35';
            if (visual.backgroundImage) {
              flyer.style.backgroundImage = String(visual.backgroundImage);
              flyer.style.backgroundSize = 'cover';
              flyer.style.backgroundPosition = 'center';
              flyer.style.backgroundRepeat = 'no-repeat';
            } else {
              flyer.style.background = String(visual.background ?? '#101D35');
            }

            document.body.appendChild(flyer);
            flyerElRef.current = flyer;

            const dx = fromRect.left - toRect.left;
            const dy = fromRect.top - toRect.top;
            const sx = fromRect.width / toRect.width;
            const sy = fromRect.height / toRect.height;

            const anim = flyer.animate(
              [
                {
                  transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
                },
                {
                  transform: 'translate(0px, 0px) scale(1, 1)',
                },
              ],
              {
                duration: 300,
                easing: 'cubic-bezier(0.25, 0.75, 0.25, 1)',
                fill: 'forwards',
              },
            );
            flyerAnimRef.current = anim;
            anim.onfinish = () => {
              setImageHidden(false);
              if (flyerElRef.current === flyer) {
                flyer.remove();
                flyerElRef.current = null;
              }
              flyerAnimRef.current = null;
            };
          }
        }
      });

      revealTimerRef.current = window.setTimeout(() => {
        setDetailsRevealed(true);
      }, 650);
    },
    [activeEvents, cleanupFlyer],
  );

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: GalleryEngine;
    try {
      engine = new GalleryEngine(mount, UPCOMING_EVENTS, {
        onReady: () => setIntroReady(true),
        onFocusChange: (slot) => {
          setFocusedSlot(slot);
          if (slot) {
            setLastEventIndex(slot.eventIndex);
          }
        },
        onOpenEvent: (eventIndex, rect) => {
          openEventWithFlyer(eventIndex, rect);
        },
        onPillUpdate: (nextPill) => setPill(nextPill),
        onHoverFrameChange: (hovering) => setHoveringFrame(hovering),
        onDragChange: (isDrag) => setDragging(isDrag),
      });
    } catch {
      setIntroReady(true);
      return;
    }

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [openEventWithFlyer]);

  useEffect(() => {
    engineRef.current?.setPaused(view !== 'events');
  }, [view]);

  const resetRouteScroll = useCallback((target: PageRoute) => {
    const scrollableIds: PageRoute[] = [
      'home',
      'about',
      'team',
      'list',
      'page',
      'projects',
      'contact',
      'join',
    ];
    if (!scrollableIds.includes(target)) return;
    const targetEl = document.getElementById(target);
    if (targetEl) {
      targetEl.scrollTop = 0;
    }
  }, []);

  const triggerDiveNavigation = useCallback(
    (targetSection: PageRoute, pushHistory = true) => {
      if (diveLockRef.current) return;

      const currentView = viewRef.current;

      // Preserve instant local return when stepping back from event details/list to 3D gallery
      if (targetSection === 'events' && (currentView === 'page' || currentView === 'list')) {
        cleanupFlyer();
        window.clearTimeout(revealTimerRef.current);
        const wasPage = currentView === 'page';
        setView('events');
        setEventsGuiCycle((c) => c + 1);
        if (pushHistory) syncRouteHash('events');
        if (wasPage) {
          engineRef.current?.focusNearestEvent(lastEventIndex);
        }
        return;
      }

      if (currentView === targetSection) return;

      if (pushHistory) {
        syncRouteHash(targetSection);
      }

      const dive = diveOverlayRef.current;
      if (!dive) {
        cleanupFlyer();
        window.clearTimeout(revealTimerRef.current);
        setView(targetSection);
        if (targetSection === 'events') {
          setEventsGuiCycle((c) => c + 1);
        }
        resetRouteScroll(targetSection);
        return;
      }

      diveLockRef.current = true;
      setIsDiveActive(true);

      dive.startDive(
        () => {
          cleanupFlyer();
          window.clearTimeout(revealTimerRef.current);
          setView(targetSection);
          if (targetSection === 'events') {
            setEventsGuiCycle((c) => c + 1);
          }
          resetRouteScroll(targetSection);
        },
        () => {
          diveLockRef.current = false;
          setIsDiveActive(false);
        },
      );
    },
    [cleanupFlyer, lastEventIndex, resetRouteScroll],
  );

  const goEvents = useCallback(() => {
    triggerDiveNavigation('events');
  }, [triggerDiveNavigation]);

  const goList = useCallback(() => {
    if (diveLockRef.current) return;
    cleanupFlyer();
    window.clearTimeout(revealTimerRef.current);
    setView('list');
    syncRouteHash('list');
    resetRouteScroll('list');
  }, [cleanupFlyer, resetRouteScroll]);

  const handleNavigate = useCallback(
    (section: NavSection) => {
      triggerDiveNavigation(section);
    },
    [triggerDiveNavigation],
  );

  const handleViewInGallery = useCallback(
    (eventIndex: number) => {
      if (diveLockRef.current) return;
      cleanupFlyer();
      window.clearTimeout(revealTimerRef.current);
      setLastEventIndex(eventIndex);
      setView('events');
      setEventsGuiCycle((c) => c + 1);
      syncRouteHash('events');
      engineRef.current?.focusNearestEvent(eventIndex);
    },
    [cleanupFlyer],
  );

  const openEventFromHome = useCallback(
    (eventIndex: number) => {
      if (diveLockRef.current) return;
      const safeIdx = Math.max(0, Math.min(eventIndex, activeEvents.length - 1));
      const commit = () => {
        cleanupFlyer();
        window.clearTimeout(revealTimerRef.current);
        setActiveEventIndex(safeIdx);
        setLastEventIndex(safeIdx);
        setImageHidden(false);
        setDetailsRevealed(true);
        setView('page');
        syncRouteHash('page');
        resetRouteScroll('page');
      };

      const dive = diveOverlayRef.current;
      if (!dive) {
        commit();
        return;
      }

      diveLockRef.current = true;
      setIsDiveActive(true);
      dive.startDive(commit, () => {
        diveLockRef.current = false;
        setIsDiveActive(false);
      });
    },
    [activeEvents.length, cleanupFlyer, resetRouteScroll],
  );

  useEffect(() => {
    const onPopState = () => {
      const nextRoute = getInitialRouteFromHash();
      const currentView = viewRef.current;
      if (nextRoute === currentView) return;

      if (nextRoute === 'list') {
        if (diveLockRef.current) return;
        cleanupFlyer();
        window.clearTimeout(revealTimerRef.current);
        setView('list');
        resetRouteScroll('list');
        return;
      }

      triggerDiveNavigation(nextRoute as NavSection, false);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [cleanupFlyer, resetRouteScroll, triggerDiveNavigation]);

  const handleSubmitRegistration = useCallback((registration: EventRegistration) => {
    setRegistrations((prev) => ({
      ...prev,
      [registration.eventId]: registration,
    }));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (diveLockRef.current) return;

      if (e.key === 'Escape') {
        if (view === 'events' && focusedSlot) {
          engineRef.current?.stepBack();
        } else if (view === 'list' || view === 'page') {
          goEvents();
        }
        return;
      }

      if (view !== 'events') return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        engineRef.current?.stepArrow(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        engineRef.current?.stepArrow(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusedSlot, goEvents, view]);

  return (
    <div className={(introReady && !isDiveActive) || view !== 'events' ? 'intro-ready' : ''}>
      <NavBar
        isSolid={view !== 'events'}
        activeView={view}
        isTransitioning={isDiveActive}
        onNavigate={handleNavigate}
      />

      <main
        id="gallery"
        className={`${dragging ? 'is-dragging' : ''} ${
          hoveringFrame && !dragging ? 'is-hovering-frame' : ''
        }`}
      >
        <div ref={canvasMountRef} style={{width: '100%', height: '100%'}} />
        <div id="veil" className={introReady ? 'is-cleared' : ''} />
      </main>

      <div className={`gui ${view !== 'events' ? 'is-hidden' : ''}`}>
        <div className="gui-scrim" aria-hidden="true" />

        <div key={eventsGuiCycle} className="gui-bottom">
          <div className="gui-caption">
            <div className="gui-kicker">
              <span className="mask">
                <span className="rise" style={{'--i': 2} as React.CSSProperties}>
                  IEEE Computer Society · Al-Balqa Applied University
                </span>
              </span>
            </div>

            <h1 className="gui-headline">
              <span className="mask-inline">
                <span className="rise" style={{'--i': 3} as React.CSSProperties}>
                  Upcoming Events
                </span>
              </span>
            </h1>
          </div>

          <div className="gui-right-controls">
            <div className="gui-hint">
              <span className="mask">
                <span className="rise" style={{'--i': 0} as React.CSSProperties}>
                  {focusedSlot
                    ? 'Click the frame to open registration'
                    : 'Scroll or drag to walk the hall'}
                </span>
              </span>
              <span className="mask">
                <span className="rise" style={{'--i': 1} as React.CSSProperties}>
                  {focusedSlot
                    ? 'Esc or click away to step back'
                    : 'Click any frame to look closer'}
                </span>
              </span>
            </div>

            <div className="gui-toggle" role="tablist" aria-label="Events view mode">
              <button
                type="button"
                role="tab"
                aria-selected={view === 'events'}
                className={`gui-toggle-btn ${view !== 'list' ? 'is-active' : ''}`}
                onClick={goEvents}
              >
                Gallery
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'list'}
                className={`gui-toggle-btn ${view === 'list' ? 'is-active' : ''}`}
                onClick={goList}
              >
                List
              </button>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        className={`pill ${pill.visible && view === 'events' ? 'is-visible' : ''} ${
          pill.clickable ? 'is-clickable' : ''
        }`}
        style={{
          left: `${pill.x}px`,
          top: `${pill.y}px`,
        }}
        onClick={() => engineRef.current?.openFocusedEvent()}
      >
        {isEmptyEvents ? 'Join updates' : 'Register & join'}
      </button>

      <HomePage
        isOpen={view === 'home'}
        isTransitioning={isDiveActive}
        onNavigate={handleNavigate}
        onOpenEvent={openEventFromHome}
      />

      <AboutPage
        isOpen={view === 'about'}
        isTransitioning={isDiveActive}
        onGoEvents={goEvents}
      />

      <TeamPage
        isOpen={view === 'team'}
        isTransitioning={isDiveActive}
        onNavigate={handleNavigate}
      />

      <EventPage
        isOpen={view === 'page'}
        events={activeEvents}
        eventIndex={activeEventIndex}
        isComingSoon={isEmptyEvents}
        imageHidden={imageHidden}
        detailsRevealed={detailsRevealed}
        registrations={registrations}
        onRegisterImageEl={(el) => {
          pageImageElRef.current = el;
        }}
        onViewInGallery={handleViewInGallery}
        onSubmitRegistration={handleSubmitRegistration}
        onSelectRelatedEvent={openEventWithFlyer}
      />

      <EventsListPage
        isOpen={view === 'list'}
        isTransitioning={isDiveActive}
        isEmptyEvents={isEmptyEvents}
        events={activeEvents}
        onSelectEvent={openEventWithFlyer}
      />

      <ProjectsPage
        isOpen={view === 'projects'}
        isTransitioning={isDiveActive}
        onNavigate={handleNavigate}
      />

      <ContactPage isOpen={view === 'contact'} isTransitioning={isDiveActive} />

      <JoinPage isOpen={view === 'join'} isTransitioning={isDiveActive} />

      <ParticleDiveOverlay ref={diveOverlayRef} isActive={isDiveActive} />
    </div>
  );
}
