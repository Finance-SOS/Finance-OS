import type { HTMLAttributes } from 'react';

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'surface' | 'glass';
}

export function Skeleton({
  variant = 'surface',
  className = '',
  ...rest
}: SkeletonProps) {
  const shimmerClass =
    variant === 'glass' ? 'skeleton-shimmer-glass' : 'skeleton-shimmer';

  return (
    <div
      aria-hidden="true"
      className={`rounded-xl ${shimmerClass} ${className}`}
      {...rest}
    />
  );
}
