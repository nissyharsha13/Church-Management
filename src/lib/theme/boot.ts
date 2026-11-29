export const THEME_KEY = "theme";

/** Runs in <head> before the page paints, so dark mode never flashes white. Keep in sync with applyTheme (index.ts). */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
