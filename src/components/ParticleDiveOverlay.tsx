import {forwardRef, useEffect, useImperativeHandle, useRef} from 'react';
import {ParticleDiveEngine} from '../three/particleDiveEngine';

export interface ParticleDiveHandle {
  startDive: (onMidpointSwap: () => void, onComplete: () => void) => void;
}

interface ParticleDiveOverlayProps {
  isActive: boolean;
}

export const ParticleDiveOverlay = forwardRef<ParticleDiveHandle, ParticleDiveOverlayProps>(
  function ParticleDiveOverlay({isActive}, ref) {
    const overlayRef = useRef<HTMLDivElement>(null);
    const canvasHostRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<ParticleDiveEngine | null>(null);
    const fallbackTimersRef = useRef<number[]>([]);

    useEffect(() => {
      const host = canvasHostRef.current;
      const overlay = overlayRef.current;
      if (!host || !overlay) return;

      const engine = new ParticleDiveEngine(host, {
        onOpacityChange: (opacity) => {
          if (overlayRef.current) {
            overlayRef.current.style.opacity = opacity.toFixed(4);
          }
        },
        onMidpointSwap: () => {},
        onComplete: () => {},
      });

      engineRef.current = engine;

      return () => {
        fallbackTimersRef.current.forEach((id) => window.clearTimeout(id));
        fallbackTimersRef.current = [];
        engine.dispose();
        engineRef.current = null;
      };
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        startDive: (onMidpointSwap, onComplete) => {
          fallbackTimersRef.current.forEach((id) => window.clearTimeout(id));
          fallbackTimersRef.current = [];

          const overlay = overlayRef.current;
          const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          const engine = engineRef.current;

          if (prefersReduced || !engine || !engine.isReady()) {
            if (overlay) {
              overlay.style.opacity = '1';
            }
            const t1 = window.setTimeout(() => {
              onMidpointSwap();
            }, prefersReduced ? 40 : 90);
            const t2 = window.setTimeout(() => {
              if (overlayRef.current) {
                overlayRef.current.style.opacity = '0';
              }
              onComplete();
            }, prefersReduced ? 90 : 210);
            fallbackTimersRef.current.push(t1, t2);
            return;
          }

          if (overlay) {
            overlay.style.opacity = '0';
          }

          engine.start(
            () => {
              onMidpointSwap();
            },
            () => {
              if (overlayRef.current) {
                overlayRef.current.style.opacity = '0';
              }
              onComplete();
            },
          );
        },
      }),
      [],
    );

    return (
      <div
        ref={overlayRef}
        className={`particle-dive-overlay ${isActive ? 'is-active' : ''}`}
        aria-hidden="true"
      >
        <div ref={canvasHostRef} className="particle-dive-canvas-host" />
      </div>
    );
  },
);
