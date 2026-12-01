/** Website language (D-028): "en" or "te", remembered per browser. */
export const SITE_LANG_KEY = "site:lang";

/**
 * Runs before the first paint: picks the remembered language, else Telugu for Telugu browsers, else English,
 * and sets `html[data-site-lang]`, which shows that language's text (globals.css).
 */
export const SITE_LANG_BOOT = `try{var l=localStorage.getItem("${SITE_LANG_KEY}");if(l!=="en"&&l!=="te"){l=(navigator.language||"").toLowerCase().indexOf("te")===0?"te":"en"}document.documentElement.setAttribute("data-site-lang",l);document.documentElement.lang=l}catch(e){document.documentElement.setAttribute("data-site-lang","en")}`;
