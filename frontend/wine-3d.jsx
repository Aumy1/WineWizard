import React, { useEffect, useRef, useState } from 'react';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Decorative, interactive 3D model. three.js loads only when the stage first
// scrolls into view, rendering pauses off-screen, and WebGL failures fall back
// to the plain stage background.
export function WineModel({ objects = ['bottle'], liquid, glass = '#1d3a24', accent = '#8e2443', sparkling = false, name = '', grape = '', vintage = '', caption, className = '' }) {
  const canvas = useRef(null);
  const scene = useRef(null);
  const props = useRef(null);
  const [failed, setFailed] = useState(false);
  props.current = { objects, liquid, glass, accent, sparkling, name, grape, vintage, reducedMotion: reduced() };

  useEffect(() => {
    const element = canvas.current;
    if (!element || typeof IntersectionObserver !== 'function') return undefined;
    let cancelled = false, visible = false;
    const sync = () => scene.current?.setRunning(visible && document.visibilityState === 'visible');
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.boundingClientRect.width > 0;
      if (visible && !scene.current && !cancelled) {
        import('./src/wine-scene.js').then(({ createWineScene }) => {
          if (cancelled || scene.current) return;
          try { scene.current = createWineScene(element, props.current); sync(); }
          catch { setFailed(true); }
        }).catch(() => setFailed(true));
      }
      sync();
    }, { rootMargin: '120px' });
    observer.observe(element);
    document.addEventListener('visibilitychange', sync);
    return () => { cancelled = true; observer.disconnect(); document.removeEventListener('visibilitychange', sync); scene.current?.dispose(); scene.current = null; };
  }, [objects.join()]);

  useEffect(() => { scene.current?.update(props.current); }, [liquid, glass, accent, sparkling, name, grape, vintage]);

  return <figure className={`model-stage ${className}`}>
    {!failed && <canvas ref={canvas} aria-hidden="true"/>}
    {caption && <figcaption>{caption}</figcaption>}
  </figure>;
}
