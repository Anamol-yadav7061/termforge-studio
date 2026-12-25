import React from 'react';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Static layout container — intentionally avoids vertical transform/opacity jitter
 * so the page stays rock-steady when reading or interacting with controls.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({ children, className = '' }) => {
  return <div className={className}>{children}</div>;
};
