// Builds Content/data/agenda.json: the ONE schedule every page of the site reads (Home Hub, Program page).
//   blocks (the shape of each day)     <- the app's src/agenda.json
//   sessions (each talk, hall, time)   <- Content/data/speakers.json (one row per session)
// Usage:  node tools/sync-agenda.mjs [path/to/SAIRH-App-latest/src/agenda.json]
// It checks the data and prints warnings; it exits with an error when two talks overlap in the same hall.
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import path from "node:path"

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, "..")
const appPath = process.argv[2] || path.join(root, "..", "..", "..", "SAIRH-App-latest", "src", "agenda.json")
const app = JSON.parse(readFileSync(appPath, "utf8"))
const rows = JSON.parse(readFileSync(path.join(root, "Content", "data", "speakers.json"), "utf8"))

const decode = (s) => String(s ?? "").replace(/&amp;/g, "&").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim()
const to24 = (t) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(t).trim())
  if (!m) throw new Error("Time not understood: " + t)
  let h = Number(m[1]) % 12
  if (m[3].toUpperCase() === "PM") h += 12
  return String(h).padStart(2, "0") + ":" + m[2]
}
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))

const hallOf = { "track-a": 1, "track-b": 2, "track-c": 3 }
const sessions = rows.filter((r) => r.LectureTitleEn).map((r) => ({
  id: "s" + r.SessionID,
  day: Number(r.DayNumber),
  hall: hallOf[r.Track] || Number(/\d+/.exec(r.RoomEn || "")?.[0]),
  track: String(r.Track || "").replace("track-", "").toUpperCase(),
  start: to24(r.StartTime),
  end: to24(r.EndTime),
  title: { en: decode(r.LectureTitleEn), ar: decode(r.LectureTitleAr) },
  role: { en: decode(r.SessionRoleEn), ar: decode(r.SessionRoleAr) },
  speaker: {
    id: r.SpeakerID,
    name: { en: decode(r.FullNameEn), ar: decode(r.FullNameAr) },
    title: { en: decode(r.JobTitleEn), ar: decode(r.JobTitleAr) },
    org: { en: decode(r.OrganizationEn), ar: decode(r.OrganizationAr) },
    initials: r.Initials || "",
    photo: r.ImagePath ? path.posix.basename(r.ImagePath) : ""
  }
})).sort((a, b) => a.day - b.day || a.hall - b.hall || a.start.localeCompare(b.start))

const problems = [], warnings = []
for (const s of sessions) {
  if (!(mins(s.end) > mins(s.start))) problems.push(`${s.id}: ends before it starts (${s.start}-${s.end})`)
  if (s.speaker.photo && !existsSync(path.join(root, "Content", "images", "speakers", s.speaker.photo))) warnings.push(`${s.id}: photo file missing (${s.speaker.photo})`)
  if (!s.title.ar) warnings.push(`${s.id}: no Arabic title`)
}
for (let i = 1; i < sessions.length; i++) {
  const a = sessions[i - 1], b = sessions[i]
  if (a.day === b.day && a.hall === b.hall && mins(b.start) < mins(a.end)) problems.push(`Overlap in Hall ${a.hall} on day ${a.day}: ${a.id} ${a.start}-${a.end} and ${b.id} ${b.start}-${b.end}`)
}
// A talk that runs inside a block the day plan calls a break: the owner decides which one is right.
for (const d of app.days) for (const bl of d.blocks) if (bl.kind === "break")
  for (const s of sessions) if (s.day === (d.day) && mins(s.start) < mins(bl.end) && mins(s.end) > mins(bl.start))
    warnings.push(`Day ${d.day}: ${s.id} (Hall ${s.hall}, ${s.start}-${s.end}) falls inside "${bl.title.en}" ${bl.start}-${bl.end}`)

// What the public reads. The app's day plan carries working notes and wording that waits for a decision;
// visitors see only what is settled, so it is taken out or reworded here (by exact English text).
const publicWording = {
  "Address by the patron (to be confirmed)": { en: "Opening address", ar: "كلمة الافتتاح" },
  "Visit to the partners\u2019 and sponsors\u2019 booths": { en: "Visit to the exhibition booths", ar: "زيارة بوثات المعرض" },
  "Participating startups": { en: "Startup showcase", ar: "عرض الشركات الناشئة" }
}
const publicText = (t) => publicWording[t.en] || t
const days = app.days.map((d) => ({
  day: d.day, date: d.date, name: d.name,
  blocks: d.blocks.map(({ note, groups, ...block }) => ({
    ...block,
    ...(groups ? { groups: groups.map((g) => ({ ...g, items: g.items.map(publicText) })) } : {})
  }))
}))

const out = {
  generated: "by tools/sync-agenda.mjs from the app's agenda.json and Content/data/speakers.json; do not edit by hand",
  timeZone: app.timeZone,
  tracks: app.tracks.map((t) => ({ id: t.id, hall: t.hall, name: t.name, short: t.short, icon: t.icon })),
  days,
  sessions
}
if (problems.length) { console.error("PROBLEMS:\n- " + problems.join("\n- ")); process.exit(1) }
writeFileSync(path.join(root, "Content", "data", "agenda.json"), JSON.stringify(out) + "\n")
console.log(`agenda.json: ${sessions.length} sessions, ${out.days.length} days, ${out.tracks.length} tracks`)
if (warnings.length) console.log("Warnings:\n- " + warnings.join("\n- "))
