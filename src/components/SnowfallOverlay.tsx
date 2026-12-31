import { useMemo } from 'react';

interface SnowfallOverlayProps {
  enabled: boolean;
}

export function SnowfallOverlay({ enabled }: SnowfallOverlayProps) {
  const flakes = useMemo(
    () =>
      Array.from({ length: 14 }, (_, idx) => {
        const left = ((idx * 41) % 92) + 4;
        const size = 6 + (idx % 3) * 2;
        const duration = 15 + (idx % 5) * 3;
        const delay = -((idx * 2.1) % 16);
        const drift = (idx % 2 === 0 ? 1 : -1) * (10 + (idx % 4) * 5);
        return { id: idx, left, size, duration, delay, drift };
      }),
    []
  );

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none overflow-hidden z-40"
    >
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={
            {
              left: `${f.left}%`,
              width: `${f.size}px`,
              height: `${f.size}px`,
              '--snow-duration': `${f.duration}s`,
              '--snow-delay': `${f.delay}s`,
              '--snow-drift': `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
