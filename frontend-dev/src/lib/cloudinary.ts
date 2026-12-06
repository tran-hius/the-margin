/**
 * Responsive image helpers. Cloudinary delivery URLs get width-specific
 * transformations (f_auto, q_auto, w_N) for srcSet; other URLs pass through.
 */
const CLOUDINARY_UPLOAD = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;
const DEFAULT_WIDTHS = [480, 768, 1024, 1440, 1920];

export function isCloudinaryUrl(url: string | undefined | null): boolean {
  return Boolean(url && CLOUDINARY_UPLOAD.test(url));
}

/** Returns a Cloudinary URL resized to `width` (no-op for other hosts). */
export function cloudinaryUrl(url: string, width?: number): string {
  const match = CLOUDINARY_UPLOAD.exec(url);
  if (!match) return url;
  const [, prefix, rest] = match;
  const parts = ['f_auto', 'q_auto', 'c_limit'];
  if (width) parts.push(`w_${Math.round(width)}`);
  return `${prefix}${parts.join(',')}/${rest}`;
}

export interface ResponsiveSource {
  src: string;
  srcSet?: string;
  sizes?: string;
}

export function responsiveSource(
  url: string,
  sizes = '(min-width: 1024px) 720px, 100vw',
  widths: number[] = DEFAULT_WIDTHS,
): ResponsiveSource {
  if (!isCloudinaryUrl(url)) return { src: url };
  return {
    src: cloudinaryUrl(url, 1024),
    srcSet: widths.map((w) => `${cloudinaryUrl(url, w)} ${w}w`).join(', '),
    sizes,
  };
}
