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
type Guide = "youtube" | "obs" | "google";
type L = { en: string; te: string };
interface Step { title: L; body?: L; points?: L[] }
/** A trouble entry: the message people see, what to do, and optionally a guide that shows the steps. */
type Trouble = [L, L] | [L, L, Guide];
interface Content { title: L; intro: L; steps: Step[]; trouble?: Trouble[] }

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
    [{ en: "\"Not available yet\"", te: "\"Not available yet\"" }, { en: "The one-time Google setup (which lets the app talk to YouTube) hasn't been done yet. It takes about 15 minutes.", te: "యాప్ YouTube తో మాట్లాడటానికి కావలసిన ఒక్కసారి Google సెటప్ ఇంకా పూర్తి కాలేదు. సుమారు 15 నిమిషాలు పడుతుంది." }, "google"],
    [{ en: "\"YouTube sign-in expired\"", te: "\"YouTube sign-in expired\"" }, { en: "Disconnect, then Connect YouTube again. If it keeps happening every 7 days, the Google app is still in \"Testing\": publish it (last step of the Google setup).", te: "Disconnect చేసి మళ్ళీ Connect YouTube నొక్కండి. ప్రతి 7 రోజులకు ఇలా జరుగుతుంటే, Google యాప్ ఇంకా \"Testing\" లో ఉంది: దాన్ని Publish చేయండి (Google సెటప్ చివరి దశ)." }, "google"],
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
    [{ en: "\"Not available yet\"", te: "\"Not available yet\"" }, { en: "The app's one-time Google setup for YouTube hasn't been done. Ask your Admin; it takes them about 15 minutes.", te: "YouTube కోసం యాప్ యొక్క ఒక్కసారి Google సెటప్ ఇంకా పూర్తి కాలేదు. మీ Admin ని అడగండి; వారికి సుమారు 15 నిమిషాలు పడుతుంది." }],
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

const GOOGLE: Content = {
  title: { en: "One-time Google setup for YouTube", te: "YouTube కోసం ఒక్కసారి Google సెటప్" },
  intro: {
    en: "This lets the app create and run live broadcasts on the church channel. The Admin does it once, in about 15 minutes, on a computer, signed in to Google with the account that owns or manages the church YouTube channel. Afterwards, connect the channel in Settings → Live streaming.",
    te: "దీనివల్ల యాప్ చర్చి ఛానెల్‌లో లైవ్ ప్రసారాలు సృష్టించి నడపగలదు. చర్చి YouTube ఛానెల్‌ను కలిగి ఉన్న లేదా నిర్వహించే Google అకౌంట్‌తో, కంప్యూటర్‌లో, Admin దీన్ని ఒక్కసారి (సుమారు 15 నిమిషాలు) చేస్తారు. తర్వాత Settings → Live streaming లో ఛానెల్‌ను కనెక్ట్ చేయండి.",
  },
  steps: [
    {
      title: { en: "Create a Google Cloud project", te: "Google Cloud ప్రాజెక్ట్ సృష్టించండి" },
      body: { en: "Open console.cloud.google.com → project menu (top left) → New project → name it \"Divine Church App\" → Create, and select it.", te: "console.cloud.google.com తెరవండి → పైన ఎడమవైపు ప్రాజెక్ట్ మెనూ → New project → పేరు \"Divine Church App\" → Create, తర్వాత దాన్ని ఎంచుకోండి." },
    },
    {
      title: { en: "Turn on the YouTube API", te: "YouTube API ఆన్ చేయండి" },
      body: { en: "APIs & Services → Library → search \"YouTube Data API v3\" → Enable.", te: "APIs & Services → Library → \"YouTube Data API v3\" వెతకండి → Enable." },
    },
    {
      title: { en: "Fill in the consent screen", te: "Consent screen వివరాలు నింపండి" },
      points: [
        { en: "APIs & Services → OAuth consent screen (also called \"Google Auth Platform\") → User type External → Create.", te: "APIs & Services → OAuth consent screen (\"Google Auth Platform\" అని కూడా ఉంటుంది) → User type External → Create." },
        { en: "Branding: app name \"Divine Church\"; your email as support and developer contact; home page {origin}; privacy policy {origin}/privacy; terms {origin}/terms; authorised domain {host}.", te: "Branding: యాప్ పేరు \"Divine Church\"; support మరియు developer contact గా మీ ఈమెయిల్; home page {origin}; privacy policy {origin}/privacy; terms {origin}/terms; authorised domain {host}." },
        { en: "Leave the logo empty: a logo makes Google review the app, which takes weeks.", te: "లోగో ఖాళీగా ఉంచండి: లోగో పెడితే Google సమీక్ష చేస్తుంది, దానికి వారాలు పడుతుంది." },
        { en: "Scopes / Data access → Add → https://www.googleapis.com/auth/youtube → Save.", te: "Scopes / Data access → Add → https://www.googleapis.com/auth/youtube → Save." },
      ],
    },
    {
      title: { en: "Create the sign-in key (OAuth client)", te: "సైన్-ఇన్ కీ (OAuth client) సృష్టించండి" },
      points: [
        { en: "APIs & Services → Credentials → Create credentials → OAuth client ID → Application type: Web application.", te: "APIs & Services → Credentials → Create credentials → OAuth client ID → Application type: Web application." },
        { en: "Authorised redirect URI: {origin}/api/youtube/callback", te: "Authorised redirect URI: {origin}/api/youtube/callback" },
        { en: "Create → copy the Client ID and the Client secret (keep the secret private; don't send it by chat or email).", te: "Create → Client ID మరియు Client secret కాపీ చేయండి (secret ను రహస్యంగా ఉంచండి; చాట్ లేదా ఈమెయిల్‌లో పంపవద్దు)." },
      ],
    },
    {
      title: { en: "Give the keys to the app (Vercel)", te: "కీలను యాప్‌కి ఇవ్వండి (Vercel)" },
      points: [
        { en: "vercel.com → project church-management → Settings → Environment Variables.", te: "vercel.com → church-management ప్రాజెక్ట్ → Settings → Environment Variables." },
        { en: "Add GOOGLE_CLIENT_ID = the Client ID, and GOOGLE_CLIENT_SECRET = the Client secret (Environment: Production; tick Sensitive).", te: "GOOGLE_CLIENT_ID = Client ID, GOOGLE_CLIENT_SECRET = Client secret జోడించండి (Environment: Production; Sensitive టిక్ చేయండి)." },
        { en: "Deployments → ⋯ next to the latest → Redeploy, and wait until it's Ready.", te: "Deployments → తాజా దాని పక్కన ⋯ → Redeploy, Ready అయ్యే వరకు వేచి ఉండండి." },
      ],
    },
    {
      title: { en: "Publish the Google app", te: "Google యాప్‌ను Publish చేయండి" },
      body: {
        en: "Back on the consent screen (Audience): Publish app → In production. While it's in Testing, Google disconnects YouTube every 7 days. When you connect, Google may warn \"Google hasn't verified this app\": choose Advanced → Go to Divine Church. That's expected for the church's own app.",
        te: "Consent screen (Audience) కి తిరిగి వెళ్లి: Publish app → In production. Testing లో ఉన్నంతకాలం Google ప్రతి 7 రోజులకు YouTube ను డిస్‌కనెక్ట్ చేస్తుంది. కనెక్ట్ చేసేటప్పుడు \"Google hasn't verified this app\" అని రావచ్చు: Advanced → Go to Divine Church ఎంచుకోండి. చర్చి సొంత యాప్‌కి ఇది సాధారణమే.",
      },
    },
    {
      title: { en: "Connect the channel", te: "ఛానెల్‌ను కనెక్ట్ చేయండి" },
      body: { en: "Reload this app → Settings → Live streaming → Connect YouTube, and follow \"How to connect\" there.", te: "ఈ యాప్‌ను రీలోడ్ చేయండి → Settings → Live streaming → Connect YouTube, అక్కడ \"ఎలా కనెక్ట్ చేయాలి\" లోని దశలు పాటించండి." },
    },
  ],
  trouble: [
    [{ en: "Google says \"redirect_uri_mismatch\"", te: "Google \"redirect_uri_mismatch\" అని చెబితే" }, { en: "The redirect URI in step 4 must be exactly {origin}/api/youtube/callback (no extra slash or space). Fix it under Credentials → your client, wait a minute, try again.", te: "4వ దశలోని redirect URI సరిగ్గా {origin}/api/youtube/callback అయి ఉండాలి (అదనపు / లేదా ఖాళీ లేకుండా). Credentials → మీ client లో సరిచేసి, ఒక నిమిషం ఆగి మళ్ళీ ప్రయత్నించండి." }],
    [{ en: "Still \"Not available yet\"", te: "ఇంకా \"Not available yet\" అని ఉంటే" }, { en: "Check both keys are in Vercel for Production with exactly these names, then redeploy again and reload the app.", te: "రెండు కీలు Vercel లో Production కోసం సరిగ్గా ఈ పేర్లతో ఉన్నాయో చూసి, మళ్ళీ Redeploy చేసి యాప్‌ను రీలోడ్ చేయండి." }],
    [{ en: "\"Access blocked\" / \"app is being tested\"", te: "\"Access blocked\" / \"app is being tested\"" }, { en: "Publish the app (step 6), or add your Google account under Audience → Test users.", te: "యాప్‌ను Publish చేయండి (6వ దశ), లేదా Audience → Test users లో మీ Google అకౌంట్ జోడించండి." }],
  ],
};

const UI = {
  help: { en: "Step-by-step help", te: "దశల వారీ సహాయం" },
  trouble: { en: "If something goes wrong", te: "ఏదైనా సమస్య వస్తే" },
  close: { en: "Close", te: "మూసివేయి" },
  showSteps: { en: "Show the steps", te: "దశలు చూపించు" },
  back: { en: "Back", te: "వెనక్కి" },
};

const LABEL = { en: "How to connect", te: "ఎలా కనెక్ట్ చేయాలి" };
const SETUP_LABEL = { en: "How to set it up", te: "ఎలా సెటప్ చేయాలి" };
const GUIDE_NAME: Record<Guide, string> = { obs: "OBS", youtube: "YouTube", google: "Google setup" };

export function HelpButton({ guide, className = "", dark = false, label = false }: { guide: Guide; className?: string; dark?: boolean; label?: boolean }) {
  const lang = useUILang();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-testid={`help-${guide}`} title={UI.help[lang]} aria-label={`${UI.help[lang]}: ${GUIDE_NAME[guide]}`}
        className={`inline-flex h-6 shrink-0 items-center justify-center gap-1 rounded-full text-xs font-medium ${label ? "px-2" : "w-6"} ${dark ? "text-slate-400 hover:bg-slate-800 hover:text-white" : label ? "text-gold-700 hover:bg-gold-50" : "text-stone-400 hover:bg-stone-100 hover:text-gold-700"} ${className}`}>
        <CircleHelp className="h-4 w-4" />{label && (guide === "google" ? SETUP_LABEL : LABEL)[lang]}
      </button>
      {open && <HelpDialog guide={guide} onClose={() => setOpen(false)} />}
    </>
  );
}

function HelpDialog({ guide: first, onClose }: { guide: Guide; onClose: () => void }) {
  const lang = useUILang();
  const can = useCan();
  // A trouble entry can open another guide (e.g. YouTube → Google setup) inside the same popup; Back returns.
  const [stack, setStack] = useState<Guide[]>([first]);
  const guide = stack[stack.length - 1];
  const c = guide === "obs" ? OBS : guide === "google" ? GOOGLE : can.admin ? YOUTUBE_ADMIN : YOUTUBE_TEAM;
  // This app's own address, so the steps show the exact links to paste (works for any deployment).
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const fill = (x: L) => x[lang].replaceAll("{origin}", origin).replaceAll("{host}", origin.replace(/^https?:\/\//, ""));
  useEffect(() => {
    // Capture phase: while the guide is open, keys (arrows, B, Esc…) must not reach the live console's shortcuts.
    const onKey = (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="help-title" data-testid="help-dialog" data-guide={guide} key={guide}
        className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-t-2xl bg-surface text-left text-stone-900 shadow-xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-3 border-b border-stone-200 px-5 py-4">
          {stack.length > 1 && <button type="button" className="btn-ghost -ml-2 px-2 text-sm" onClick={() => setStack(stack.slice(0, -1))} data-testid="help-back">{UI.back[lang]}</button>}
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
                {c.trouble.map(([q, a, link], i) => (
                  <div key={i}>
                    <dt className="font-medium">{fill(q)}</dt>
                    <dd className="text-stone-600">
                      {fill(a)}
                      {link && <> <button type="button" className="font-medium text-gold-700 underline" onClick={() => setStack([...stack, link])} data-testid={`help-open-${link}`}>{UI.showSteps[lang]}</button></>}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
