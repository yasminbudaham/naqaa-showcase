# Dirtna database plan | خطة قاعدة البيانات

> **Status (16 Dec 2026):** the shared Supabase database has been **on since 15 Dec 2026**, built the simple way for the prototype (see the table below and [DATABASE_SETUP.md](DATABASE_SETUP.md)). The tables further down are the **target design for the pilot** (phase 2), with Supabase sign-in and photo storage.

## The prototype today, and this plan
| | Prototype today (since 15 Dec) | This plan (pilot, phase 2) |
|---|---|---|
| Tables | **One table, `items`**: each record (one report, one account or one place) is one row, its details kept as JSON | Separate tables, as listed below |
| Accounts and passwords | The app's own accounts; passwords scrambled with SHA-256 before saving | Supabase sign-in (mobile, Google later); no passwords in the tables |
| Photos | Made smaller on the phone and saved inside the record | Supabase Storage (a private bucket) |
| Who can read | Anyone with the app link can read the **test** data, so testers use fake details only | Each person reads only what the security rules below allow |
| Sync | `cloud.js` sends changes about 1 second after saving and checks for new ones every 20 seconds | The same, or live updates |
| Added since this plan was written | Scan or snap, Send to my email, "Is it really clean?" (confirmed and reopened, with reopen photos), Footprint Pass stamps (worked out from each visitor's reports, no table), feedback form | To be added as tables in phase 2 |

Before 15 Dec the demo saved everything in the browser of each device. The plan was one shared online database (Supabase, free plan), so a report sent on a visitor's phone reaches the admin's laptop and the team's phone at once.

**Can it change later?** Yes. New columns and new tables can be added at any time without losing data. Renaming or deleting a column needs a small change in the app too, so the plan below already includes the fields the app will need soon.

## The big picture
```
Visitor phone ──report + photo──▶  reports  ──▶ Admin laptop (check, send to team)
                                     │
                                     ├──▶ Field team phone (on my way, cleared + after photo)
                                     ├──▶ Partner (view only: map and numbers)
                                     └──▶ Visitor (track with the reference number)
```

## Tables
### 1. `profiles` (one row per account)
| Field | Type | Example | Notes |
|---|---|---|---|
| id | uuid | from Supabase sign-in | Same id as the sign-in account |
| kind | text | visitor / team / admin / partner | What they chose in "I am a" |
| full_name | text | Mariam Al Mansoori | |
| username | text, unique | mariam | |
| mobile | text | 05x xxx xxxx | Optional for visitors |
| team_id | text | municipality / wildlife | Field team members only |
| organisation | text | Al Dhafra Region Municipality | Admins and partners |
| position | text | Supervisor | Admins and partners |
| status | text | pending / active / stopped | Staff and partners start as pending |
| wants | text | team | What they asked to join as |
| approved_by | uuid | admin's id | Who approved them |
| created_at | timestamp | | |

Passwords are **not** in this table. Supabase keeps them safely in its own sign-in system.

### 2. `places` (one row per QR sign)
| Field | Type | Example |
|---|---|---|
| id | text | moreeb |
| name_en, name_ar | text | Moreeb dune camp, Liwa · مخيم تل مرعب |
| kind | text | beach / camp |
| lat, lng | number | 22.987, 54.226 |
| active | boolean | true |

### 3. `teams`
| Field | Type | Example |
|---|---|---|
| id | text | municipality / wildlife |
| name_en, name_ar | text | Al Dhafra Municipality crew |
| handles | text list | rubbish, fire / animal |

### 4. `reports` (the heart of Dirtna)
| Field | Type | Example | Who writes it |
|---|---|---|---|
| code | text, unique | DR-1005 | The database, automatically |
| place_id | text | moreeb | Visitor (from the QR sign) |
| type | text | rubbish / fire / animal / other | Visitor |
| note | text, up to 500 letters | still burning | Visitor |
| photo_path | text | reports/DR-1005/before.jpg | Visitor (the photo goes to Storage) |
| phone | text | optional | Visitor |
| reporter_id | uuid or empty | | Filled only for registered visitors |
| urgent | boolean | true for fire and animal | The app |
| team_id | text | municipality | Admin |
| status | text | received / checked / onway / cleared / rejected | Admin and team |
| after_photo_path | text | reports/DR-1005/after.jpg | Team |
| created_at, updated_at | timestamp | | Automatically |

### 5. `report_history` (every step, with time and person)
| Field | Type | Example |
|---|---|---|
| report_code | text | DR-1005 |
| status | text | checked |
| by_id | uuid | the admin |
| by_label | text | Admin / Al Dhafra Municipality crew |
| note | text | 3 bags collected |
| at | timestamp | |

### Storage (photos)
A private bucket `reports` with one folder per report: `before.jpg` and `after.jpg`. Photos are made smaller on the phone before upload. Faces and car plates should not be in photos (a note on the report page says so).

## Who can see and do what (security rules)
| Who | reports | profiles | places, teams |
|---|---|---|---|
| Guest visitor | Send a new report. Read **one** report only with its reference number | None | Read |
| Registered visitor | Same, plus read their own reports | Read and edit their own | Read |
| Field team | Read and update reports of **their team** (status, after photo) | Read their own | Read |
| Admin | Read and update all reports | Read all, approve, change roles, stop | Read and edit |
| Partner | Read all reports, **no** phone numbers, no changes | Read their own | Read |

Visitor phone numbers are shown only to admins and the team handling that report.

## What goes in and what comes out
**In:** the place (from the sign), type, note, photo, optional phone; the team's status and after photo; the admin's checks; sign-up details.
**Out:**
- Visitors: report status with times and both photos (by reference number), My account list.
- Teams: their task list.
- Admins: all reports, accounts waiting for approval, numbers per place and type, time to clear.
- Partners and the municipality: the map, numbers per place, busy days, average time to clear (CSV download).

## Numbers the database will give (for the final pitch)
- Reports per place and per type, per week
- Average time from report to cleared
- Share of urgent reports (fire, animal) cleared within 2 hours
- Repeat places (the same place reported 3 times in a month)

## Steps to connect (when ready)
> The prototype was connected the simple way on 15 Dec: [DATABASE_SETUP.md](DATABASE_SETUP.md). These steps are for the pilot.

1. Create a Supabase project (region: closest to the UAE).
2. Run the SQL that creates the tables above and the security rules.
3. Put **only** the Project URL and the publishable (anon) key in the app. Never put the database password or the service_role key in GitHub.
4. Move the demo accounts and places into the database.
5. Test on two phones: send from one, see it on the other.

---

<div dir="rtl">

## بالعربي
اليوم تُحفظ البيانات في متصفح كل جهاز. الخطوة التالية قاعدة بيانات واحدة على الإنترنت (Supabase) حتى يصل البلاغ من جوال الزائر إلى المشرف والفريق مباشرة.

**هل يمكن التغيير لاحقاً؟** نعم، يمكن إضافة أعمدة وجداول في أي وقت بدون فقدان البيانات.

- **profiles:** حساب لكل شخص: النوع (زائر، فريق، مشرف، جهة شريكة)، الاسم، الجوال، الفريق، الجهة، الحالة (بانتظار الموافقة، فعّال، موقوف). كلمات المرور لا تُحفظ هنا.
- **places:** لوحات QR: الاسم والموقع على الخريطة.
- **teams:** فريق البلدية وفريق إنقاذ الحياة البرية.
- **reports:** رقم البلاغ، المكان، النوع، الملاحظة، الصورة، الجوال (اختياري)، الفريق، الحالة، صورة بعد التنظيف.
- **report_history:** كل خطوة مع الوقت ومن قام بها.
- **الصور:** مجلد خاص لكل بلاغ (قبل وبعد).

**الصلاحيات:** الزائر يرسل ويرى بلاغاً واحداً برقمه، الفريق يرى بلاغات فريقه فقط، المشرف يرى كل شيء، الجهة الشريكة ترى للعرض فقط بدون أرقام الجوالات.

</div>
