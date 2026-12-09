import React, { useState } from 'react';
import { MaterialIcon } from './MaterialIcon';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackIcon?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  fallbackIcon = 'eco',
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`bg-gradient-to-br from-light-secondary-container via-light-surface-container-low to-light-surface-variant flex flex-col items-center justify-center gap-1.5 text-light-primary select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <MaterialIcon name={fallbackIcon} className="text-[28px] opacity-80" />
        {fallbackLabel && (
          <span className="text-label-sm text-light-on-secondary-container px-2 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
