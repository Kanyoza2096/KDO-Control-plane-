import type { ReactNode } from 'react';

export function ReducedMotionBoundary({ children }: { children: ReactNode }) {
  return <div className="motion-reduce:transition-none">{children}</div>;
}
