import { Link } from "react-router-dom";
import { imageSrc } from "../../../../../shared/organization-content";
import { sitePath } from "../../../shared/sitePath";
import { useEesaContent, OrganizationContentStatus } from "../../organization/OrganizationContentProvider";

export function HomeAbout() {
  const { departmentCards, eesaOverview, status } = useEesaContent();
  if (status !== "ready") return <OrganizationContentStatus kind="eesa" />;
  if (!eesaOverview && !departmentCards.length) return null;
  return (
    <section className="home-about home-section" id="home-about" data-home-reveal aria-labelledby="home-about-title">
      <div className="home-about-copy">
        <span className="eyebrow">ABOUT EESA</span>
        <h2 id="home-about-title">認識電機系學會</h2>
        <p>{eesaOverview?.introduction}</p>
        <Link className="home-button" to="/eesa">了解電機系學會</Link>
      </div>
      <div className="home-about-departments" aria-label="系學會四大部門">
        {departmentCards.map((department) => {
          const photo = imageSrc(department.image);
          return (
            <Link className="home-department-card" to={department.link} key={department.link}>
              {photo && (
                <img
                  key={photo}
                  className="home-department-photo"
                  src={sitePath(photo)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onLoad={(event) => { event.currentTarget.dataset.loaded = "true"; }}
                  onError={(event) => { event.currentTarget.hidden = true; }}
                />
              )}
              <strong>{department.name}</strong>
              <span aria-hidden="true">↗</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
