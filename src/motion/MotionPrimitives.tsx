import {useEffect, useState, type CSSProperties} from 'react';
import {MOTION_DURATION, MOTION_STAGGER} from './tokens';

interface MaskedHeadlineProps {
  as?: 'h1' | 'h2' | 'h3';
  id?: string;
  text: string;
  className?: string;
  active: boolean;
  reducedMotion?: boolean;
  baseDelayMs?: number;
  staggerMs?: number;
}

/**
 * Editorial masked word-by-word reveal inspired by precision kinetic typography.
 * Keeps accessible heading semantics via `aria-label` and renders cleanly when
 * `prefers-reduced-motion` is enabled.
 */
export function MaskedHeadline({
  as = 'h1',
  id,
  text,
  className = '',
  active,
  reducedMotion = false,
  baseDelayMs = 40,
  staggerMs = MOTION_STAGGER.headlineWordMs,
}: MaskedHeadlineProps) {
  const Tag = as;

  if (reducedMotion) {
    return (
      <Tag id={id} className={className}>
        {text}
      </Tag>
    );
  }

  const words = text.split(' ');

  return (
    <Tag
      id={id}
      className={`${className} motion-masked-headline ${active ? 'is-revealed' : ''}`.trim()}
      aria-label={text}
    >
      {words.map((word, index) => (
        <span key={`${index}-${word}`} className="motion-word-clip" aria-hidden="true">
          <span
            className="motion-word-inner"
            style={
              {
                '--word-delay': `${baseDelayMs + index * staggerMs}ms`,
              } as CSSProperties
            }
          >
            {word}
            {index < words.length - 1 ? '\u00A0' : ''}
          </span>
        </span>
      ))}
    </Tag>
  );
}

interface CountUpMetricProps {
  value: number;
  active: boolean;
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Animates chapter statistics faithfully from 0 to their verified value on reveal.
 * When a metric is 0, preserves 0 accurately without inventing fake figures.
 */
export function CountUpMetric({
  value,
  active,
  reducedMotion = false,
  className = '',
}: CountUpMetricProps) {
  const [displayValue, setDisplayValue] = useState<number>(value === 0 ? 0 : 0);

  useEffect(() => {
    if (!active) {
      setDisplayValue(0);
      return;
    }

    if (reducedMotion || value <= 0) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const duration = MOTION_DURATION.counterMs;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(Math.round(value * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active, reducedMotion, value]);

  return <span className={className}>{displayValue}</span>;
}
