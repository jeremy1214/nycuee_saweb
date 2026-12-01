import { ZoomableImage } from "../../../shared/components/ui/ZoomableImage";
import { sitePath } from "../../../shared/sitePath";
import type { ActivityDetailImage } from "../activityTypes";

export function ActivityPhoto({ photo, loading }: { photo: ActivityDetailImage; loading?: "lazy" }) {
  return (
    <ZoomableImage
      src={sitePath(photo.src)}
      alt={photo.alt}
      loading={loading}
      style={{ objectFit: photo.fit ?? "cover", objectPosition: photo.objectPosition }}
      triggerClassName="activity-photo-trigger"
      dialogTitle="活動照片"
    />
  );
}
