import { sitePath } from "../../../shared/sitePath";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ZoomableImage } from "../../../shared/components/ui/ZoomableImage";
import { useCarousel } from "../../../shared/hooks/useCarousel";
import { useHomeContent } from "../../../shared/data/SiteContentProvider";

export function HeroCarousel() {
  const exploreContent = useHomeContent();
  const slides = exploreContent?.slides ?? [];
  const [previewOpen, setPreviewOpen] = useState(false);
  const { current, isPaused, goTo: showSlide, handlers } = useCarousel(slides.length, undefined, { autoplayEnabled: !previewOpen });
  const slide = slides[current % slides.length];
  if (!slide || !exploreContent) return null;

  return (
    <section className="home-photo-section home-section" id="explore" data-home-reveal aria-labelledby="home-photo-heading">
      <div className="home-section-intro">
        <span className="eyebrow">{exploreContent.eyebrow}</span>
        <h2 id="home-photo-heading">{exploreContent.title}</h2>
        <p>{exploreContent.description}</p>
      </div>
      <div className="hero" aria-label="首頁焦點輪播" aria-roledescription="carousel" {...handlers}>
        <ZoomableImage className="hero-art" triggerClassName="hero-image-trigger" src={sitePath(slide.image)} alt={slide.alt} style={{ objectPosition: slide.imagePosition }} onOpenChange={setPreviewOpen} />
        <div className="hero-copy" key={current} aria-live={isPaused ? "polite" : "off"}>
          <span className="eyebrow">{slide.eyebrow}</span>
          <h3>{slide.title}</h3>
          <p>{slide.description.map((line) => <span key={line}>{line}<br /></span>)}</p>
          <Link className="hero-link" to={exploreContent.link.to}>{exploreContent.link.label} <span aria-hidden="true">↗</span></Link>
        </div>
        <button className="hero-arrow hero-prev" type="button" onClick={() => showSlide(current - 1)} aria-label="上一張">‹</button>
        <button className="hero-arrow hero-next" type="button" onClick={() => showSlide(current + 1)} aria-label="下一張">›</button>
        <div className="hero-bottom">
        <div className="hero-dots" aria-label="選擇輪播項目">
          {slides.map((item, index) => (
            <button
              key={item.id}
              className={`hero-dot ${index === current ? "is-active" : ""}`}
              type="button"
              onClick={() => showSlide(index)}
              aria-label={`第 ${index + 1} 張`}
              aria-pressed={index === current}
              aria-current={index === current ? "true" : undefined}
            />
          ))}
        </div>
        <span className="hero-counter">{String(current + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
        </div>
      </div>
    </section>
  );
}
