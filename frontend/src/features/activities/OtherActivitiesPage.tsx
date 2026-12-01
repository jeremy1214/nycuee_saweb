import { sitePath } from "../../shared/sitePath";
import type { OtherActivity } from "./activityTypes";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Breadcrumb, PageContainer } from "../../shared/components/index";
import { ZoomableImage } from "../../shared/components/ui/ZoomableImage";
import { useActivityContent, ActivityContentStatus } from "./data/ActivityContentProvider";
import { ActivityLinks } from "./components/ActivityLinks";
import { ActivityDate } from "./components/ActivityDate";
import { ActivityPhoto } from "./components/ActivityPhoto";
import { useActivityAlbum } from "./hooks/useActivityAlbum";
import "./activities.css";
import "./otherActivities.css";

export default function OtherActivitiesPage() {
  const { otherActivities, status } = useActivityContent();
  if (status !== "ready") return <main className="other-activities-page"><PageContainer><ActivityContentStatus /></PageContainer></main>;
  return <OtherActivitiesView otherActivities={otherActivities} />;
}

export function OtherActivitiesView({ otherActivities, onDetail }: { otherActivities: OtherActivity[]; onDetail?: () => void }) {
  const Container = onDetail ? 'div' : 'main';
  const [searchParams] = useSearchParams();
  const requestedIndex = otherActivities.findIndex((item) => item.id === searchParams.get("activity"));
  const album = useActivityAlbum(otherActivities.length, Math.max(0, requestedIndex));
  const activity = otherActivities[album.current];
  const introduction = useRef<HTMLElement>(null);
  const [scrollToIntroduction, setScrollToIntroduction] = useState(false);

  useLayoutEffect(() => {
    if (!scrollToIntroduction) return;
    introduction.current?.focus({ preventScroll: true });
    introduction.current?.scrollIntoView({ block: "start", behavior: album.reducedMotion ? "instant" : "smooth" });
    setScrollToIntroduction(false);
  }, [scrollToIntroduction, album.reducedMotion]);

  if (!activity) {
    return (
      <Container className="other-activities-page">
        <PageContainer>
          <Breadcrumb className="activity-detail-breadcrumb" items={[{ label: "系上活動", to: "/activities/overview" }, { label: "其他活動" }]} />
          <header className="other-activities-heading"><h1>其他活動</h1></header>
          <p>目前沒有已發布的活動相簿。</p>
          <div className="activity-detail-back"><Link to="/activities/overview">回到活動總覽</Link></div>
        </PageContainer>
      </Container>
    );
  }

  return (
    <Container className="other-activities-page">
      <PageContainer>
        <Breadcrumb className="activity-detail-breadcrumb" items={[{ label: "系上活動", to: "/activities/overview" }, { label: "其他活動" }]} />
        <header className="other-activities-heading">
          <div>
            <span className="eyebrow">MORE MOMENTS · EE LIFE</span>
            <h1>其他活動</h1>
          </div>
        </header>

        <section className="activity-album" aria-label="其他活動相簿" aria-roledescription="輪播" onKeyDown={album.onKeyDown}
          onFocusCapture={(event) => { if (!(event.target instanceof HTMLElement && event.target.closest(".activity-album-play"))) album.pause(); }}>
          <div className="activity-album-stage" role="group" aria-label="活動照片，使用左右方向鍵切換" tabIndex={0} {...album.hoverHandlers} {...album.touchHandlers}>
            <span className="activity-album-watermark" aria-hidden="true">OUR DAYS</span>
            {otherActivities.map((item, index) => {
              let offset = (index - album.current + otherActivities.length) % otherActivities.length;
              if (offset > otherActivities.length / 2) offset -= otherActivities.length;
              const visible = Math.abs(offset) <= 2;
              const selected = offset === 0;
              return (
                <div
                  className={`activity-album-card${selected ? " is-current" : ""}${visible ? "" : " is-hidden"}${Math.abs(offset) === 2 ? " is-outer" : ""}${offset > 0 ? " is-right" : ""}`}
                  style={{ "--offset": offset, "--depth": Math.abs(offset) } as CSSProperties}
                  key={item.id}
                  aria-hidden={!visible}
                >
                  <ZoomableImage iconOnly src={sitePath(item.cover.src)} alt={item.cover.alt} style={{ objectFit: item.cover.fit ?? "cover", objectPosition: item.cover.objectPosition }} draggable={false} tabIndex={selected ? 0 : -1} />
                  <button
                    type="button"
                    className="activity-album-card-caption"
                    aria-label={`查看${item.title}介紹`}
                    aria-controls="other-activity-introduction"
                    aria-pressed={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => {
                      album.select(index);
                      setScrollToIntroduction(true);
                    }}
                  >
                    <span><strong>{item.title}</strong><small>{item.summary}</small></span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="activity-album-controls">
            <span className="activity-album-counter" aria-live={album.rotating ? "off" : "polite"} aria-atomic="true">
              <span className="activity-album-current-name">{activity.title}</span>
            </span>
            <div className="activity-album-buttons">
              <button type="button" aria-label="上一個活動" onClick={() => album.select(album.current - 1)}>←</button>
              <button type="button" className="activity-album-play" aria-label={album.playing ? "暫停自動播放" : "播放活動相簿"} onClick={album.togglePlaying} disabled={album.reducedMotion}>
                <span aria-hidden="true">{album.playing ? "Ⅱ" : "▷"}</span>
                {album.reducedMotion ? "手動瀏覽" : album.playing ? "暫停" : "播放"}
              </button>
              <button type="button" aria-label="下一個活動" onClick={() => album.select(album.current + 1)}>→</button>
            </div>
          </div>
          <nav className="activity-album-picker" aria-label="選擇其他活動">
            {otherActivities.map((item, index) => (
              <button type="button" key={item.id} aria-pressed={index === album.current} aria-controls="other-activity-introduction" onClick={() => album.select(index)}>
                <span aria-hidden="true"></span>{item.title}
              </button>
            ))}
          </nav>
        </section>

        <article ref={introduction} id="other-activity-introduction" className="other-activity-introduction" aria-labelledby="other-activity-title" tabIndex={0} {...album.readingHandlers}>
          <div className="other-activity-content" key={activity.id}>
            <div className="other-activity-story">
              <div className="other-activity-title">
                <h2 id="other-activity-title">{activity.title}</h2>
                <p>{activity.summary}</p>
                <ActivityDate activity={activity} />
              </div>
              <div className="other-activity-copy">
                <span className="activity-detail-label">活動介紹</span>
                {activity.intro.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                <ActivityLinks links={activity.links} />
                {onDetail ? <button type="button" onClick={onDetail}>查看活動詳細頁</button> : <Link className="section-more" to={`/activities/${activity.id}`} aria-label={`${activity.title}，查看活動詳細頁`}>查看活動詳細頁 <span aria-hidden="true">↗</span></Link>}
              </div>
            </div>
            <section className="other-activity-memories" aria-label={`${activity.title}活動照片`}>
              <div className="other-activity-section-heading"><h3>活動回顧</h3></div>
              <div className="other-activity-photo-grid">
                {activity.photos.map((photo) => (
                  <figure key={photo.src}>
                    <ActivityPhoto photo={photo} loading="lazy" />
                  </figure>
                ))}
              </div>
            </section>
            {activity.groups && activity.groups.length > 0 && (
              <section className="other-activity-groups" aria-labelledby="other-activity-groups-title">
                <div className="other-activity-section-heading"><h3 id="other-activity-groups-title">一起把活動做出來的人</h3><span>THE TEAM</span></div>
                <div className="other-activity-group-grid">
                  {activity.groups.map((group) => (
                    <section className="other-activity-group" key={group.id} aria-labelledby={`other-group-${group.id}`}>
                      <ActivityPhoto photo={group.image} loading="lazy" />
                      <div><h4 id={`other-group-${group.id}`}>{group.title}</h4>{group.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
                    </section>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>
        {!onDetail && <div className="activity-detail-back"><Link to="/activities/overview"><span aria-hidden="true">←</span> 回到活動總覽</Link></div>}
      </PageContainer>
    </Container>
  );
}
