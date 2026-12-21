// Writes the organisers' programme (Content/data/program-draft-2.json) everywhere the program lives:
//   1. Content/data/speakers.json               the people on the list, one row each, in program order (stand-in server and the app's snapshot)
//   2. Database/SAIRH_Database_Setup.sql        the speakers and sessions a new database starts with
//      Database/Update_Speakers_Photos_And_CVs.sql   the same two blocks
//   3. Database/Update_Program_Draft_2.sql      brings a database that was already built to the same state (safe to run twice)
//   4. the app's src/agenda.json                the day blocks (tracks and names stay as they are)
// Then run:  node tools/sync-agenda.mjs   (rebuilds Content/data/agenda.json and fails if two talks overlap in a hall)
//
// Usage:  node tools/apply-program-draft.mjs [path/to/SAIRH-App-latest/src/agenda.json]
// Running it twice gives the same result. To change a time, a title or a hall, edit program-draft-2.json and run it again.
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import path from "node:path"

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, "..")
const data = path.join(root, "Content", "data")
const appAgendaPath = process.argv[2] || path.join(root, "..", "..", "..", "SAIRH-App-latest", "src", "agenda.json")
const draft = JSON.parse(readFileSync(path.join(data, "program-draft-2.json"), "utf8"))
// old rows carry HTML entities ("&amp;", "&ndash;"): the data keeps the real characters, so every screen
// (cards, pop-ups, the app) shows the same text
const plain = (k, v) => (typeof v === "string" ? v.replace(/&ndash;/g, "\u2013").replace(/&amp;/g, "&") : v)
const live = JSON.parse(readFileSync(path.join(data, "speakers.json"), "utf8"), plain)
const known = new Map(live.map((r) => [r.SpeakerID, r]))

// track -> strings, taken from the rows that already exist
const trackInfo = {}
for (const r of live) trackInfo[r.Track] ||= { TrackNameEn: r.TrackNameEn, TrackNameAr: r.TrackNameAr }
const trackKey = (t) => "track-" + t.toLowerCase()

// what program-draft-2.json says about a person wins over the row that exists
const fields = { fullNameEn: "FullNameEn", fullNameAr: "FullNameAr", initials: "Initials", jobTitleEn: "JobTitleEn", jobTitleAr: "JobTitleAr", organizationEn: "OrganizationEn", organizationAr: "OrganizationAr", sector: "Sector", sectorNameEn: "SectorNameEn", sectorNameAr: "SectorNameAr", image: "ImagePath", cv: "CvPdfPath" }
const profile = (id) => Object.fromEntries(Object.entries(draft.newSpeakers[String(id)] || {}).filter(([k]) => fields[k]).map(([k, v]) => [fields[k], v]))

const to12 = (t) => { const [h, m] = t.split(":").map(Number); return String(((h + 11) % 12) + 1).padStart(2, "0") + ":" + String(m).padStart(2, "0") + (h >= 12 ? " PM" : " AM") }
const iso = (day, t) => `${draft.dates[day]}T${t}:00.000Z`

const rows = draft.sessions.map((s) => {
  const prev = known.get(s.speakerId)
  if (!prev && !draft.newSpeakers[String(s.speakerId)]) throw new Error("Speaker " + s.speakerId + " is neither known nor listed under newSpeakers")
  const base = prev || {
    SpeakerID: s.speakerId, FullNameEn: "", FullNameAr: "", JobTitleEn: "", JobTitleAr: "", OrganizationEn: "", OrganizationAr: "",
    ImagePath: "/Content/images/speakers/Speaker-Photo.png", CvPdfPath: null, Sector: "clinical", SectorNameEn: "", SectorNameAr: "",
    Region: "national", RegionNameEn: "Saudi Arabia", RegionNameAr: "المملكة العربية السعودية", Flag: "🇸🇦", Initials: "", IsActive: true
  }
  const hall = draft.halls[s.track]
  return {
    ...base, ...profile(s.speakerId),
    Sorting: 0, IsActive: true, SessionID: s.speakerId,
    LectureTitleEn: s.titleEn,
    LectureTitleAr: s.titleAr || (prev && prev.LectureTitleAr) || s.titleEn,
    Track: trackKey(s.track), ...trackInfo[trackKey(s.track)], RoomEn: hall.en, RoomAr: hall.ar,
    DayNumber: s.day, StartTime: to12(s.start), EndTime: to12(s.end), StartDateTime: iso(s.day, s.start), EndDateTime: iso(s.day, s.end),
    SessionRoleEn: "Speaker", SessionRoleAr: "متحدث"
  }
})
const h24 = (r) => { const m = /^(\d+):(\d+) (AM|PM)$/.exec(r.StartTime); return ((Number(m[1]) % 12) + (m[3] === "PM" ? 12 : 0)) * 60 + Number(m[2]) }
// program order for the Speakers page: Day 1 then Day 2, hall by hall
rows.sort((a, b) => a.DayNumber - b.DayNumber || a.Track.localeCompare(b.Track) || h24(a) - h24(b))
rows.forEach((r, i) => (r.Sorting = i + 1))

writeFileSync(path.join(data, "speakers.json"), JSON.stringify(rows, null, 2) + "\n")

// ---------- SQL ----------
const q = (v) => (v == null || v === "" ? "NULL" : "N'" + String(v).replace(/'/g, "''") + "'")
const when = (v) => `'${v.slice(0, 10)} ${v.slice(11, 19)}'`
const speakerColumns = ["FullNameEn", "FullNameAr", "JobTitleEn", "JobTitleAr", "OrganizationEn", "OrganizationAr", "Sector", "SectorNameEn", "SectorNameAr", "Region", "RegionNameEn", "RegionNameAr", "ImagePath", "CvPdfPath", "Flag", "Initials"]
const sessionColumns = ["TitleEn", "TitleAr", "Track", "TrackNameEn", "TrackNameAr", "RoomEn", "RoomAr", "DayNumber", "StartTime", "EndTime", "StartDateTime", "EndDateTime", "RoleEn", "RoleAr", "Sorting", "IsActive"]
const speakerValues = (r) => speakerColumns.map((c) => q(r[c]))
const sessionValues = (r) => [q(r.LectureTitleEn), q(r.LectureTitleAr), q(r.Track), q(r.TrackNameEn), q(r.TrackNameAr), q(r.RoomEn), q(r.RoomAr), r.DayNumber, q(r.StartTime), q(r.EndTime), when(r.StartDateTime), when(r.EndDateTime), q(r.SessionRoleEn), q(r.SessionRoleAr), r.Sorting, 1]
const list = (names) => names.map((n) => `[${n}]`).join(", ")

// The seed keeps the ids of speakers.json, so the database, the stand-in server and the app speak of the same people.
const seed = [
  "-- 5. Insert Speakers Data (Profiles Only)",
  "-- Generated by tools/apply-program-draft.mjs from Content/data/program-draft-2.json: edit that file, not these rows.",
  "SET IDENTITY_INSERT [dbo].[Speakers] ON;",
  ...rows.map((r) => `INSERT INTO [dbo].[Speakers] ([SpeakerID], ${list(speakerColumns)}, [Sorting], [IsActive])\nVALUES (${r.SpeakerID}, ${speakerValues(r).join(", ")}, ${r.Sorting}, 1);`),
  "SET IDENTITY_INSERT [dbo].[Speakers] OFF;",
  "GO",
  "-- 6. Insert Sessions Data (Linked via SpeakerID Foreign Key)",
  "SET IDENTITY_INSERT [dbo].[Sessions] ON;",
  ...rows.map((r) => `INSERT INTO [dbo].[Sessions] ([SessionID], [SpeakerID], ${list(sessionColumns)})\nVALUES (${r.SessionID}, ${r.SpeakerID}, ${sessionValues(r).join(", ")});`),
  "SET IDENTITY_INSERT [dbo].[Sessions] OFF;",
  "GO"
].join("\n")

for (const name of ["SAIRH_Database_Setup.sql", "Update_Speakers_Photos_And_CVs.sql"]) {
  const file = path.join(root, "Database", name)
  const text = readFileSync(file, "utf8")
  const eol = text.includes("\r\n") ? "\r\n" : "\n"
  const lines = text.split(/\r?\n/)
  const from = lines.findIndex((l) => l.startsWith("-- 5. Insert Speakers Data"))
  const sessions = lines.findIndex((l, i) => i > from && l.startsWith("-- 6. Insert Sessions Data"))
  const to = lines.findIndex((l, i) => i > sessions && l === "GO")
  if (from < 0 || sessions < 0 || to < 0) throw new Error("Cannot find the speakers and sessions blocks in " + name)
  writeFileSync(file, [...lines.slice(0, from), ...seed.split("\n"), ...lines.slice(to + 1)].join(eol))
}

const gone = [...draft.removed, ...draft.renamed]
const sql = [`-- SAIRH 2027: the organisers' two-day program draft (received 17 Dec 2026), for a database that was already built.
-- Generated by tools/apply-program-draft.mjs from Content/data/program-draft-2.json. Safe to run twice.
--   * ${draft.removed.length} speakers who are not on the organisers' list are DELETED, with their sessions.
--   * ${rows.length} speakers, one 30-minute session each, in three halls over two days.
SET XACT_ABORT ON;
BEGIN TRAN;
DECLARE @sid INT;
`]
for (const n of gone) {
  sql.push(`DELETE FROM dbo.Sessions WHERE SpeakerID IN (SELECT SpeakerID FROM dbo.Speakers WHERE FullNameEn = ${q(n)});`)
  sql.push(`DELETE FROM dbo.Speakers WHERE FullNameEn = ${q(n)};`)
}
sql.push("")
for (const r of rows) {
  const set = speakerColumns.map((c, i) => `${c} = ${speakerValues(r)[i]}`).join(", ")
  const sset = sessionColumns.map((c, i) => `${c} = ${sessionValues(r)[i]}`).join(", ")
  sql.push(`-- ${r.FullNameEn}: Day ${r.DayNumber}, ${r.RoomEn}, ${r.StartTime}
IF NOT EXISTS (SELECT 1 FROM dbo.Speakers WHERE FullNameEn = ${q(r.FullNameEn)})
    INSERT INTO dbo.Speakers (${speakerColumns.join(", ")}, Sorting, IsActive) VALUES (${speakerValues(r).join(", ")}, ${r.Sorting}, 1);
UPDATE dbo.Speakers SET ${set}, Sorting = ${r.Sorting}, IsActive = 1 WHERE FullNameEn = ${q(r.FullNameEn)};
SELECT @sid = SpeakerID FROM dbo.Speakers WHERE FullNameEn = ${q(r.FullNameEn)};
IF EXISTS (SELECT 1 FROM dbo.Sessions WHERE SpeakerID = @sid)
    UPDATE dbo.Sessions SET ${sset} WHERE SpeakerID = @sid;
ELSE
    INSERT INTO dbo.Sessions (SpeakerID, ${sessionColumns.join(", ")}) VALUES (@sid, ${sessionValues(r).join(", ")});
`)
}
sql.push("COMMIT;")
sql.push("-- check: SELECT COUNT(*) FROM dbo.Speakers;  -- expect " + rows.length)
writeFileSync(path.join(root, "Database", "Update_Program_Draft_2.sql"), "﻿" + sql.join("\n") + "\n")

// ---------- the app's day blocks ----------
const app = JSON.parse(readFileSync(appAgendaPath, "utf8"))
app.source = draft.source
app.titlesToConfirm = draft.sessions.filter((s) => s.confirm === "confirm").map((s) => s.titleEn) // proposed titles the organisers still have to settle
for (const d of app.days) {
  const nd = draft.days.find((x) => x.day === d.day)
  d.name = draft.dayNames[String(d.day)]
  d.blocks = nd.blocks
}
writeFileSync(appAgendaPath, JSON.stringify(app, null, 2) + "\n")

console.log(`speakers.json and the SQL seed: ${rows.length} speakers; deleted by the update script: ${draft.removed.length}; app agenda: ${appAgendaPath}`)
