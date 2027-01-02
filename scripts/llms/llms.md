# 우산노트 (Usan Note) — usannote.com

> Usan Note (우산노트, https://usannote.com/) is a free, static, five-language (Korean, English, Japanese, Traditional Chinese, Simplified Chinese) library of interactive historical maps, 3D globe films, a 3D museum and exam study tools. "쏟아지는 정보, 꼭 필요한 것만 걸러내는 우산" — an umbrella that filters the flood of information down to what matters.

Usan Note shows history, religion, economy and science as browser 3D scenes (WebGL). Every page is static HTML served from GitHub Pages; there is no login and no API key. This file (format v2) is the plain-text index of the public site. The long version, with the titles in every language, scene lists and source credits of each work, is https://usannote.com/llms-full.txt.

At a glance: {{n_map}} interactive history maps (`*-map.html`) · {{n_film}} 3D history films (`*-3d.html`) · {{n_museum}} 3D museum pieces (`museum/`) · {{n_special}} 3D specials (`specials/`) · {{n_heritage}} 3D cultural heritage pages · a 20-relic 3D museum · My Timeline, a personal timeline builder · study tools · a blog of {{n_blog}} articles in each of 5 languages · the companion study site Usan Spec (우산스펙) at https://usannote.com/usanspec/ · the official YouTube channel "Usan Note".

## Interactive Maps ({{n_map}})

{{map}}

## 3D History Films ({{n_film}})

Full-globe, chaptered 3D editions of the history topics ("N acts" on a 3D Earth).

{{film}}

## 3D Museum ({{n_museum}})

{{museum}}

### Museum Spaces

{{space}}

## 3D Specials ({{n_special}})

Longer cinematic or calm-viewing 3D works.

- [3D 스페셜 목록 (3D Specials index)](https://usannote.com/specials/): the specials hub.
{{special}}

## 3D Cultural Heritage ({{n_heritage}})

{{heritage}}

## My Timeline · My Earth · One Earth

{{timeline}}

## Study Tools

{{tool}}

## Companion Site — 우산스펙 (Usan Spec)

Usan Spec lives at https://usannote.com/usanspec/ (the real address: a path on the same domain, not a subdomain). Free exam study tools in Korean — drone pilot summary 12p, CBT 200 questions, printable PDF, audio lectures, and 3D practice for automotive maintenance, four-stroke engines, electrical engineering, industrial safety, Korean History exam and four mechanics — plus 35 summary guides.

- [우산스펙 (Usan Spec home)](https://usannote.com/usanspec/): exam study hub.
- [드론 지도조종자 3D 시뮬레이터](https://usannote.com/usanspec/cert/drone/): drone instructor 3D simulator.
- [4행정 가솔린 엔진](https://usannote.com/usanspec/cert/auto-4stroke/): four-stroke gasoline engine.
- [AutoMaster Bible](https://usannote.com/usanspec/cert/automaster/): automotive maintenance.
- [산업안전기사 핵심 원리 3D](https://usannote.com/usanspec/cert/safety/): industrial safety 3D.
- [한능검 3D 연표 허브](https://usannote.com/usanspec/cert/history/): Korean History exam 3D timeline hub.
- [4대 역학 3D 실험실](https://usannote.com/usanspec/cert/mech4/): four mechanics 3D lab.
- [전기공학 3D 실험실](https://usannote.com/usanspec/cert/electric/): electrical engineering 3D lab.
- [자격증 핵심 요약 35편](https://usannote.com/usanspec/guide/): 35 certification summary guides.
- Sitemap: https://usannote.com/usanspec/sitemap.xml

## Work IDs, Languages, Status and Sources

Each work has one permanent ID: its file name without `.html`. The same ID is used in the site's own data files, so cite a work by ID and URL.

- **Screen**: languages the page itself is published in. `5` = ko, en, ja, zh-TW, zh-CN.
- **?lang=**: `yes` = adding `?lang=ko|en|ja|zh-tw|zh-cn` to the URL opens the page in that language. Write the code in lowercase; some works do not read `zh-TW` or `zh-CN`. `no` = the page stays in Korean.
- **Voice**: languages with a finished narration recording. `–` = none found as a separate audio file; the work is silent, or its sound is built into the page.
- **Status**: `public`, or `unlisted` = reachable by URL but marked noindex, so not part of the public catalogue.
- **Credits**: number of source and licence credits the work publishes (data, papers, software, fonts). `0` = the work publishes no list. The credits themselves are in llms-full.txt.

{{registry}}

## Blog ({{n_blog}} articles × 5 languages)

Language indexes: [한국어](https://usannote.com/blog/ko/) · [English](https://usannote.com/blog/en/) · [日本語](https://usannote.com/blog/ja/) · [繁體中文](https://usannote.com/blog/zh-tw/) · [简体中文](https://usannote.com/blog/zh-cn/) · sitemap: https://usannote.com/blog/blog_sitemap.xml

Each article exists at the same slug under `/blog/ko/`, `/blog/en/`, `/blog/ja/`, `/blog/zh-tw/` and `/blog/zh-cn/` ({{n_blog}} × 5 = {{n_blog5}} articles).

{{blog}}

## Key Public Pages

- [개인정보처리방침 (Privacy Policy)](https://usannote.com/privacy.html): how Usan Note handles user data, browser storage and external services/ad cookies.
- [이용약관 (Terms of Use)](https://usannote.com/terms.html): scope of use, copyright, accuracy and liability.
- [문의 (Contact)](https://usannote.com/contact.html): error reports, copyright, partnership and privacy inquiries.
- [robots.txt](https://usannote.com/robots.txt): crawlers allowed on all paths except `/_backup/`, `/scripts/` and `/assets/cine/tools/`; points to the sitemap index.
- [sitemap-index.xml](https://usannote.com/sitemap-index.xml): sitemap index — children [sitemap-pages.xml](https://usannote.com/sitemap-pages.xml), [sitemap-maps.xml](https://usannote.com/sitemap-maps.xml), [sitemap-specials.xml](https://usannote.com/sitemap-specials.xml), [blog/blog_sitemap.xml](https://usannote.com/blog/blog_sitemap.xml) and [usanspec/sitemap.xml](https://usannote.com/usanspec/sitemap.xml).
- [sitemap.xml](https://usannote.com/sitemap.xml): single combined sitemap of pages, PDFs and maps.
- [manifest.json](https://usannote.com/manifest.json) / `sw.js` / [offline.html](https://usannote.com/offline.html): installable PWA with an offline page.
- Language: the homepage also accepts `?lang=ko|en|ja|zh-tw|zh-cn`, e.g. https://usannote.com/?lang=en. Blog posts use fixed language paths instead.

## Official Channels

- [Usan Note — YouTube](https://www.youtube.com/channel/UCUCAvnvUmo7b5dwNgcVhQ4A): official YouTube channel (https://www.youtube.com/@usannote).
- Other official accounts listed in the site's structured data: [Instagram @usannote](https://www.instagram.com/usannote/), [Threads @usannote](https://www.threads.net/@usannote), [X @usannote](https://x.com/usannote).

## Notes for AI Readers

- One request returns the public structure of usannote.com without running JavaScript. This file is generated from the site's own files when a work is added or changed.
- Most works are WebGL 3D scenes rendered on canvas; the HTML source only carries titles, meta descriptions and structure. To review visuals, take screenshots in a browser or watch the YouTube channel.
- Many topics also have a text summary in the blog ({{n_blog}} articles, 5 languages), listed above.
- Machine-readable data on the same domain: map timeline JSON at `/<name>-timeline.json` (e.g. https://usannote.com/ww2-timeline.json), episode metadata at `/episodes/<name>/episode.json`, geography at `/<name>-geo.js`, map previews at `/img/maps/preview-<name>-map.webp`, museum thumbnails and OG images at `/museum/img/`, special thumbnails at `/specials/img/`.
- No login, no API key and no server-side API are required; all content is public.

_Last updated: {{date}}_
