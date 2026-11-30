"use client";

import { useEffect, useState } from "react";
import { CircleHelp, X } from "lucide-react";
import { useUILang } from "@/lib/i18n";
import { useCan } from "@/lib/session";

/**
 * "?" buttons next to the OBS and YouTube options. Each opens a step-by-step guide
 * written for the reader's role: the Admin connects the church's channel, everyone
 * who runs a service sets up OBS on their computer and goes live (D-022).
 */
type Guide = "youtube" | "obs";
type L = { en: string; te: string };
interface Step { title: L; body?: L; points?: L[] }
interface Content { title: L; intro: L; steps: Step[]; trouble?: [L, L][] }

const YOUTUBE_ADMIN: Content = {
  title: { en: "Connect the church's YouTube channel", te: "చర్చి YouTube ఛానెల్‌ను కనెక్ట్ చేయండి" },
  intro: {
    en: "You do this once, as the Admin. After that everyone on the team who runs a service (Planner/Editor, Operator) can go live on the channel. They never need the channel's password.",
    te: "Admin గా మీరు ఇది ఒక్కసారి చేస్తే చాలు. తర్వాత సేవను నడిపే టీమ్‌లోని ప్రతి ఒక్కరూ (Planner/Editor, Operator) ఛానెల్‌లో లైవ్‌కి వెళ్లగలరు. వారికి ఛానెల్ పాస్‌వర్డ్ అవసరం లేదు.",
  },
  steps: [
    {
      title: { en: "Turn on live streaming for the channel (first time only)", te: "ఛానెల్‌కి లైవ్ స్ట్రీమింగ్ ఆన్ చేయండి (మొదటిసారి మాత్రమే)" },
      points: [
        { en: "Open studio.youtube.com with the account that owns the church channel.", te: "చర్చి ఛానెల్ ఉన్న అకౌంట్‌తో studio.youtube.com తెరవండి." },
        { en: "Click Create → Go live. YouTube asks to verify a phone number.", te: "Create → Go live నొక్కండి. YouTube ఫోన్ నంబర్ ధృవీకరణ అడుగుతుంది." },
        { en: "The first time, it can take up to 24 hours before live streaming is allowed.", te: "మొదటిసారి లైవ్ అనుమతి రావడానికి 24 గంటల వరకు పట్టవచ్చు." },
      ],
    },
    {
      title: { en: "Press Connect YouTube", te: "Connect YouTube నొక్కండి" },
      body: { en: "Settings → Live streaming → YouTube channel → Connect YouTube. Google's sign-in page opens.", te: "Settings → Live streaming → YouTube channel → Connect YouTube. Google సైన్-ఇన్ పేజీ తెరుచుకుంటుంది." },
    },
    {
      title: { en: "Choose the church's Google account and channel", te: "చర్చి Google అకౌంట్ మరియు ఛానెల్ ఎంచుకోండి" },
      points: [
        { en: "Pick the account that owns or manages the church channel.", te: "చర్చి ఛానెల్‌ను కలిగి ఉన్న లేదా నిర్వహించే అకౌంట్ ఎంచుకోండి." },
        { en: "If that account has several channels (a Brand Account), pick the church channel.", te: "ఆ అకౌంట్‌కి చాలా ఛానెల్‌లు ఉంటే (Brand Account), చర్చి ఛానెల్ ఎంచుకోండి." },
      ],
    },
    {
      title: { en: "If Google says \"Google hasn't verified this app\"", te: "\"Google hasn't verified this app\" అని వస్తే" },
      body: {
        en: "Click Advanced → Go to Divine Church. This only means Google hasn't reviewed our app; you are giving access to the church's own app.",
        te: "Advanced → Go to Divine Church నొక్కండి. Google మన యాప్‌ను ఇంకా సమీక్షించలేదని మాత్రమే దీని అర్థం; మీరు చర్చి సొంత యాప్‌కే అనుమతి ఇస్తున్నారు.",
      },
    },
    {
      title: { en: "Allow access", te: "అనుమతి ఇవ్వండి" },
      body: {
        en: "Allow \"Manage your YouTube account\" → Continue. You come back to Settings and the channel's name shows with \"Connected for the whole team\".",
        te: "\"Manage your YouTube account\" అనుమతించి → Continue. మీరు Settings కి తిరిగి వస్తారు; ఛానెల్ పేరుతో పాటు \"Connected for the whole team\" కనిపిస్తుంది.",
      },
    },
    {
      title: { en: "Choose who can watch new broadcasts", te: "కొత్త ప్రసారాలు ఎవరు చూడగలరో ఎంచుకోండి" },
      body: { en: "Public, Unlisted (only people with the link) or Private. You can change it any time.", te: "Public, Unlisted (లింక్ ఉన్నవారు మాత్రమే) లేదా Private. ఎప్పుడైనా మార్చవచ్చు." },
    },
    {
      title: { en: "Load the stream key into OBS", te: "స్ట్రీమ్ కీని OBS లోకి పంపండి" },
      body: {
        en: "On each computer that streams: set up OBS (\"How to connect\" next to \"OBS on this computer\"), then press Send YouTube key to OBS. The key stays the same every week.",
        te: "స్ట్రీమ్ చేసే ప్రతి కంప్యూటర్‌లో: OBS సెటప్ చేసి (\"OBS on this computer\" పక్కన ఉన్న \"ఎలా కనెక్ట్ చేయాలి\"), Send YouTube key to OBS నొక్కండి. కీ ప్రతి వారం అదే ఉంటుంది.",
      },
    },
  ],
  trouble: [
    [{ en: "\"Not available yet\"", te: "\"Not available yet\"" }, { en: "YouTube isn't switched on for this app yet. Please contact the person who looks after the app.", te: "ఈ యాప్‌కి YouTube ఇంకా ఆన్ కాలేదు. యాప్‌ను చూసుకునే వ్యక్తిని సంప్రదించండి." }],
    [{ en: "\"YouTube sign-in expired\"", te: "\"YouTube sign-in expired\"" }, { en: "Disconnect, then Connect YouTube again. If it keeps happening, tell the person who looks after the app.", te: "Disconnect చేసి మళ్ళీ Connect YouTube నొక్కండి. ఇలా మళ్ళీ మళ్ళీ జరుగుతుంటే, యాప్‌ను చూసుకునే వ్యక్తికి చెప్పండి." }],
    [{ en: "\"Live streaming isn't enabled\"", te: "\"Live streaming isn't enabled\"" }, { en: "Do step 1 and wait up to 24 hours.", te: "1వ దశ చేసి 24 గంటల వరకు వేచి ఉండండి." }],
  ],
};

const YOUTUBE_TEAM: Content = {
  title: { en: "Going live on the church's YouTube channel", te: "చర్చి YouTube ఛానెల్‌లో లైవ్‌కి వెళ్లడం" },
  intro: {
    en: "The church Admin connects the channel once, for the whole team. You don't need the channel's password; you only need OBS set up on the computer you stream from.",
    te: "చర్చి Admin ఛానెల్‌ను టీమ్ అందరికీ ఒక్కసారి కనెక్ట్ చేస్తారు. మీకు ఛానెల్ పాస్‌వర్డ్ అవసరం లేదు; మీరు స్ట్రీమ్ చేసే కంప్యూటర్‌లో OBS సెటప్ ఉంటే చాలు.",
  },
  steps: [
    {
      title: { en: "Check the channel is connected", te: "ఛానెల్ కనెక్ట్ అయిందో చూడండి" },
      body: {
        en: "Settings → Live streaming → YouTube channel shows the channel's name and \"Connected for the whole team\". If it says \"Not connected yet\", ask your Admin to connect it.",
        te: "Settings → Live streaming → YouTube channel లో ఛానెల్ పేరు మరియు \"Connected for the whole team\" కనిపించాలి. \"Not connected yet\" అని ఉంటే మీ Admin ని కనెక్ట్ చేయమని అడగండి.",
      },
    },
    {
      title: { en: "Set up OBS on your computer (once)", te: "మీ కంప్యూటర్‌లో OBS సెటప్ చేయండి (ఒక్కసారి)" },
      body: { en: "Follow \"How to connect\" next to \"OBS on this computer\". At the end press Send YouTube key to OBS.", te: "\"OBS on this computer\" పక్కన ఉన్న \"ఎలా కనెక్ట్ చేయాలి\" లోని దశలు పాటించండి. చివరిగా Send YouTube key to OBS నొక్కండి." },
    },
    {
      title: { en: "On Sunday: start the sermon", te: "ఆదివారం: ప్రసంగాన్ని ప్రారంభించండి" },
      body: { en: "Open OBS (it can stay minimised). Open the sermon in the app → Start. The screens show the Welcome board.", te: "OBS తెరవండి (మినిమైజ్ చేసి ఉంచవచ్చు). యాప్‌లో ప్రసంగం తెరిచి → Start. స్క్రీన్‌లపై Welcome బోర్డు కనిపిస్తుంది." },
    },
    {
      title: { en: "Start OBS, check the picture", te: "Start OBS నొక్కి, చిత్రాన్ని చూడండి" },
      body: {
        en: "Press Start OBS in the title bar. OBS starts sending to YouTube, but viewers don't see it yet. Check the picture in the \"What YouTube sees\" tab.",
        te: "టైటిల్ బార్‌లో Start OBS నొక్కండి. OBS YouTube కి పంపడం మొదలవుతుంది, కానీ వీక్షకులకు ఇంకా కనిపించదు. \"What YouTube sees\" ట్యాబ్‌లో చిత్రాన్ని చూడండి.",
      },
    },
    {
      title: { en: "Go live", te: "లైవ్‌కి వెళ్లండి" },
      body: { en: "Press Go live on YouTube. The YouTube light shows LIVE with the number of viewers.", te: "Go live on YouTube నొక్కండి. YouTube లైట్ LIVE మరియు వీక్షకుల సంఖ్య చూపిస్తుంది." },
    },
    {
      title: { en: "End", te: "ముగించండి" },
      body: {
        en: "Press End sermon: the thank-you board shows. The live ends by itself after 5 minutes, or press End live. Chapters are added to the video automatically.",
        te: "End sermon నొక్కండి: కృతజ్ఞతా బోర్డు కనిపిస్తుంది. 5 నిమిషాల తర్వాత లైవ్ దానంతట అదే ముగుస్తుంది, లేదా End live నొక్కండి. వీడియోకి చాప్టర్లు ఆటోమేటిక్‌గా జతవుతాయి.",
      },
    },
  ],
  trouble: [
    [{ en: "\"Not available yet\"", te: "\"Not available yet\"" }, { en: "YouTube isn't switched on for this app yet. Ask your Admin.", te: "ఈ యాప్‌కి YouTube ఇంకా ఆన్ కాలేదు. మీ Admin ని అడగండి." }],
    [{ en: "\"YouTube sign-in expired\"", te: "\"YouTube sign-in expired\"" }, { en: "Ask the Admin to reconnect the channel in Settings. You can still stream from OBS by hand meanwhile.", te: "Settings లో ఛానెల్‌ను మళ్ళీ కనెక్ట్ చేయమని Admin ని అడగండి. అప్పటివరకు OBS నుండి నేరుగా స్ట్రీమ్ చేయవచ్చు." }],
    [{ en: "\"No video reached YouTube\"", te: "\"No video reached YouTube\"" }, { en: "Check OBS shows LIVE at the bottom and the internet works; press Send YouTube key to OBS again.", te: "OBS కింద LIVE చూపిస్తుందో, ఇంటర్నెట్ పనిచేస్తుందో చూడండి; Send YouTube key to OBS మళ్ళీ నొక్కండి." }],
  ],
};

const OBS: Content = {
  title: { en: "Connect OBS on this computer", te: "ఈ కంప్యూటర్‌లో OBS ని కనెక్ట్ చేయండి" },
  intro: {
    en: "OBS sends the cameras, mics and the presentation to YouTube. Do this once on each computer that streams, in Chrome on that same computer. The connection is saved on this computer only.",
    te: "OBS కెమెరాలు, మైక్‌లు మరియు ప్రెజెంటేషన్‌ను YouTube కి పంపుతుంది. స్ట్రీమ్ చేసే ప్రతి కంప్యూటర్‌లో, అదే కంప్యూటర్‌లోని Chrome లో ఇది ఒక్కసారి చేయండి. కనెక్షన్ ఈ కంప్యూటర్‌లో మాత్రమే సేవ్ అవుతుంది.",
  },
  steps: [
    {
      title: { en: "Install OBS Studio 31 or newer", te: "OBS Studio 31 లేదా కొత్తది ఇన్‌స్టాల్ చేయండి" },
      body: { en: "Download from obsproject.com (on a Mac, the Apple Silicon build). Connect the cameras and the mixer/mics to this computer.", te: "obsproject.com నుండి డౌన్‌లోడ్ చేయండి (Mac లో Apple Silicon బిల్డ్). కెమెరాలు, మిక్సర్/మైక్‌లను ఈ కంప్యూటర్‌కి కనెక్ట్ చేయండి." },
    },
    {
      title: { en: "Video and output settings", te: "వీడియో మరియు అవుట్‌పుట్ సెట్టింగ్‌లు" },
      points: [
        { en: "OBS → Settings → Video: Base and Output resolution 1920×1080, 30 FPS.", te: "OBS → Settings → Video: Base మరియు Output రిజల్యూషన్ 1920×1080, 30 FPS." },
        { en: "Settings → Output: video bitrate 4500 Kbps (or 2500 on slow internet); a Hardware encoder if offered.", te: "Settings → Output: వీడియో బిట్‌రేట్ 4500 Kbps (ఇంటర్నెట్ నెమ్మదిగా ఉంటే 2500); Hardware encoder ఉంటే అదే." },
      ],
    },
    {
      title: { en: "Turn on OBS remote control", te: "OBS రిమోట్ కంట్రోల్ ఆన్ చేయండి" },
      points: [
        { en: "OBS → Tools → WebSocket Server Settings.", te: "OBS → Tools → WebSocket Server Settings." },
        { en: "Tick Enable WebSocket server (keep port 4455).", te: "Enable WebSocket server టిక్ చేయండి (పోర్ట్ 4455 అలాగే ఉంచండి)." },
        { en: "Click Show Connect Info → copy the Server Password.", te: "Show Connect Info నొక్కి → Server Password కాపీ చేయండి." },
      ],
    },
    {
      title: { en: "Connect the app to OBS", te: "యాప్‌ని OBS కి కనెక్ట్ చేయండి" },
      points: [
        { en: "Settings → Live streaming → OBS on this computer.", te: "Settings → Live streaming → OBS on this computer." },
        { en: "Address ws://127.0.0.1:4455, paste the password → Save & test.", te: "చిరునామా ws://127.0.0.1:4455, పాస్‌వర్డ్ పేస్ట్ చేసి → Save & test." },
        { en: "If Chrome asks to access devices on your local network, click Allow.", te: "లోకల్ నెట్‌వర్క్ పరికరాలకు అనుమతి Chrome అడిగితే Allow నొక్కండి." },
      ],
    },
    {
      title: { en: "Send the YouTube key to OBS", te: "YouTube కీని OBS కి పంపండి" },
      body: { en: "Press Send YouTube key to OBS. OBS now streams to the church channel; you never copy the key by hand. (The church channel must be connected first.)", te: "Send YouTube key to OBS నొక్కండి. ఇప్పుడు OBS చర్చి ఛానెల్‌కి స్ట్రీమ్ చేస్తుంది; కీని చేతితో కాపీ చేయనవసరం లేదు. (ముందుగా చర్చి ఛానెల్ కనెక్ట్ అయి ఉండాలి.)" },
    },
    {
      title: { en: "Add the presentation to OBS", te: "ప్రెజెంటేషన్‌ను OBS కి జోడించండి" },
      body: { en: "Press Add presentation to OBS. OBS gets a Presentation scene: your camera with the verses, boards and prayer screen drawn on top, in a clean 1080p picture.", te: "Add presentation to OBS నొక్కండి. OBS లో Presentation సీన్ వస్తుంది: మీ కెమెరాపై వచనాలు, బోర్డులు, ప్రార్థన స్క్రీన్ — స్పష్టమైన 1080p చిత్రంగా." },
    },
    {
      title: { en: "Cameras and mics in OBS", te: "OBS లో కెమెరాలు మరియు మైక్‌లు" },
      points: [
        { en: "Sources → + → Video Capture Device for each camera.", te: "ప్రతి కెమెరాకి Sources → + → Video Capture Device." },
        { en: "Sources → + → Audio Input Capture for the mixer or each USB mic.", te: "మిక్సర్ లేదా ప్రతి USB మైక్‌కి Sources → + → Audio Input Capture." },
        { en: "Mac: System Settings → Privacy & Security → allow Camera, Microphone and Screen Recording for OBS, then quit and reopen OBS.", te: "Mac: System Settings → Privacy & Security → OBS కి Camera, Microphone, Screen Recording అనుమతించి, OBS మూసి మళ్ళీ తెరవండి." },
      ],
    },
    {
      title: { en: "Test it", te: "పరీక్షించండి" },
      body: { en: "Open a sermon → Start → the \"What YouTube sees\" tab shows OBS's picture, scenes and mic levels. Press Start OBS to test without viewers seeing it.", te: "ప్రసంగం తెరిచి → Start → \"What YouTube sees\" ట్యాబ్‌లో OBS చిత్రం, సీన్‌లు, మైక్ స్థాయిలు కనిపిస్తాయి. వీక్షకులకు కనిపించకుండా పరీక్షించడానికి Start OBS నొక్కండి." },
    },
  ],
  trouble: [
    [{ en: "\"Can't reach OBS\"", te: "\"Can't reach OBS\"" }, { en: "OBS is closed, the WebSocket server isn't enabled (step 3), or Chrome's local-network permission was blocked (site settings → allow).", te: "OBS మూసి ఉంది, WebSocket server ఆన్ కాలేదు (3వ దశ), లేదా Chrome లోకల్-నెట్‌వర్క్ అనుమతి బ్లాక్ అయింది (site settings → allow)." }],
    [{ en: "\"Wrong OBS password\"", te: "\"Wrong OBS password\"" }, { en: "Copy the password again from Tools → WebSocket Server Settings → Show Connect Info.", te: "Tools → WebSocket Server Settings → Show Connect Info నుండి పాస్‌వర్డ్ మళ్ళీ కాపీ చేయండి." }],
    [{ en: "Black or grey picture", te: "నల్లని లేదా బూడిద చిత్రం" }, { en: "Use the Presentation scene (step 6). On a Mac, check the permissions in step 7 and reopen OBS.", te: "Presentation సీన్ వాడండి (6వ దశ). Mac లో 7వ దశలోని అనుమతులు చూసి OBS మళ్ళీ తెరవండి." }],
  ],
};


const UI = {
  help: { en: "Step-by-step help", te: "దశల వారీ సహాయం" },
  trouble: { en: "If something goes wrong", te: "ఏదైనా సమస్య వస్తే" },
  close: { en: "Close", te: "మూసివేయి" },
};

const LABEL = { en: "How to connect", te: "ఎలా కనెక్ట్ చేయాలి" };
const GUIDE_NAME: Record<Guide, string> = { obs: "OBS", youtube: "YouTube" };

export function HelpButton({ guide, className = "", dark = false, label = false }: { guide: Guide; className?: string; dark?: boolean; label?: boolean }) {
  const lang = useUILang();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-testid={`help-${guide}`} title={UI.help[lang]} aria-label={`${UI.help[lang]}: ${GUIDE_NAME[guide]}`}
        className={`inline-flex h-6 shrink-0 items-center justify-center gap-1 rounded-full text-xs font-medium ${label ? "px-2" : "w-6"} ${dark ? "text-slate-400 hover:bg-slate-800 hover:text-white" : label ? "text-gold-700 hover:bg-gold-50" : "text-stone-400 hover:bg-stone-100 hover:text-gold-700"} ${className}`}>
        <CircleHelp className="h-4 w-4" />{label && LABEL[lang]}
      </button>
      {open && <HelpDialog guide={guide} onClose={() => setOpen(false)} />}
    </>
  );
}

function HelpDialog({ guide, onClose }: { guide: Guide; onClose: () => void }) {
  const lang = useUILang();
  const can = useCan();
  const c = guide === "obs" ? OBS : can.admin ? YOUTUBE_ADMIN : YOUTUBE_TEAM;
  const fill = (x: L) => x[lang];
  useEffect(() => {
    // Capture phase: while the guide is open, keys (arrows, B, Esc…) must not reach the live console's shortcuts.
    const onKey = (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="help-title" data-testid="help-dialog" data-guide={guide}
        className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-t-2xl bg-surface text-left text-stone-900 shadow-xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-3 border-b border-stone-200 px-5 py-4">
          <h2 id="help-title" className="flex-1 text-lg font-semibold">{fill(c.title)}</h2>
          <button type="button" className="btn-ghost -mr-2 px-2" onClick={onClose} aria-label={UI.close[lang]} autoFocus><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-4 text-sm">
          <p className="text-stone-600">{fill(c.intro)}</p>
          <ol className="space-y-3">
            {c.steps.map((s, i) => (
              <li key={i} className="flex gap-3" data-testid="help-step">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-100 text-xs font-bold text-gold-800">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{fill(s.title)}</div>
                  {s.body && <p className="mt-0.5 break-words text-stone-600">{fill(s.body)}</p>}
                  {s.points && <ul className="mt-1 list-disc space-y-0.5 break-words pl-4 text-stone-600">{s.points.map((p, j) => <li key={j}>{fill(p)}</li>)}</ul>}
                </div>
              </li>
            ))}
          </ol>
          {c.trouble && (
            <div className="rounded-lg bg-stone-50 p-3 ring-1 ring-stone-200">
              <div className="mb-1.5 font-semibold">{UI.trouble[lang]}</div>
              <dl className="space-y-1.5">
                {c.trouble.map(([q, a], i) => <div key={i}><dt className="font-medium">{fill(q)}</dt><dd className="text-stone-600">{fill(a)}</dd></div>)}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
