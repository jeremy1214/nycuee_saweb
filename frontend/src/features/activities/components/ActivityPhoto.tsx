import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "../../../shared/components/ui/Modal";
import { sitePath } from "../../../shared/sitePath";
import type { ActivityDetailImage } from "../activityTypes";
import "./activityPhoto.css";

export function ActivityPhoto({ photo, loading }: { photo: ActivityDetailImage; loading?: "lazy" }) {
  const [open, setOpen] = useState(false);
  const src = sitePath(photo.src);

  return (
    <>
      <button
        type="button"
        className="activity-photo-trigger"
        aria-label={photo.alt ? `放大照片：${photo.alt}` : "放大活動照片"}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          setOpen(true);
        }}
      >
        <img src={src} alt={photo.alt} loading={loading} style={{ objectFit: photo.fit ?? "cover", objectPosition: photo.objectPosition }} />
      </button>
      {createPortal(
        <Modal className="activity-photo-dialog" open={open} title="活動照片" onClose={() => setOpen(false)}>
          {open && <img src={src} alt={photo.alt} />}
        </Modal>,
        document.body,
      )}
    </>
  );
}
