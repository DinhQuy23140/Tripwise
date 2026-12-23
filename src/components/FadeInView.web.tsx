import { useReducedMotion } from '@/hooks/use-reduced-motion';

const KEYFRAMES = '@keyframes tripwise-fade-in{from{opacity:0;transform:translateY(12px)}}';

/** Short entrance for cards and warnings that appear while the user is looking at the screen. */
export function FadeInView({ children }: { children: React.ReactNode }) {
  const still = useReducedMotion();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', animation: still ? undefined : 'tripwise-fade-in 200ms ease-out' }}>
      <style href="tripwise-fade-in" precedence="default">
        {KEYFRAMES}
      </style>
      {children}
    </div>
  );
}
