import Image from 'next/image';
import type { ComponentProps } from 'react';
import { withBasePath } from '@/utils/getBasePath';

export type DocsImageProps = Omit<ComponentProps<typeof Image>, 'src'> & {
  /** A file of `public/`, from the root: `/assets/pds-architecture.png`. Or an external image: `https://…`. */
  src: `/${string}` | `https://${string}`;
};

/**
 * The Storefront's only image: `next/image` with the base path the Storefront is deployed under, which `next/image`
 * doesn't add to a `src` that is a string. Biome forbids importing `next/image` anywhere else.
 */
export const DocsImage = ({ src, alt, ...props }: DocsImageProps) => (
  <Image src={src.startsWith('/') ? withBasePath(src as `/${string}`) : src} alt={alt} {...props} />
);
