import React, { useEffect, useRef } from 'react';
import { asset } from '../asset';

const LAST_FRAME = 96;
const frameUrl = (frame: number) => asset(`/frames/f_${String(frame).padStart(3, '0')}.webp`);

export const BackgroundVideo: React.FC<{ hidden?: boolean }> = ({ hidden = false }) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const target = useRef(0);
  const displayed = useRef(0);

  useEffect(() => {
    const image = imageRef.current;
    if (hidden || !image) return;

    let previousX: number | null = null;
    let current = displayed.current;
    let lastTime = 0;
    let animation = 0;
    let decoding = false;
    let disposed = false;

    const schedule = () => {
      if (!animation && !decoding && !disposed) animation = requestAnimationFrame(render);
    };

    function render(time: number) {
      animation = 0;
      const elapsed = lastTime ? Math.min(time - lastTime, 64) : 16;
      lastTime = time;
      current += (target.current - current) * (1 - Math.exp(-elapsed / 80));
      const settled = Math.abs(target.current - current) < 0.05;
      if (settled) current = target.current;
      const frame = Math.round(current);

      if (frame !== displayed.current) {
        const next = new Image();
        next.src = frameUrl(frame);
        decoding = true;
        next.decode().then(() => {
          if (disposed) return;
          image!.src = next.src;
          displayed.current = frame;
        }).catch(() => {}).finally(() => {
          decoding = false;
          if (!disposed && current !== target.current) schedule();
        });
      } else if (!settled) {
        schedule();
      }
    }

    const move = (event: PointerEvent) => {
      if (!event.isPrimary) return;
      if (previousX !== null) {
        const delta = (event.clientX - previousX) / window.innerWidth;
        target.current = Math.max(0, Math.min(LAST_FRAME, target.current + delta * 0.8 * LAST_FRAME));
        schedule();
      }
      previousX = event.clientX;
    };
    const reset = () => { previousX = null; };
    schedule();
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', reset);
    window.addEventListener('pointercancel', reset);
    window.addEventListener('pointerup', reset);
    return () => {
      disposed = true;
      cancelAnimationFrame(animation);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', reset);
      window.removeEventListener('pointercancel', reset);
      window.removeEventListener('pointerup', reset);
    };
  }, [hidden]);

  return (
    <div className={`fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#a6a3a4] transition-opacity duration-500 ${hidden ? 'opacity-0' : 'opacity-100'}`}>
      <img ref={imageRef} src={frameUrl(0)} alt="" fetchPriority="high" className="w-full h-full object-cover object-[70%_center]" />
    </div>
  );
};
