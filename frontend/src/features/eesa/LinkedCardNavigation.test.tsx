import { render } from "../../test/render";
import { fireEvent, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import eesaContent from "virtual:legacy-eesa-content";
import { parsePublicEesa } from "../../../../shared/organization-content";
import { EesaContentContext, PreviewNavigationContext } from "../organization/OrganizationContentProvider";
import { DepartmentCards } from "./components/EesaSections";
import DepartmentActivitiesPage from "./DepartmentActivitiesPage";

const parsedEesa = parsePublicEesa(eesaContent);

describe("linked card thumbnails navigate instead of zooming", () => {
  it("navigates to the department page when clicking a department card image", () => {
    const navigate = vi.fn();
    render(
      <MemoryRouter initialEntries={["/eesa"]}>
        <EesaContentContext.Provider value={{ status: "ready", data: parsedEesa, refresh() {} }}>
          <PreviewNavigationContext.Provider value={{ path: "/eesa", navigate }}>
            <DepartmentCards />
          </PreviewNavigationContext.Provider>
        </EesaContentContext.Provider>
      </MemoryRouter>,
    );

    const linkedDept = parsedEesa.departments[0];
    expect(linkedDept).toBeDefined();
    expect(screen.queryByRole("button", { name: /放大照片/ })).not.toBeInTheDocument();

    const image = screen.getByRole("img", { name: new RegExp(linkedDept.title) });
    fireEvent.click(image);

    expect(navigate).toHaveBeenCalledWith(`/eesa/${linkedDept.id}`);
    expect(screen.queryByRole("dialog", { name: "圖片預覽" })).not.toBeInTheDocument();
  });

  it("navigates to the activity detail page when clicking a department activity card image", () => {
    const navigate = vi.fn();
    const department = parsedEesa.departments.find((dept) => dept.activities.length > 0);
    expect(department).toBeDefined();
    const firstActivity = department!.activities[0];

    render(
      <MemoryRouter initialEntries={[`/eesa/${department!.id}/activities`]}>
        <EesaContentContext.Provider value={{ status: "ready", data: parsedEesa, refresh() {} }}>
          <PreviewNavigationContext.Provider value={{ path: `/eesa/${department!.id}/activities`, navigate }}>
            <Routes>
              <Route path="/eesa/:slug/activities" element={<DepartmentActivitiesPage />} />
            </Routes>
          </PreviewNavigationContext.Provider>
        </EesaContentContext.Provider>
      </MemoryRouter>,
    );

    const activityImage = screen.getByRole("img", { name: new RegExp(firstActivity.name) });
    expect(activityImage.closest("button")).toBeNull();
    fireEvent.click(activityImage);

    expect(navigate).toHaveBeenCalledWith(`/eesa/${department!.id}/activities/${firstActivity.slug}`);
    expect(screen.queryByRole("dialog", { name: "圖片預覽" })).not.toBeInTheDocument();
  });
});
