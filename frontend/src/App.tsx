import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { useResourceContent } from "./shared/data/SiteContentProvider";
import AppShell from "./shared/components/layout/AppShell";
import HomePage from "./features/home/index";
import ContactPage from "./features/contact/index";
import ActivitiesPage, { ActivityDetailPage, OtherActivitiesPage } from "./features/activities/index";
import ResourcePage from "./features/resources/index";
import TeamPage, { TeamDetailPage } from "./features/teams/index";
import EesaLayout, { EesaPage, DepartmentPage, DepartmentActivitiesPage, DepartmentActivityPage, DepartmentSkillsPage, DepartmentExperiencePage } from "./features/eesa/index";
import HighSchoolVisitPage from "./features/eesa/HighSchoolVisitPage";
import NotFoundPage from "./shared/pages/NotFoundPage";

const AdminRoutes = lazy(() => import("./features/admin/AdminRoutes"));

function LegacyEesaRedirect() {
  const { "*": path = "" } = useParams();
  return <Navigate to={path === "eesa-intro" || !path ? "/eesa" : `/eesa/${path}`} replace />;
}

function ResourceRedirect() {
  const { defaultResourceSlug } = useResourceContent();
  return defaultResourceSlug ? <Navigate to={`/resources/${defaultResourceSlug}`} replace /> : <p>學習資源準備中。</p>;
}

export default function App() {
  return (
    <Routes>
      <Route path="admin/*" element={<Suspense fallback={<p role="status">載入後台中…</p>}><AdminRoutes /></Suspense>} />
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="sh-visiting" element={<HighSchoolVisitPage />} />
        <Route path="eesa" element={<EesaLayout />}>
          <Route index element={<EesaPage />} />
          <Route path=":slug" element={<DepartmentPage />} />
          <Route path=":slug/activities" element={<DepartmentActivitiesPage />} />
          <Route path=":slug/activities/:activitySlug" element={<DepartmentActivityPage />} />
          <Route path=":slug/skills" element={<DepartmentSkillsPage />} />
          <Route path=":slug/experiences/:expId" element={<DepartmentExperiencePage />} />
        </Route>
        <Route path="intro/*" element={<LegacyEesaRedirect />} />
        <Route path="team" element={<TeamPage />} />
        <Route path="team/:teamKey" element={<TeamDetailPage />} />
        <Route path="activities" element={<Navigate to="/activities/overview" replace />} />
        <Route path="activities/overview" element={<ActivitiesPage />} />
        <Route path="activities/other" element={<OtherActivitiesPage />} />
        <Route path="activities/:activityId" element={<ActivityDetailPage />} />
        <Route path="activities/:activityId/:tabId" element={<ActivityDetailPage />} />
        <Route path="resources" element={<ResourceRedirect />} />
        <Route path="resources/:category" element={<ResourcePage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
