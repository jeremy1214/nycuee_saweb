import { sitePath } from "../../../shared/sitePath";
import { ZoomableImage } from "../../../shared/components/ui/ZoomableImage";
import { useState, type ImgHTMLAttributes } from 'react';
import { imageSrc, imageAlt, type ImageValue } from '../../../../../shared/organization-content';
import styles from './Grid.module.css';
export default function EesaImage({ src: value, alt: fallback, zoom = true, triggerClassName, ...props }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src?: ImageValue | null; zoom?: boolean; triggerClassName?: string }) {
  const src = imageSrc(value); const alt = imageAlt(value, fallback);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  if (!src || src === failedSource || src.includes('placeholder')) return <div className={styles.missingImage} role="img" aria-label={`${alt ?? '圖片'}預留區`}>{alt ?? '圖片'}（原專案尚未提供圖片）</div>;
  const imageProps: ImgHTMLAttributes<HTMLImageElement> = {
    ...props,
    alt,
    onError: event => { setFailedSource(src); props.onError?.(event); },
  };
  return zoom
    ? <ZoomableImage {...imageProps} src={sitePath(src)} triggerClassName={triggerClassName} />
    : <img {...imageProps} src={sitePath(src)} />;
}
