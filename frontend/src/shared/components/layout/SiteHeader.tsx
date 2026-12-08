import { useLayoutEffect, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import { primaryNavigation } from "../../data/navigation";
import { usePublishedHighSchoolVisit } from "../../../features/organization/OrganizationContentProvider";
import StarBorder from "../StarBorder/StarBorder";
import { Brand } from "./Brand";
import { PageContainer } from "./PageContainer";

interface SiteHeaderProps {
  onSearch: () => void;
  onPlaceholder: (title: string) => void;
}

export function SiteHeader({ onSearch }: SiteHeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  const { visit } = usePublishedHighSchoolVisit();

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const rootStyle = document.documentElement.style;
    const updateHeaderHeight = () => {
      const height = Math.ceil(header.getBoundingClientRect().height);
      rootStyle.setProperty("--site-header-height", `${height}px`);
    };

    updateHeaderHeight();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateHeaderHeight);
    if (observer) observer.observe(header, { box: "border-box" });
    else window.addEventListener("resize", updateHeaderHeight);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateHeaderHeight);
      rootStyle.removeProperty("--site-header-height");
    };
  }, []);

  return (
    <header className="site-header" ref={headerRef}>
      <PageContainer className="header-inner">
        <Brand />
        <nav className="primary-nav" aria-label="主要導覽">
          {visit?.showInHeader && (
            <StarBorder
              as={NavLink}
              to="/sh-visiting/"
              className="header-visit-link"
              theme="light"
              color="#2563eb"
              trailColor="#60a5fa"
              borderColor="var(--visit-border-track)"
            >
              高中生參訪
            </StarBorder>
          )}
          <NavLink to="/" end>首頁</NavLink>
          {primaryNavigation.map((page) => (
            <NavLink key={page.to} to={page.to}>{page.title}</NavLink>
          ))}
        </nav>
        <div className="header-tools">
          <button className="icon-button" type="button" onClick={onSearch} aria-label="搜尋網站">
            <span aria-hidden="true">⌕</span>
          </button>
          <Link className="sign-in-button" to="/admin/login">
            Sign in <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </PageContainer>
    </header>
  );
}
