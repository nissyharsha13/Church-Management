# Choir material: sources, permissions and how to collect it

Gathered on **1 December 2026**, before building the choir module (roadmap item 2). This page covers where the songs come from and whether the church may show and stream them. It also explains how to collect them so they go into the app cleanly.

> This is practical guidance, not legal advice. Where it says "check", confirm with the rights holder or a lawyer before streaming.

---

## 1. The three sources the church chose

| Source | What it is | May we show it on the hall screen? | May we stream it on YouTube? |
|---|---|---|---|
| **Andhra Kraisthava Keerthanalu (AKK)** | The classic Telugu hymnal: about 600–900 songs, depending on the edition | **Old hymns: yes** (public domain, see §2). **Newer additions: check each one** | Same as the hall screen |
| **The church's own song sheets** | Songs typed or written by the church | Yes, for songs written by the church's own people. For other songs on the sheets, it depends on who wrote them | Same |
| **Public sources** | Websites, YouTube, other hymnals | **Only if the licence allows it.** Lyrics websites usually forbid copying | Usually needs a licence |

### What we found about AKK
- **There are several editions, and their contents differ.** We found:
  - a 694-page paperback;
  - a 2022 "Digital Song Book" (Volume 1, 674 pages);
  - an Amazon listing attributed to the Andhra Pradesh Council of Churches;
  - websites that list 626 or 773 hymns.
- **Song numbers may differ between editions.** The app will record the edition with each number.
- **No copyright notice was found online** for the hymnal as a whole. The collection is old, and many of its writers lived in the 1800s. One example is **Puroshottam Choudhary** (1803–1890), who wrote 80–130 Telugu hymns.
- **Digital copies seen:**
  - archive.org scans of old Telugu hymnbooks (1878, 1887);
  - a scan of a Bible Mission Press keerthanalu book;
  - a transliterated (English-letter) edition by Rev. Dr. Samuel Christopher Thiparala.
  - Old scans have poor text recognition for Telugu, so the words can't simply be copied out of them.
- **One website, andhra-kraistava-keerthanalu.vercel.app** (626 hymns with writer biographies), **couldn't be opened from the build environment**, so its terms are unknown. Don't copy from it unless it says copying is allowed.

---

## 2. When is a song free to use? (India)

- **Copyright in India lasts for the writer's life plus 60 years.** It runs until 60 years from the 1 January after the writer died.
  - **In 2026, words and tunes by writers who died in 1965 or earlier are public domain.**
  - Example: a writer who died in 1890 → public domain.
  - Example: a writer who died in 1980 → protected until the end of 2040.
- **Songs whose writer is unknown:** the 60 years count from first publication instead. Treat these as public domain only if they were published before 1966.
- **Three things that are separate from the words:**
  - **The tune.** Many AKK songs use Carnatic ragas or old tunes, which are free. A newly composed tune has its own composer and its own copyright.
  - **A new edition's changes.** New translations, rewritten verses or added stanzas can be new copyrighted work, even when the original hymn is old.
  - **Recordings.** A YouTube or CD recording belongs to whoever made it. Never play someone else's recording or backing track in the stream without permission.
- **Safest way to enter an old hymn:** type the words yourself from the printed book the church uses. Don't copy-paste from a website or an e-book.

### Modern Telugu and English worship songs
- Most songs written after about 1966 are protected. That includes nearly all popular Telugu worship songs and modern English songs.
- **Options:**
  - **Written permission from the writer or publisher.** Many Telugu songwriters and ministries give this freely when asked. Keep the email or WhatsApp message.
  - **CCLI** covers mainly English songs from its catalogue.
    - The **Church Copyright Licence** covers showing them on screen.
    - The **Streaming Licence** covers YouTube and Facebook, and needs the Church Copyright Licence first.
    - **We could not confirm that CCLI sells licences in India.** It runs an Asia-Pacific office; ask it directly before relying on it.
- If none of these apply, **sing it, but don't put the words on the stream.**

---

## 3. Recommended way to collect the songs

| Step | What | Who | Why first |
|---|---|---|---|
| **1** | **The 20 songs sung most often**, from any source: a short list with the book and number | Choir leader | Covers most Sundays from day one |
| **2** | **The church's own song sheets.** Photos or scans, plus who wrote each song | Choir leader / office | The church owns them; easy permission |
| **3** | **Old AKK hymns.** Typed from the church's copy, with the writer's name and year of death | Volunteer typist + one checker | Free to use; the core of the library |
| **4** | **Modern Telugu songs the church sings.** One permission message per writer or ministry | Pastor / office | Needed before streaming them |
| **5** | **English hymns.** Classic public-domain hymns from Hymnary.org or the church's English hymnbook | Anyone | Easy to find with clear public-domain status |
| **6** | **Existing song files.** If anyone already uses OpenLP, EasyWorship, ProPresenter or PowerPoint for lyrics, export them | Media team | The app will import OpenLyrics and plain text |

**Two people per song:** one types it and another checks it against the book. Telugu spelling mistakes on a big screen are very visible.

---

## 4. Song sheet template

Fill one block per song (the values below are placeholders), in a Google Doc, Word file or plain text file. The app's importer will read exactly this layout. Lines starting with a label are details; `[ ]` lines start a section.

```text
Title (Telugu): (title in Telugu script)
Title (English): (title in English letters or translation)
Book: AKK, <publisher> <year> edition, no. <number>
Writer: <name> (died <year>)
Tune / raga: <raga, tala, or tune name>
Licence: Public domain
Key: G      Tempo: 80
Tags: worship, praise
Typed by: ____    Checked by: ____

[Pallavi]
(the refrain, one line per screen line)

[Anupallavi]
(if the song has one)

[Charanam 1]
(first stanza)

[Charanam 2]
(second stanza)
```

**Notes on the template**
- **Sections:**
  - Telugu songs use **Pallavi** (refrain), **Anupallavi** and **Charanam** (stanza).
  - English songs use **Verse 1**, **Chorus** and **Bridge**.
  - The app shows the Pallavi again after each Charanam automatically, so type it only once.
- **One line per screen line.** Break lines where the singers breathe; that is what karaoke view highlights.
- **Licence** is one of:
  - `Public domain`;
  - `Own song (writer: …)`;
  - `Permission from … on <date>`;
  - `CCLI song no. …`;
  - `Unknown`. Unknown songs can be shown in the hall but not on the stream.
- **Transliteration** (Telugu in English letters) is optional. If you add it, put it under the song with a `[Transliteration]` line, using the same sections.

### Tracking sheet (one row per song)
A spreadsheet with these columns keeps the work organised:

`No.` · `Title (Telugu)` · `Title (English)` · `First line` · `Book & number` · `Writer` · `Writer's year of death` · `Licence` · `Typed by` · `Checked by` · `In the app` · `Timed for karaoke`

---

## 5. What the app will do with this (planned, roadmap item 2)
- **Store each song with its source and licence,** and show the writer's name as a small credit on screen.
- **Warn before streaming** a song whose licence is `Unknown`, and hide its words from the stream if the media person chooses.
- **Import** OpenLyrics files (used by OpenLP) and the plain-text template above, and keep the edition with each song number.
- **Search** in Telugu, English letters and English.

---

## 6. Still to find out
- [ ] **Which AKK edition the church uses:** publisher, year and photo of the title page. Song numbers depend on it.
- [ ] **The top 20 songs:** book and number, or the title.
- [ ] **2–3 sample song sheets,** as photos, to check the template fits.
- [ ] **How lyrics are shown today:** PowerPoint, OpenLP or printed sheets? Existing files can be imported.
- [ ] **CCLI in India:** ask CCLI Asia-Pacific whether an Indian church can buy the church and streaming licences. Only needed for English songs.
- [ ] **Modern Telugu songs:** the list of writers and ministries to ask for permission.

---

## Sources
- Amazon listing of Andhra Kraisthava Keerthanalu: https://www.amazon.in/Andhra-Christian-Hymnal-Chraisthava-Keerthanalu/dp/B01LWRMSU8
- Telugu keerthanalu scan (archive.org): https://archive.org/details/telugu-christhva-keerthanalu-
- Bibliography of early Telugu hymnbooks (archive.org): https://archive.org/download/blicpr00daws/blicpr00daws.pdf
- Hymn list: https://christiansongz.com/andhra-kraisthava-keerthanalu/
- Transliterated edition: https://www.uecf.net/books.htm
- Puroshottam Choudhary: https://en.wikipedia.org/wiki/Puroshottam_Choudhary
- Copyright Act 1957, term of copyright: https://copyright.gov.in/Copyright_Act_1957/chapter_v.html
- India copyright summary (Wikimedia Commons): https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/India
- CCLI: https://en.wikipedia.org/wiki/Christian_Copyright_Licensing_International
- Streaming licences explained: https://www.eauk.org/news-and-views/licensing-explained-for-streaming-worship-songs
- OpenLP songs and imports: https://manual.openlp.org/songs.html
- OpenLyrics format: https://openlyrics.org
