'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

const FALLBACK_IMAGE = '/assets/recipe/curry-hero.png';

export default function RecipeImage({
  src,
  alt,
  className,
  fill = false,
  width,
  height,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  const imageSrc = failed || !src ? FALLBACK_IMAGE : src;
  const remote = /^https?:\/\//i.test(imageSrc);

  if (remote) {
    return (
      <img
        src={imageSrc}
        alt={alt}
        className={className}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <Image
      src={imageSrc}
      alt={alt}
      className={className}
      fill={fill}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      priority={priority}
      onError={() => setFailed(true)}
    />
  );
}
