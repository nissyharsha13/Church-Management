import { describe, expect, it } from "vitest";
import { moduleRole, permissionsFor, slugify, websiteRole } from "./roles";

describe("roles", () => {
  it("maps church roles to the module's four roles", () => {
    expect(moduleRole(["super_admin", "member"])).toBe("admin");
    expect(moduleRole(["pastor", "member"])).toBe("editor");
    expect(moduleRole(["office_admin"])).toBe("editor");
    expect(moduleRole(["media_team", "member"])).toBe("operator");
    expect(moduleRole(["member", "treasurer"])).toBe("viewer");
  });
  it("permissions follow the role", () => {
    expect(permissionsFor(["member"])).toEqual({ admin: false, edit: false, live: false, team: false, website: false, publish: false, prayer: false });
    expect(permissionsFor(["media_team"])).toMatchObject({ edit: false, live: true });
    expect(permissionsFor(["office_admin"])).toMatchObject({ edit: true, live: true, admin: false, team: true });
    expect(permissionsFor(["super_admin"]).admin).toBe(true);
  });
  it("website roles (D-028): editors write drafts, publishers also put them live", () => {
    expect(websiteRole(["member"])).toBe("none");
    expect(websiteRole(["member", "website_editor"])).toBe("editor");
    expect(websiteRole(["website_editor", "website_publisher"])).toBe("publisher");
    expect(permissionsFor(["member", "website_editor"])).toMatchObject({ website: true, publish: false, edit: false, team: false });
    expect(permissionsFor(["member", "website_publisher"])).toMatchObject({ website: true, publish: true, edit: false });
    expect(permissionsFor(["office_admin"])).toMatchObject({ website: true, publish: true });
    expect(permissionsFor(["media_team"])).toMatchObject({ website: false, publish: false });
  });
  it("prayer requests: Admin, Pastor and the prayer team (as in the database)", () => {
    expect(permissionsFor(["super_admin"]).prayer).toBe(true);
    expect(permissionsFor(["pastor"]).prayer).toBe(true);
    expect(permissionsFor(["member", "prayer_team"]).prayer).toBe(true);
    expect(permissionsFor(["office_admin"]).prayer).toBe(false);
    expect(permissionsFor(["media_team", "website_publisher"]).prayer).toBe(false);
  });
  it("slugifies church names", () => {
    expect(slugify("Divine Church, Manikonda")).toBe("divine-church-manikonda");
    expect(slugify("  ")).toBe("church");
  });
});
