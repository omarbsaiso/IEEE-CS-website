import type {CSSProperties} from 'react';
import {getEventVisualStyle, type UpcomingEvent} from '../data/events';
import type {ScreenRect} from '../three/galleryEngine';

interface EventCardProps {
  event: UpcomingEvent;
  index: number;
  isComingSoon: boolean;
  revealDelayMs?: number;
  enableReveal?: boolean;
  onSelect: (index: number, fromRect: ScreenRect) => void;
}

export function EventCard({
  event,
  index,
  isComingSoon,
  revealDelayMs,
  enableReveal = false,
  onSelect,
}: EventCardProps) {
  const visualStyle = getEventVisualStyle(event.image);

  return (
    <button
      type="button"
      className="event-card motion-event-card"
      data-reveal={enableReveal ? 'clip-up' : undefined}
      style={
        enableReveal && revealDelayMs !== undefined
          ? ({'--reveal-delay': `${revealDelayMs}ms`} as CSSProperties)
          : undefined
      }
      onClick={(e) => {
        const imgEl = e.currentTarget.querySelector('.event-card-img');
        const rect = (imgEl ?? e.currentTarget).getBoundingClientRect();
        onSelect(index, {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        });
      }}
    >
      <div className="event-card-img">
        <div className="event-card-visual-layer" style={visualStyle}>
          {(!event.image || isComingSoon) && (
            <div className="coming-soon-poster">
              <img
                src="/assets/aistudio/CS_logo_e79e885a.png"
                alt=""
                aria-hidden="true"
                width={175}
                height={160}
                className="coming-soon-logo is-compact"
              />
              <span className="coming-soon-badge">IEEE Computer Society</span>
              <span className="coming-soon-univ">Al-Balqa Applied University</span>
              <span
                className="coming-soon-title"
                style={{fontSize: isComingSoon ? '24px' : '18px'}}
              >
                {isComingSoon ? 'Coming Soon' : event.title}
              </span>
              <span className="coming-soon-sub">
                {isComingSoon ? 'Stay Tuned' : event.date}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="event-card-title">{event.title}</div>
      <div className="event-card-speaker">{event.speaker}</div>
      <div className="event-card-meta">
        {isComingSoon ? 'Coming Soon · Join Updates' : `${event.date} · ${event.time}`}
      </div>
    </button>
  );
}
