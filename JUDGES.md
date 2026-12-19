# Dirtna | ديرتنا: proof for the judges

Everything the judges need in one place: what works, how it works, how to run it, what is new, and what is real.
Track 1 (Environment) · Team Nakhla · Version 17.1 (19 Dec 2026)

## 1. Try it in 2 minutes
**Live app:** https://yasminbudaham.github.io/dirtna-showcase/ (any phone or laptop, no install, English and Arabic)
**Demo video:** https://yasminbudaham.github.io/dirtna-showcase/docs/videos.html?only=demo
**Pitch deck:** https://yasminbudaham.github.io/dirtna-showcase/docs/deck.html (English and Arabic)
**Phone view on a laptop:** https://yasminbudaham.github.io/dirtna-showcase/docs/phone.html

| Try this | How | What you should see |
|---|---|---|
| Report as a visitor (no account) | Open the app, tap **Report** (or Scan), choose a type, add a photo, send | A **DR-** number straight away |
| Track a report | Tap **Track**, type one of the numbers below | The steps: received, checked, team on the way, cleared |
| Admin | Sign in **admin / Admin@2026**, choose Admin | Control room: check reports, send them to a team, approve accounts, Data reports |
| Field team | Sign in **team / Team@2026** | My tasks: on my way, then cleared with an after photo |
| Partner (view only) | Sign in **partner / Partner@2026** | Map and numbers, Data reports (download the Excel reports) |
| Registered visitor | Sign in **yasmin / Yasmin@2026** | My reports and the Footprint Pass with place stamps |

**Report numbers to try in Track** (sample data, always there):

| Type this | You will see |
|---|---|
| `1004` | Report received, waiting for the admin to check |
| `1003` | Checked by the admin, sent to a team |
| `1002` | The team is on the way |
| `1001` | Cleared, with the box "Is it really clean now?" for the visitor |
| `1006` | Cleared, and the visitor confirmed it is really clean |
| `12` or `10045` or `9999` | A clear message: too short, too long, or not found |

All accounts: [docs/TRY_THE_DEMO.md](docs/TRY_THE_DEMO.md)

## 2. What is real and what is sample
| Part | Live or sample |
|---|---|
| The app, its pages, sign-in, reporting, tracking, team flow, confirm or reopen | **Live and working** on GitHub Pages |
| Shared database | **Live** (Supabase, free plan) since 15 Dec 2026: a report sent on one phone reaches the team within about 20 seconds |
| Reports, places, accounts and teams in the demo | **Sample (test) data**, labelled in the app. Photos marked AI are AI pictures |
| QR signs | **Real, printable** ([docs/QR_Signs_Dirtna.pdf](docs/QR_Signs_Dirtna.pdf)); not yet placed at a real beach (pilot plan) |
| Testers | **Real people** (3 testers, 15 to 17 Dec), logged by code in [docs/evidence-log.csv](docs/evidence-log.csv); see [MILESTONE3.md](MILESTONE3.md) |
| Partnership | **None claimed.** No local entity has signed or confirmed working with us yet |
| Phone notifications, municipality connection | **Planned**, not built ([docs/PHASE2_MESSAGES.md](docs/PHASE2_MESSAGES.md), pilot plan in the README) |

## 3. How it works
![How a report moves](docs/dirtna-flow.png)

**Data flow:** visitor phone → report (type, place, photos, time) → shared database (`items` table) → admin checks it and sends it to the right team (injured animals go to wildlife as urgent) → field team marks it *on the way*, then *cleared* with an after photo → the visitor confirms it is really clean, or reopens it with a new photo.

**Data structure (prototype):** one Supabase table, `items`. Each row is one record (a report, an account or a place) with its details as JSON. A report keeps: `code` (DR-1004), `type`, `place`, `photos`, `status`, `history` (who changed what and when), `team`, `reporter` (only for signed-in visitors), `confirmed` and `reopened`. The full table design for the pilot: [docs/DATABASE_PLAN.md](docs/DATABASE_PLAN.md). 

**Flows by type of user** (what each user can see and do):
- [Visitor (guest, no account)](docs/flows/visitor.md)
- [Registered visitor](docs/flows/registered-visitor.md)
- [Field team member](docs/flows/field-team.md)
- [Admin](docs/flows/admin.md)
- [Partner organisation (view only)](docs/flows/partner.md)

## 4. Technical notes
- Plain HTML, CSS and JavaScript. **No build step.** Main files: `index.html`, `app.js` (all pages), `data.js` (places, types, teams, demo accounts), `map.js` (maps), `cloud.js` (shared database sync), `sw.js` (works offline after the first visit).
- **Run it:** open the live link, or download the repository and open `index.html` (or use VS Code Live Server). Without `config.js` keys it runs on the device only. Database setup: [docs/DATABASE_SETUP.md](docs/DATABASE_SETUP.md).
- **Sync:** `cloud.js` sends a change about 1 second after saving and checks for new records every 20 seconds. Each device keeps a copy, so the app opens offline.
- **Privacy:** passwords are scrambled (SHA-256) before saving; photos are made smaller on the phone; reports never include visitor names or mobiles in the Data reports. More: [docs/PRIVACY.md](docs/PRIVACY.md) and [docs/TECHNICAL.md](docs/TECHNICAL.md).

## 5. What is new, and where to see it
| What is new | See it in the app | See it in the code |
|---|---|---|
| The report starts **at the place**: a fixed QR sign fills in the place, so any visitor reports in under a minute with no app, no UAE PASS, no account | Scan a sign from [docs/QR_Signs_Dirtna.pdf](docs/QR_Signs_Dirtna.pdf), or tap Report | `app.js`: `scanSign()`, `scanDone()` |
| The visitor **closes the loop**: confirms it is really clean, or reopens it with a photo | Track `1004`, then open a cleared report | `app.js`: `cleanBox()`, `confirmClean()`, `reopenAsk()`, `reopenSend()` |
| **Footprint Pass**: a place stamp each time a report is cleared, to keep visitors reporting | Sign in as yasmin → Footprint Pass | `app.js`: `guardStamps()` |
| **Data reports**: every case turned into an Excel report, with no personal data | Sign in as admin → Data reports | `app.js`: `drExcel()`, `xlsx()` (Excel made in the browser, no library) |

How it differs from TAMM, the DMT WhatsApp service and 800555: README section [How Dirtna fits with what already exists](README.md#how-dirtna-fits-with-what-already-exists).

## 6. History of the work
The work was built step by step from 5 Dec to 19 Dec 2026: every version is listed in [docs/CHANGES.md](docs/CHANGES.md), and the commit history of this repository shows each upload.
