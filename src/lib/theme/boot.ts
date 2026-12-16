export const THEME_KEY = "theme";

/** Runs in <head> before the page paints, so dark mode never flashes white. Keep in sync with applyTheme (index.ts). */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

/** The app's colour theme (D-034), remembered so the next visit paints in it at once. Set by useAppTheme. */
export const APP_THEME_KEY = "app-theme";
export const APP_THEME_BOOT_SCRIPT = `(function(){try{if(!/^\\/app(\\/|$)/.test(location.pathname))return;var t=JSON.parse(localStorage.getItem("${APP_THEME_KEY}")||"null");if(t&&t.id&&t.id!=="classic"&&/^#[0-9a-f]{6}$/i.test(t.color)){var h=document.documentElement;h.setAttribute("data-app-theme",t.id);h.style.setProperty("--tapp",t.color)}}catch(e){}})()`;
