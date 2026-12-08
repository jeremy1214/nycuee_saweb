import { useId, useState } from 'react';
import {
  highSchoolVisitPhotoCategories,
  imageSrc,
  type HighSchoolVisit,
} from '../../../../shared/organization-content';
import { PageContainer } from '../../shared/components/layout/PageContainer';
import { usePublishedHighSchoolVisit } from '../organization/OrganizationContentProvider';
import EesaImage from './components/EesaImage';
import styles from './HighSchoolVisitPage.module.css';

const tabs = [
  { key: 'projects', label: '歷屆參訪實做成品' },
  { key: 'schedule', label: '高中生參訪行程安排' },
  { key: 'fee', label: '金額費用參考' },
  { key: 'feedback', label: '小隊員心得感想' },
] as const;

function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${remainder} 分鐘`;
  return remainder ? `${hours} 小時 ${remainder} 分鐘` : `${hours} 小時`;
}

export function HighSchoolVisitContent({ visit }: { visit: HighSchoolVisit }) {
  const [active, setActive] = useState<(typeof tabs)[number]>(tabs[0]);
  const panelId = useId();
  const photos = visit.photos.filter(({ image }) => imageSrc(image));

  return (
    <main className={styles.page}>
      <header className={styles.titleBar}>
        <PageContainer><h1>高中生參訪</h1></PageContainer>
      </header>
      <PageContainer className={styles.layout}>
        <div className={styles.tabs} role="group" aria-label="參訪內容">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.key}
              aria-pressed={active.key === tab.key}
              aria-controls={panelId}
              onClick={() => setActive(tab)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className={styles.content}>
          <section id={panelId} aria-labelledby={`${panelId}-title`}>
            <h2 id={`${panelId}-title`}>{active.label}</h2>
            {active.key === 'projects' && (
              visit.projects.length ? (
                <div className={styles.cards}>
                  {visit.projects.map((project, index) => (
                    <article key={index} className={styles.card}>
                      {imageSrc(project.photo) && (
                        <EesaImage
                          src={project.photo}
                          alt={`${project.name}成品照`}
                          className={styles.projectPhoto}
                          loading="lazy"
                        />
                      )}
                      <div className={styles.cardText}>
                        <h3>{project.name}</h3>
                        {project.authors && <p>{project.authors}</p>}
                        {project.videoUrl && <a href={project.videoUrl}>觀看{project.name}的動作影片</a>}
                      </div>
                    </article>
                  ))}
                </div>
              ) : <p>參訪成果整理中。</p>
            )}
            {active.key === 'schedule' && <>
              {visit.schedule.length ? <>
                <p>全程約 {duration(visit.schedule.reduce((total, item) => total + item.minutes, 0))}</p>
                <ol className={styles.schedule}>
                  {visit.schedule.map(({ label, minutes }, index) => (
                    <li key={index}><span>{label}</span><strong>{duration(minutes)}</strong></li>
                  ))}
                </ol>
              </> : <p>參訪行程籌備中。</p>}
              {visit.scheduleNote && <p className={styles.multiline}>{visit.scheduleNote}</p>}
            </>}
            {active.key === 'fee' && (
              <p>參考費用每人 <strong>{visit.feePerPerson.toLocaleString('zh-TW')} 元</strong></p>
            )}
            {active.key === 'feedback' && <p className={styles.multiline}>{visit.feedback || '心得內容整理中。'}</p>}
          </section>

          {(visit.contactEmail || visit.departmentOffice) && (
            <section className={styles.details} aria-labelledby={`${panelId}-contact`}>
              <h2 id={`${panelId}-contact`}>聯絡方式</h2>
              {visit.contactEmail && <p>學術部信箱 <a href={`mailto:${visit.contactEmail}`}>{visit.contactEmail}</a></p>}
              {visit.departmentOffice && <p className={styles.multiline}>電機系辦 {visit.departmentOffice}</p>}
            </section>
          )}

          {photos.length > 0 && (
            <section className={styles.details} aria-labelledby={`${panelId}-photos`}>
              <h2 id={`${panelId}-photos`}>參訪照片</h2>
              {highSchoolVisitPhotoCategories.map((category) => {
                const group = photos.filter((photo) => photo.category === category);
                return group.length > 0 && (
                  <div className={styles.photoGroup} key={category}>
                    <h3>{category}</h3>
                    <div className={styles.cards}>
                      {group.map(({ image }, index) => (
                        <EesaImage key={index} src={image} alt={category} className={styles.galleryPhoto} loading="lazy" />
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      </PageContainer>
    </main>
  );
}

export default function HighSchoolVisitPage() {
  const { status, error, refresh, visit } = usePublishedHighSchoolVisit();
  if (status === 'ready' && visit) return <HighSchoolVisitContent visit={visit} />;

  return (
    <main className={styles.page}>
      <header className={styles.titleBar}>
        <PageContainer><h1>高中生參訪</h1></PageContainer>
      </header>
      <PageContainer className={styles.status}>
        {status === 'loading' && <p role="status">正在載入參訪內容…</p>}
        {status === 'error' && <div role="alert"><p>{error}</p><button type="button" onClick={refresh}>重試載入內容</button></div>}
        {status === 'ready' && <p>高中生參訪內容尚未公開。</p>}
      </PageContainer>
    </main>
  );
}
