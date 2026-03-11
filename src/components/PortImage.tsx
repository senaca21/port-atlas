'use client';

import { useState } from 'react';
import Image from 'next/image';

type PortImageProps = {
  src: string;
  alt: string;
  fill?: boolean;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** 容器类名（含尺寸），fill 时必填 */
  containerClassName?: string;
};

/** 港口图片：加载失败时显示占位，避免裂图 */
export default function PortImage({
  src,
  alt,
  fill = true,
  className = 'object-cover',
  sizes,
  priority = false,
  containerClassName = 'relative w-full h-40 overflow-hidden bg-zinc-200 dark:bg-zinc-800',
}: PortImageProps) {
  const [error, setError] = useState(false);

  if (error) {
    return (
      <div
        className={containerClassName}
        aria-hidden
      >
        <div className="absolute inset-0 flex items-center justify-center text-zinc-400 dark:text-zinc-500 text-xs">
          图片加载失败
        </div>
      </div>
    );
  }

  return (
    <div className={containerClassName}>
      <Image
        src={src}
        alt={alt}
        fill={fill}
        className={className}
        sizes={sizes}
        priority={priority}
        onError={() => setError(true)}
      />
    </div>
  );
}
