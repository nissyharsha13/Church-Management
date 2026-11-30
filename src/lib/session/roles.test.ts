import { describe, expect, it } from "vitest";
import { moduleRole, permissionsFor, slugify } from "./roles";

describe("roles", () => {
  it("maps church roles to the module's four roles", () => {
    expect(moduleRole(["super_admin", "member"])).toBe("admin");
    expect(moduleRole(["pastor", "member"])).toBe("editor");
    expect(moduleRole(["office_admin"])).toBe("editor");
    expect(moduleRole(["media_team", "member"])).toBe("operator");
    expect(moduleRole(["member", "treasurer"])).toBe("viewer");
  });
  it("permissions follow the role", () => {
    expect(permissionsFor(["member"])).toEqual({ admin: false, edit: false, live: false, team: false });
    expect(permissionsFor(["media_team"])).toMatchObject({ edit: false, live: true });
    expect(permissionsFor(["office_admin"])).toMatchObject({ edit: true, live: true, admin: false, team: true });
    expect(permissionsFor(["super_admin"]).admin).toBe(true);
  });
  it("slugifies church names", () => {
    expect(slugify("Divine Church, Manikonda")).toBe("divine-church-manikonda");
    expect(slugify("  ")).toBe("church");
  });
});
