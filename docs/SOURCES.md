# Sources | المصادر

Every outside fact used in Dirtna's proposal, README and pitch, with its link. Checked 17 December 2026.

## In numbers | بالأرقام
The numbers in the README and the pitch deck come from these sources:

| Source | What it supports | Used in |
|---|---|---|
| [Oxford Business Group: Abu Dhabi 2017, Al Dhafra](https://oxfordbusinessgroup.com/reports/uae-abu-dhabi/2017-report/al-dhafra) and [DMT: Plan Al Dhafra](https://pages.dmt.gov.ae/en/Urban-Planning/Plan-Al-Dhafra) (the DMT page can be slow or move) | Al Dhafra is about 60% of Abu Dhabi's land, 35,250 km² (other sources give other figures, so we say "about 60%, according to DMT") | README "At a glance" and "In numbers", pitch deck slide 2, final post |
| [Abu Dhabi Media Office: Liwa International Festival 2026 highlights](https://www.mediaoffice.abudhabi/en/arts-culture/liwa-international-festival-2026-liwa-2026-highlights-al-dhafra-region-as-leading-winter-tourism-destination-in-abu-dhabi/) | 700,000+ visitors in 23 days (12 Dec 2025 to 3 Jan 2026) | README "In numbers", pitch deck slide 2 |

## Existing government reporting services (how Dirtna fits)
| Source | What it supports |
|---|---|
| [Emirates 24/7: Abu Dhabi Snap and Report 2026 (TAMM)](https://www.emirates247.com/uae-guide/abu-dhabi-snap-and-report-2026-how-to-report-potholes-broken-streetlights-and-parking-issues-via-tamm/6313) | TAMM's AI reads a photo, identifies the issue and routes it to the right authority; sign-in with UAE PASS |
| [Gulf News: AI assistant for 800 government services in Abu Dhabi](https://gulfnews.com/uae/ai-assistant-launched-for-800-government-services-in-abu-dhabi-1.104414076) | TAMM detects the problem and location from a photo; a new photo is sent to the user after action |
| [Gulf News: how to report community concerns in Abu Dhabi](https://gulfnews.com/living-in-uae/ask-us/heres-how-you-can-report-community-concerns-in-abu-dhabi-online-within-minutes-1.1670423873997) | "Take a photo and report" steps in the TAMM app |
| [DMT: WhatsApp reporting service](https://www.dmt.gov.ae/en/adm/Media-Centre/News/09Aug2021) | Report environmental pollution with photos and location and track it; covers Al Dhafra |
| [Yalla Abu Dhabi: EAD Environmental Eyes and SAHIM](https://yallaabudhabi.ae/?p=177970) | SAHIM (Sahim) is EAD's reporting app for its trained Environmental Eyes volunteers |
| [DMT: Abu Dhabi Government Contact Centre 800555](https://dmt.gov.ae/en/adm/Media-Centre/News/30Jul2026) | Phone and TAMM channels for cleanliness issues |
| [Abu Dhabi Media Office: Al Dhafra Region Municipality AI road sweeper](https://www.mediaoffice.abudhabi/en/transport/al-dhafra-region-municipality-utilises-ai-to-support-public-cleanliness-operations/) | The municipality already uses technology for cleanliness |

## First idea research (coastal pollution, 1 Dec)
These shaped the first idea before it was narrowed to QR signs.
- [EAD: Dugong](https://ead.gov.ae/en/Discover-Our-Biodiversity/Mammals/Dugong)
- [Khaleej Times: UAE oil spill, what happens after beaches are cleaned](https://www.khaleejtimes.com/uae/uae-oil-spill-what-happens-after-beaches-cleaned)
- [The National: report illegal marine activity to 800-555](https://www.thenationalnews.com/uae/environment/saadiyat-beaches-reopen-two-weeks-after-oil-spill-1.281723)
- [EMSA: CleanSeaNet Service](https://www.emsa.europa.eu/component/flexicontent/weblink/21/4502/5.html)
- [NOAA: Marine Debris Tracker logs 2 million items](https://blog.marinedebris.noaa.gov/node/301)
- [Ocean Conservancy: Clean Swell FAQ](https://oceanconservancy.org/clean-swell-faq/)
- [Abu Dhabi Media Office: EAD and ADNOC marine water quality data](https://www.mediaoffice.abudhabi/en/environment/environment-agency-abu-dhabi-partners-with-adnoc-to-enhance-environmental-coastal-conservation-across-the-emirate)
- [Khaleej Times: Dubai Police drones and satellite tech for marine pollution](https://www.khaleejtimes.com/dubai-police-drones-marine-pollution-oil-spills-response-satellite-tech)

## Hackathon
- [Tatweer Hackathon](https://tatweerhackathon.com)

## Software
- QR codes: `vendor/qrcode.js` by Kazuhiko Arase (MIT licence)
- QR scanner inside the app: `vendor/jsQR.js` (jsQR 1.4.0 by Cosmo Wolfe, Apache-2.0, licence in `vendor/jsQR-LICENSE.txt`). Used only on phones and tablets when the browser has no built-in QR detector
- Street map tiles: Esri World Street Map (© Esri, HERE, Garmin, © OpenStreetMap contributors)
- Map: Leaflet 1.9 (BSD-2-Clause), `vendor/leaflet/`, https://leafletjs.com
- Satellite tiles: Esri World Imagery (© Esri, Maxar, Earthstar Geographics)

## AI tools used
| AI tool | What it was used for | How it was checked |
|---|---|---|
| Claude (Anthropic), https://claude.ai | Help with code, texts in English and Arabic, tests, documents, research and the demo videos | Every result was read, tried and approved by Yasmin before upload |
| ChatGPT (images) and Canva | The logo and icons (made for this project), and the example report photos used in tests (marked as AI pictures) | Labelled; no real people, faces or car plates |

## Tools and services used to build it
| What | Used for | Link |
|---|---|---|
| GitHub and GitHub Pages | Code and the free live website | https://pages.github.com |
| Supabase (free plan) | Shared database from Version 7 (switched on in `config.js`) | https://supabase.com/docs/guides/api |
| PostgREST | How the app reads and writes the database with plain web requests | https://docs.postgrest.org |
| Fonts: El Messiri and Tajawal (SIL Open Font Licence), Times New Roman | Arabic headings and text; English text | https://fonts.google.com/specimen/El+Messiri · https://fonts.google.com/specimen/Tajawal |
| Web App Manifest and service worker | Add to Home Screen and offline use | https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps |
| BarcodeDetector (browser QR reader) | Scanning the QR sign (jsQR when the browser has no reader) with the camera | https://developer.mozilla.org/en-US/docs/Web/API/BarcodeDetector |
| Playwright with Chrome | Automatic tests, screenshots and the demo videos | https://playwright.dev |
| FFmpeg | Making the demo and how-to videos | https://ffmpeg.org |
| LibreOffice and the docx library | Proposal and guide documents (Word and PDF) | https://www.libreoffice.org · https://docx.js.org |
| Claude (Anthropic) | AI help with code, texts, tests and documents; every result checked by Yasmin | https://claude.ai |
| ChatGPT (images) and Canva | The logo and icons (made for this project) | - |

- Report messages phase 2 idea: [PHASE2_MESSAGES.md](PHASE2_MESSAGES.md)
