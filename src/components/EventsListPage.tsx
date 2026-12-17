import {useRef, type CSSProperties} from 'react';
import type {UpcomingEvent} from '../data/events';
import type {ScreenRect} from '../three/galleryEngine';
import {MaskedHeadline} from '../motion/MotionPrimitives';
import {MOTION_STAGGER} from '../motion/tokens';
import {usePageLifecycle, useScrollReveal} from '../motion/usePageMotion';
import {EventCard} from './EventCard';
import {SiteFooter} from './SiteFooter';

interface EventsListPageProps {
  isOpen: boolean;
  isTransitioning?: boolean;
  isEmptyEvents: boolean;
  events: UpcomingEvent[];
  onSelectEvent: (index: number, fromRect: ScreenRect) => void;
}

export function EventsListPage({
  isOpen,
  isTransitioning = false,
  isEmptyEvents,
  events,
  onSelectEvent,
}: EventsListPageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const {stageReady, cycleKey, reducedMotion} = usePageLifecycle(isOpen, isTransitioning);

  useScrollReveal(sectionRef, isOpen, stageReady, reducedMotion, cycleKey);

  return (
    <section
      id="list"
      ref={sectionRef}
      className={isOpen ? 'is-open' : ''}
      aria-hidden={!isOpen}
    >
      <div className="list-inner">
        <p
          className="list-kicker"
          data-reveal="rise"
          style={{'--reveal-delay': '0ms'} as CSSProperties}
        >
          IEEE Computer Society · Al-Balqa Applied University
        </p>

        <MaskedHeadline
          as="h2"
          text="Upcoming Events"
          className="list-heading"
          active={stageReady}
          reducedMotion={reducedMotion}
          baseDelayMs={45}
          staggerMs={46}
        />

        <p
          className="list-subcopy"
          data-reveal="rise"
          style={{'--reveal-delay': '150ms'} as CSSProperties}
        >
          {isEmptyEvents
            ? 'No upcoming events are announced yet. Select either Coming Soon frame below to join our notification list for upcoming workshops, hackathons, and technical sessions at Al-Balqa Applied University.'
            : 'Select any event below to view full session details and complete your registration.'}
        </p>

        <div className="list-grid">
          {events.map((item, index) => (
            <EventCard
              key={item.id}
              event={item}
              index={index}
              isComingSoon={isEmptyEvents}
              enableReveal={true}
              revealDelayMs={160 + index * MOTION_STAGGER.cardMs}
              onSelect={onSelectEvent}
            />
          ))}
        </div>

        <SiteFooter />
      </div>
    </section>
  );
}
