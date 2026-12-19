/* Dirtna data: places with QR signs, report types, statuses, teams, and demo reports.
   Edit this file to add your own places. lat/lng are approximate positions. */
const DIRTNA = {
  places: [
    { id: "mirfa",   en: "Mirfa beach",               ar: "شاطئ المرفأ",          kind: "beach", lat: 24.115, lng: 53.435 },
    { id: "ruwais",  en: "Ruwais beach",              ar: "شاطئ الرويس",          kind: "beach", lat: 24.11, lng: 52.73 },
    { id: "jd",      en: "Jebel Dhanna beach",        ar: "شاطئ جبل الظنة",       kind: "beach", lat: 24.19, lng: 52.59 },
    { id: "sila",    en: "Sila beach",                ar: "شاطئ السلع",           kind: "beach", lat: 24.03, lng: 51.76 },
    { id: "moreeb",  en: "Moreeb dune camp, Liwa",    ar: "مخيم تل مرعب، ليوا",   kind: "camp", lat: 22.987, lng: 54.226 },
    { id: "hameem",  en: "Hameem desert camp",        ar: "مخيم حميم الصحراوي",   kind: "camp", lat: 22.95, lng: 54.6 },
    /* test place for recording the demo: a real spot near Al Warqa'a 1 in Dubai, not part of Al Dhafra. Remove it before going live */
    { id: "warqa",   en: "Al Warqa'a 1 test spot",    ar: "موقع تجربة الورقاء ١",  kind: "camp", lat: 25.1945, lng: 55.4125, test: true },
    { id: "zayed",   en: "Madinat Zayed camp area",   ar: "منطقة مخيمات مدينة زايد", kind: "camp", lat: 23.68, lng: 53.705 }
  ],
  types: {
    rubbish: { en: "Rubbish",        ar: "نفايات",            icon: "🗑️", color: "#d68910", team: "municipality" },
    fire:    { en: "Fire pit",       ar: "موقد نار",          icon: "🔥", color: "#c0392b", team: "municipality" },
    animal:  { en: "Injured animal", ar: "حيوان مصاب",        icon: "🐢", color: "#7d3c98", team: "wildlife" },
    other:   { en: "Other",          ar: "أخرى",              icon: "❔", color: "#5d6b66", team: "municipality" }
  },
  status: [
    { id: "received", en: "Report received",   ar: "تم استلام البلاغ" },
    { id: "checked",  en: "Checked",           ar: "تم التحقق" },
    { id: "onway",    en: "Team on the way",   ar: "الفريق في الطريق" },
    { id: "cleared",  en: "Cleared",           ar: "تمت المعالجة" }
  ],
  teams: {
    municipality: { en: "Al Dhafra Municipality crew", ar: "فريق بلدية الظفرة" },
    wildlife:     { en: "Wildlife rescue team",        ar: "فريق إنقاذ الحياة البرية" }
  },
  /* Demo accounts. They are saved (with the password scrambled) in the app's database the first time it opens.
     kind: "staff" or "visitor". Staff roles: "team" = field team member, "admin" = admin (there can be many of each),
     "partner" = partner organisation (view only, for example a municipality supervisor).
     Staff who register themselves wait as "pending" until an admin approves them and gives them a role and team.
     Visitors never need an account. A free visitor account is optional, for people who visit places often. */
  demoAccounts: [
    { name: "Dirtna Admin",           username: "admin",    password: "Admin@2026", roles: ["admin", "team"], team: "municipality" },
    { name: "Mirfa crew member",     username: "team",     password: "Team@2026",  roles: ["team"],          team: "municipality" },
    { name: "Wildlife rescuer",      username: "wildlife", password: "Wild@2026",  roles: ["team"],          team: "wildlife" },
    { name: "Municipality supervisor", username: "partner", password: "Partner@2026", roles: ["partner"],   team: "", org: "Al Dhafra Region Municipality (example)" },
    { name: "Yasmin Budaham",        username: "yasmin",   password: "Yasmin@2026", kind: "visitor", mobile: "" }
  ],
  demoReports: [
    { place: "ruwais", type: "rubbish", note: "Plastic bags and bottles near the shaded seats.", hoursAgo: 30, status: "cleared", afterNote: "3 bags collected.", by: "yasmin" },
    { place: "moreeb", type: "fire",    note: "Fire pit left burning after a camp, near the parking.", hoursAgo: 5, status: "onway", by: "yasmin" },
    { place: "mirfa",  type: "animal",  note: "A sea turtle on the beach with a discarded fishing net tangled around one flipper. It cannot get back to the sea and needs urgent wildlife rescue. (AI photo)", hoursAgo: 2, status: "checked", photos: ["assets/reports/turtle-mirfa-ai.jpg"], oldNote: "Turtle on the sand, not moving much." },
    { place: "hameem", type: "rubbish", note: "Camp left with food waste and cans.", hoursAgo: 1, status: "received" },
    /* Version 9.3: two example reports with AI concept photos (not real incidents) */
    { place: "moreeb", type: "animal", note: "تم رصد غزال عربي يبدو أنه مصاب في إحدى قوائمه ويواجه صعوبة في الوقوف. يرجى إرسال فريق إنقاذ الحياة الفطرية. (صورة توضيحية بالذكاء الاصطناعي)", hoursAgo: 1.5, status: "checked", photos: ["assets/reports/gazelle-liwa-ai.jpg"], v93: true },
    /* Version 11: two cleared example reports for the demo visitor, so the Footprint Pass and "Is it really clean?" can be tried */
    { place: "mirfa", type: "rubbish", note: "Plastic bottles and food boxes along the beach near the lifeguard tower. (AI photo)", hoursAgo: 52, status: "cleared", afterNote: "4 bags collected, beach checked.", photos: ["assets/reports/rubbish-beach-mirfa-ai.jpg"], by: "yasmin", v11: true, confirmed: true },
    { place: "hameem", type: "fire", note: "Fire pit still smoking after a camp, next to the dunes.", hoursAgo: 28, status: "cleared", afterNote: "Fire put out and covered with sand.", by: "yasmin", v11: true },
    { place: "zayed", type: "rubbish", note: "Rubbish bags, boxes and food containers left by the road under the trees. (AI photo)", hoursAgo: 0.5, status: "received", photos: ["assets/reports/rubbish-roadside-ai.jpg"], v93: true },
    { place: "mirfa", type: "rubbish", note: "توجد نفايات متفرقة على الشاطئ قرب خط المياه: عبوات وأكياس بلاستيكية وعلب طعام ومخلفات أخرى. يرجى تنظيف الموقع حفاظاً على البيئة البحرية. (صورة توضيحية بالذكاء الاصطناعي)", hoursAgo: 0.3, status: "received", photos: ["assets/reports/rubbish-beach-mirfa-ai.jpg"], v93: true }
  ]
};
