import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

type CursorMode = 'default' | 'button' | 'text' | 'node';

/**
 * Editorial precision crosshair cursor for desktop fine-pointer devices.
 * Automatically disabled on touch / coarse-pointer screens.
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<CursorMode>('default');
  const [pressed, setPressed] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const trailX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.55 });
  const trailY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.55 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const coarse = window.matchMedia('(pointer: coarse)');
    const updatePointerSupport = () => {
      const isTouch = coarse.matches || (navigator.maxTouchPoints > 0 && window.innerWidth < 1024);
      setEnabled(!isTouch);
      if (!isTouch) {
        document.body.classList.add('has-custom-cursor');
      } else {
        document.body.classList.remove('has-custom-cursor');
      }
    };

    updatePointerSupport();
    coarse.addEventListener('change', updatePointerSupport);

    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      if (!target) {
        setMode('default');
        return;
      }

      const cursorZone = target.closest('[data-cursor]')?.getAttribute('data-cursor');
      if (cursorZone === 'node') {
        setMode('node');
        return;
      }
      if (cursorZone === 'button' || target.closest('button, a, [role="button"], select')) {
        setMode('button');
        return;
      }
      if (
        cursorZone === 'text' ||
        target.closest('input, textarea, h1, h2, p, [data-cursor="text"]')
      ) {
        setMode('text');
        return;
      }
      setMode('default');
    };

    const handleLeave = () => setVisible(false);
    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('mouseup', handleUp);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      coarse.removeEventListener('change', updatePointerSupport);
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [mouseX, mouseY]);

  if (!enabled || !visible) return null;

  const reticleSize = mode === 'button' ? 38 : mode === 'node' ? 42 : mode === 'text' ? 22 : 28;
  const reticleColor =
    mode === 'button'
      ? '#FF5C7A'
      : mode === 'node'
        ? '#B9A7FF'
        : mode === 'text'
          ? '#FFBE55'
          : 'rgba(244, 240, 246, 0.72)';

  return (
    <div
      style={{
        pointerEvents: 'none',
        position: 'fixed',
        inset: 0,
        zIndex: 120,
      }}
      aria-hidden="true"
    >
      <motion.div
        style={{
          x: trailX,
          y: trailY,
          translateX: '-50%',
          translateY: '-50%',
          position: 'fixed',
          top: 0,
          left: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        animate={{
          width: reticleSize,
          height: mode === 'text' ? 26 : reticleSize,
          rotate: mode === 'node' ? 45 : pressed ? 12 : 0,
          scale: pressed ? 0.86 : 1,
        }}
        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 32 32"
          fill="none"
          style={{ overflow: 'visible' }}
        >
          <path d="M2 8V2H8" stroke={reticleColor} strokeWidth="1.4" />
          <path d="M24 2H30V8" stroke={reticleColor} strokeWidth="1.4" />
          <path d="M30 24V30H24" stroke={reticleColor} strokeWidth="1.4" />
          <path d="M8 30H2V24" stroke={reticleColor} strokeWidth="1.4" />
        </svg>
      </motion.div>

      <motion.div
        style={{
          x: mouseX,
          y: mouseY,
          translateX: '-50%',
          translateY: '-50%',
          position: 'fixed',
          top: 0,
          left: 0,
        }}
        animate={{
          scale: pressed ? 0.75 : mode === 'button' ? 1.15 : 1,
        }}
      >
        {mode === 'text' ? (
          <div
            style={{
              width: 2,
              height: 18,
              backgroundColor: '#FFBE55',
            }}
          />
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <line
              x1="7"
              y1="1"
              x2="7"
              y2="13"
              stroke={mode === 'button' ? '#FF5C7A' : mode === 'node' ? '#B9A7FF' : '#F4F0F6'}
              strokeWidth="1.25"
            />
            <line
              x1="1"
              y1="7"
              x2="13"
              y2="7"
              stroke={mode === 'button' ? '#FF5C7A' : mode === 'node' ? '#B9A7FF' : '#F4F0F6'}
              strokeWidth="1.25"
            />
          </svg>
        )}
      </motion.div>
    </div>
  );
}
