/**
 * Church roles (existing `app_role` enum, shared by all modules) → the sermon
 * module's four roles (D-021). The database enforces the same rules (RLS).
 */
export const APP_ROLES = ["super_admin", "pastor", "office_admin", "treasurer", "ministry_leader", "prayer_team", "media_team", "member"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export type ModuleRole = "admin" | "editor" | "operator" | "viewer";
export const MODULE_ROLES: ModuleRole[] = ["admin", "editor", "operator", "viewer"];

/** The church role granted for each module role (viewer = plain member). */
export const GRANT_FOR: Record<ModuleRole, AppRole | null> = { admin: "super_admin", editor: "office_admin", operator: "media_team", viewer: null };
/** Roles the Team page manages; others (pastor, treasurer…) are left as they are. */
export const MANAGED_ROLES: AppRole[] = ["super_admin", "office_admin", "media_team"];

export function moduleRole(roles: readonly string[]): ModuleRole {
  if (roles.includes("super_admin")) return "admin";
  if (roles.includes("pastor") || roles.includes("office_admin")) return "editor";
  if (roles.includes("media_team")) return "operator";
  return "viewer";
}

export interface Permissions {
  /** Users, church settings, payment details, YouTube connection */
  admin: boolean;
  /** Create/edit sermons, media library, notices */
  edit: boolean;
  /** Run a live sermon (screens, OBS, YouTube) */
  live: boolean;
  /** Open the Team page and invite (non-staff roles unless admin) */
  team: boolean;
}

export function permissionsFor(roles: readonly string[]): Permissions {
  const r = moduleRole(roles);
  return {
    admin: r === "admin",
    edit: r === "admin" || r === "editor",
    live: r !== "viewer",
    team: r === "admin" || r === "editor",
  };
}

/** Slug for a church name: "Divine Church, Manikonda" → "divine-church-manikonda". */
export function slugify(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "church";
}
