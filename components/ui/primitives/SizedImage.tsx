import { getImageProps } from 'next/image';
import type { ComponentPropsWithoutRef } from 'react';

type SizedImageProps = ComponentPropsWithoutRef<'img'> & {
  src: string;
  alt: string;
  /** How wide it's shown on phones and tablets, as an `<img sizes>` value. */
  sizes: string;
};

/**
 * A plain `<img>` whose phones and tablets get a copy cut to the size it's shown
 * at, instead of the full desktop file. From 1280px up it is the original file,
 * so nothing changes there. Below the fold only: it always loads lazily.
 */
export function SizedImage({ src, alt, sizes, ...rest }: SizedImageProps) {
  const { props } = getImageProps({ src, alt, sizes, fill: true });

  return (
    <picture className="contents">
      <source media="(max-width: 1279.98px)" srcSet={props.srcSet} sizes={props.sizes} />
      <img {...rest} src={src} alt={alt} loading="lazy" decoding="async" />
    </picture>
  );
}
