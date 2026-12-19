# Dirtna privacy | خصوصية ديرتنا

Last updated: 18 Dec 2026. Dirtna is a prototype for Tatweer Hackathon Edition 2.

## In short
- You can report **without an account, name or mobile**.
- Since 15 Dec 2026 the test data is saved in a **shared online database (Supabase)**, so it reaches other phones within seconds. While this is a prototype, the test data can be read by anyone with the app link, so **use fake names and mobiles only**.
- You can **delete your account and details** any time (My account, then Delete my account and data).

## What Dirtna collects and why
| What | When | Why | Who can see it |
|---|---|---|---|
| Place (from the QR sign), type of problem, note | Every report | So the right team can find and clear it | Admins, the team handling it, partner organisations (view only). Visitors see only clean or being cleaned for each place |
| Photos and short videos (up to 4 photos and 2 videos of 30 seconds), and the team's after photo | Every report | To check the report and prove it was cleared | Admins, the team handling it, partners, and anyone with the reference number |
| Mobile | Only if you type it | So the team can call you about this report. When live, a visitor who adds a mobile at sign-up may get a text with their username only, never the password | Admins and the team handling this report only. Never partners or the public |
| Name, username, password | Only if you open an account | For My account (all your reports in one place) and for staff work | Admins. Passwords are scrambled (SHA-256) and never kept as plain text |
| Organisation and position | Staff and partner accounts only | So admins can approve the right people | Admins |
| "It is clean" confirmation, or a reopen with a photo and note (Version 11) | Only if a visitor chooses to | To check the clean-up really happened | Admins, the team handling it, partners, and anyone with the reference number |
| Footprint Pass stamps (Version 11) | Registered visitors | Made from your own cleared reports; shows places only | Only you |

Dirtna does not collect your location from your phone, does not use cookies for ads, and does not sell or share data.

## Feedback form | نموذج الرأي
- The form ([English](https://yasminbudaham.github.io/dirtna-showcase/feedback/?lang=en) · [العربية](https://yasminbudaham.github.io/dirtna-showcase/feedback/?lang=ar)) needs no sign-in and asks for **no name, mobile, email or ID**. Answers are used only for this hackathon project.
- **Filling it in for someone else**, for example an older family member: read the questions to them, ask if they agree, and write their answers, not yours.
- **Under 18:** please ask a parent or guardian before you answer. The project does not look for testers under 18.

- النموذج ([العربية](https://yasminbudaham.github.io/dirtna-showcase/feedback/?lang=ar) · [English](https://yasminbudaham.github.io/dirtna-showcase/feedback/?lang=en)) بدون تسجيل دخول، ولا يطلب **اسماً أو رقم هاتف أو بريداً أو رقم هوية**. تُستخدم الإجابات لمشروع الهاكاثون فقط.
- **إذا كنت تعبّئه عن شخص آخر**، مثل أحد كبار السن في العائلة: اقرأ له الأسئلة، واسأله إذا كان موافقاً، واكتب إجاباته هو لا إجاباتك.
- **أقل من 18 سنة:** اسأل ولي أمرك قبل أن تجيب. المشروع لا يبحث عن مختبرين أقل من 18 سنة.

## Photos
Please do not take photos or videos of people's faces or car plates. Photos are made smaller on the phone before they are saved, including reopen photos. In this prototype, videos stay only on the phone that recorded them.

## How long it is kept
- Prototype: until you delete it, or the browser data is cleared.
- With the shared database (on since 15 Dec): mobiles are removed from reports 90 days after they are cleared; reports and photos without personal details are kept to show which places need help.

## Delete your data
- **Visitor account:** My account, then **Delete my account and data**. Your account is deleted, and your reports stay for the clean-up teams without your name or mobile.
- **Report without an account, or staff and partner accounts:** email Yasmin Budaham, the team lead (the address will be added here before any real data is collected) with your reference number or username. Please don't put personal details in a public GitHub issue.

## The shared database (on since 15 Dec 2026)
The app uses it since Version 9 ([DATABASE_SETUP.md](DATABASE_SETUP.md)). While it is a prototype the test table can be read by anyone who has the app link, so **testers use fake names and mobiles only** and no real personal data is entered. Before any real data, Dirtna will use Supabase sign-in, in the region closest to the UAE, with rules so each person sees only what is listed above (see [DATABASE_PLAN.md](DATABASE_PLAN.md)). This page will be updated before any real data is collected.

## Contact
- Questions about the project: open an issue on this GitHub repository.
- Private questions and deletion requests: email Yasmin Budaham, the team lead (the address will be added here before any real data is collected)

This page is a plain-language summary for a prototype, not legal advice.

---

<div dir="rtl">

## بالعربي
آخر تحديث: 16 ديسمبر 2026. ديرتنا نموذج أولي لهاكاثون تطوير، النسخة الثانية.

- يمكنك التبليغ **بدون حساب أو اسم أو رقم جوال**.
- منذ 15 ديسمبر 2026 تُحفظ بيانات التجربة في **قاعدة بيانات مشتركة على الإنترنت (Supabase)** حتى تصل للأجهزة الأخرى خلال ثوانٍ. وبما أنه نموذج أولي، يمكن لأي شخص لديه رابط التطبيق قراءة بيانات التجربة، لذلك **استخدم أسماء وأرقام وهمية فقط**.
- يمكنك **حذف حسابك وبياناتك** في أي وقت (حسابي ثم حذف حسابي وبياناتي).

**ما نجمعه ولماذا:**
- **المكان ونوع المشكلة والملاحظة والصورة:** حتى يجد الفريق المكان وينظفه. يراها المشرفون والفريق المسؤول والجهات الشريكة (عرض فقط). الزائر يرى فقط نظيف أو قيد التنظيف.
- **رقم الجوال (اختياري):** ليتصل بك الفريق بخصوص بلاغك فقط. يراه المشرفون والفريق المسؤول فقط.
- **الاسم واسم المستخدم وكلمة المرور:** عند فتح حساب فقط. كلمات المرور مشفرة.

لا نأخذ موقعك من الجوال، ولا نبيع البيانات أو نشاركها. نرجو عدم تصوير الوجوه أو لوحات السيارات.

**مدة الحفظ:** في النموذج الحالي حتى تحذفها أو تُمسح بيانات المتصفح. مع قاعدة البيانات المشتركة تُحذف أرقام الجوالات بعد 90 يوماً من معالجة البلاغ.

**حذف بياناتك:** صاحب الحساب من صفحة حسابي. ولغير ذلك راسل ياسمين بودهام، قائدة الفريق (سيُضاف البريد هنا قبل جمع أي بيانات حقيقية) مع رقم البلاغ، وليس في GitHub العام.

هذه الصفحة ملخص مبسط لنموذج أولي وليست استشارة قانونية.

</div>
