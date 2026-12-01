import { useState, type ImgHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { Modal } from "./Modal";
import "./zoomableImage.css";

type ZoomableImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
  triggerClassName?: string;
  dialogTitle?: string;
  iconOnly?: boolean;
  tabIndex?: number;
  onOpenChange?: (open: boolean) => void;
};

export function ZoomableImage({
  src, alt = "", triggerClassName, dialogTitle = "圖片預覽", iconOnly = false,
  tabIndex, onOpenChange, ...imageProps
}: ZoomableImageProps) {
  const [preview, setPreview] = useState<{ src: string; alt: string } | null>(null);
  const [actualSize, setActualSize] = useState(false);
  const image = <img key={src} {...imageProps} src={src} alt={alt} />;

  const trigger = (
    <button
      type="button"
      className={`${iconOnly ? "image-zoom-overlay" : "image-zoom-trigger"}${!iconOnly && triggerClassName ? ` ${triggerClassName}` : ""}`}
      aria-label={alt ? `放大照片：${alt}` : "放大照片"}
      aria-haspopup="dialog"
      tabIndex={tabIndex}
      onClick={(event) => {
        event.stopPropagation();
        event.currentTarget.focus({ preventScroll: true });
        setActualSize(false);
        setPreview({ src, alt });
        onOpenChange?.(true);
      }}
    >
      {!iconOnly && image}
      <span className="image-zoom-symbol" aria-hidden="true">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" focusable="false">
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="m15 15 4.5 4.5M8 10.5h5m-2.5-2.5v5" />
        </svg>
      </span>
    </button>
  );

  return (
    <>
      {iconOnly ? <span className={`image-zoom-frame${triggerClassName ? ` ${triggerClassName}` : ""}`}>{image}{trigger}</span> : trigger}
      {createPortal(
        <div
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
          onTouchStart={(event) => event.stopPropagation()}
          onTouchEnd={(event) => event.stopPropagation()}
        >
          <Modal className="image-zoom-dialog" open={preview !== null} title={dialogTitle} onClose={() => {
            setPreview(null);
            onOpenChange?.(false);
          }}>
            {preview && (
              <>
                <div className={`image-zoom-view${actualSize ? " is-actual-size" : ""}`} tabIndex={0} role="region" aria-label="圖片檢視區">
                  <img src={preview.src} alt={preview.alt} />
                </div>
                <button type="button" className="image-zoom-size" onClick={() => setActualSize(!actualSize)}>
                  {actualSize ? "符合視窗" : "檢視原始尺寸"}
                </button>
              </>
            )}
          </Modal>
        </div>,
        document.body,
      )}
    </>
  );
}
