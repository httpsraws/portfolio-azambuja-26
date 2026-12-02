import React from 'react';

/** Animated acrylic interpretation of the FEAUSP Academy mark for its project cover. */
export const FEAUSPCover: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`feausp-cover ${className}`} aria-hidden="true">
    <img className="feausp-cover__mark" src="/covers/15_FEAUSP_Logo.svg" alt="" draggable={false} />
  </div>
);
