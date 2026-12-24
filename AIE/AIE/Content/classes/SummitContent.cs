using Newtonsoft.Json.Linq;
using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data;
using System.Data.SqlClient;
using System.Globalization;
using System.Linq;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Web;

namespace AIE
{
    /// <summary>
    /// What the organisers edit in the admin panel, read from the database: the two days and the talks, the tracks, the chatbot's
    /// answers, the partners, the notices and the summit settings. The website only reads. Each result is kept for a minute; null
    /// means the database could not be read, and the page shows the files in Content/data as before.
    /// The admin panel's own copy of these rules is in the app's SiteContent.cs.
    /// </summary>
    public static class SummitContent
    {
        private static readonly object Gate = new object();
        private static readonly Dictionary<string, Tuple<DateTime, object>> Kept = new Dictionary<string, Tuple<DateTime, object>>();

        private static T Cached<T>(string key, Func<SqlConnection, T> read) where T : class
        {
            lock (Gate)
            {
                Tuple<DateTime, object> hit;
                if (Kept.TryGetValue(key, out hit) && DateTime.UtcNow < hit.Item1) return (T)hit.Item2;
            }
            T value = null;
            try
            {
                var setting = ConfigurationManager.ConnectionStrings["AIEConnectionString"];
                if (setting != null && !string.IsNullOrWhiteSpace(setting.ConnectionString))
                {
                    var builder = new SqlConnectionStringBuilder(setting.ConnectionString) { ConnectTimeout = 5 };
                    using (var db = new SqlConnection(builder.ConnectionString))
                    {
                        db.Open();
                        value = read(db);
                    }
                }
            }
            catch (Exception e)
            {
                System.Diagnostics.Trace.TraceError("[SummitContent] " + key + ": " + e);
            }
            lock (Gate)
            {
                // a failure is remembered for a short while, so a stopped database does not make every visitor wait for it
                Kept[key] = Tuple.Create(DateTime.UtcNow.AddSeconds(value == null ? 20 : 60), (object)value);
            }
            return value;
        }

        private static List<Dictionary<string, object>> Rows(SqlConnection db, string sql)
        {
            var list = new List<Dictionary<string, object>>();
            using (var cmd = new SqlCommand(sql, db) { CommandTimeout = 10 })
            using (var r = cmd.ExecuteReader())
            {
                while (r.Read())
                {
                    var row = new Dictionary<string, object>(StringComparer.OrdinalIgnoreCase);
                    for (var i = 0; i < r.FieldCount; i++) row[r.GetName(i)] = r.IsDBNull(i) ? null : r.GetValue(i);
                    list.Add(row);
                }
            }
            return list;
        }

        private static string S(Dictionary<string, object> row, string name)
        {
            return row[name] == null ? "" : Convert.ToString(row[name], CultureInfo.InvariantCulture).Trim();
        }

        private static int I(Dictionary<string, object> row, string name)
        {
            return row[name] == null ? 0 : Convert.ToInt32(row[name], CultureInfo.InvariantCulture);
        }

        /// <summary>Text saved by the old pages may hold &amp;amp; and the like.</summary>
        private static string Text(Dictionary<string, object> row, string name)
        {
            return WebUtility.HtmlDecode(S(row, name));
        }

        private static JObject Both(string en, string ar)
        {
            return new JObject { { "en", en }, { "ar", ar } };
        }

        private static JArray Pairs(string json)
        {
            var list = new JArray();
            if (string.IsNullOrWhiteSpace(json)) return list;
            try
            {
                foreach (var e in JArray.Parse(json).OfType<JObject>()) list.Add(Both((string)e["en"] ?? "", (string)e["ar"] ?? ""));
            }
            catch (Newtonsoft.Json.JsonException) { }
            return list;
        }

        /* ───── Settings ───── */

        public static Dictionary<string, string> Settings()
        {
            return Cached("settings", ReadSettings);
        }

        private static Dictionary<string, string> ReadSettings(SqlConnection db)
        {
            var map = new Dictionary<string, string>
            {
                { "programme_status", "preliminary" }, { "registration_status", "soon" }, { "registration_url", "" }, { "app_url", "" }, { "website_url", "" },
            };
            foreach (var r in Rows(db, "SELECT name, value FROM dbo.summit_settings")) map[S(r, "name")] = S(r, "value");
            return map;
        }

        /* ───── The program ───── */

        private const string TalkSql =
            @"SELECT x.SessionID, x.TitleEn, x.TitleAr, x.Track, x.RoomEn, x.DayNumber, x.StartTime, x.EndTime, x.RoleEn, x.RoleAr,
                     sp.SpeakerID, sp.FullNameEn, sp.FullNameAr, sp.JobTitleEn, sp.JobTitleAr, sp.OrganizationEn, sp.OrganizationAr, sp.Initials, sp.ImagePath
                FROM dbo.Sessions x LEFT JOIN dbo.Speakers sp ON sp.SpeakerID = x.SpeakerID AND sp.IsActive = 1
               WHERE x.IsActive = 1";

        /// <summary>"09:00 AM" as the pages sort and compare it: "09:00".</summary>
        private static string Clock(string text)
        {
            DateTime t;
            return DateTime.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.None, out t) ? t.ToString("HH:mm", CultureInfo.InvariantCulture) : null;
        }

        private static int Hall(string track, string room)
        {
            if (track == "track-a") return 1;
            if (track == "track-b") return 2;
            if (track == "track-c") return 3;
            var m = Regex.Match(room, @"\d+");
            int n;
            return m.Success && int.TryParse(m.Value, out n) && n >= 1 && n <= 3 ? n : 1;
        }

        /// <summary>An uploaded picture is an address of this site; one that came with the site is a file name in Content/images/speakers.</summary>
        private static string Photo(string path)
        {
            if (path.StartsWith("/api/media/", StringComparison.OrdinalIgnoreCase)) return VirtualPathUtility.ToAbsolute("~" + path);
            var cut = path.LastIndexOf('/');
            return cut < 0 ? path : path.Substring(cut + 1);
        }

        /// <summary>The same shape as Content/data/agenda.json, which the Home and Program pages draw.</summary>
        public static JObject Agenda()
        {
            return Cached("agenda", db =>
            {
                var settings = ReadSettings(db);
                var blocks = Rows(db, "SELECT day, start_time, end_time, kind, title_en, title_ar, items, note_en, note_ar FROM dbo.programme_blocks WHERE active = 1 ORDER BY day, start_time, end_time, id");
                var days = new JArray();
                foreach (var d in Rows(db, "SELECT day, CONVERT(varchar(10), date, 23) AS date, name_en, name_ar FROM dbo.summit_days ORDER BY day"))
                {
                    var list = new JArray();
                    foreach (var b in blocks.Where(x => I(x, "day") == I(d, "day")))
                    {
                        var block = new JObject { { "start", S(b, "start_time") }, { "end", S(b, "end_time") }, { "kind", S(b, "kind") }, { "title", Both(S(b, "title_en"), S(b, "title_ar")) } };
                        var items = Pairs(S(b, "items"));
                        if (items.Count > 0) block["groups"] = new JArray(new JObject { { "items", items } });
                        if (S(b, "note_en") != "") block["note"] = Both(S(b, "note_en"), S(b, "note_ar"));
                        list.Add(block);
                    }
                    days.Add(new JObject { { "day", I(d, "day") }, { "date", S(d, "date") }, { "name", Both(S(d, "name_en"), S(d, "name_ar")) }, { "blocks", list } });
                }

                var tracks = new JArray();
                foreach (var t in Rows(db, "SELECT id, hall, name_en, name_ar, short_en, short_ar, line_en, line_ar, topics, icon FROM dbo.summit_tracks ORDER BY hall, id"))
                    tracks.Add(new JObject
                    {
                        { "id", S(t, "id") }, { "hall", I(t, "hall") }, { "name", Both(S(t, "name_en"), S(t, "name_ar")) }, { "short", Both(S(t, "short_en"), S(t, "short_ar")) },
                        { "icon", S(t, "icon") }, { "line", Both(S(t, "line_en"), S(t, "line_ar")) }, { "topics", Pairs(S(t, "topics")) },
                    });

                var talks = new List<JObject>();
                foreach (var r in Rows(db, TalkSql))
                {
                    var start = Clock(S(r, "StartTime"));
                    var end = Clock(S(r, "EndTime"));
                    if (start == null || end == null || S(r, "TitleEn") == "") continue;
                    var track = S(r, "Track").ToLowerInvariant();
                    var known = r["SpeakerID"] != null;
                    talks.Add(new JObject
                    {
                        { "id", "s" + I(r, "SessionID") }, { "day", I(r, "DayNumber") }, { "hall", Hall(track, S(r, "RoomEn")) },
                        { "track", track.Replace("track-", "").ToUpperInvariant() }, { "start", start }, { "end", end },
                        { "title", Both(Text(r, "TitleEn"), Text(r, "TitleAr")) }, { "role", Both(Text(r, "RoleEn"), Text(r, "RoleAr")) },
                        { "speaker", new JObject
                            {
                                { "id", known ? I(r, "SpeakerID") : 0 },
                                { "name", known ? Both(Text(r, "FullNameEn"), Text(r, "FullNameAr")) : Both("To be announced", "يُعلن لاحقًا") },
                                { "title", Both(Text(r, "JobTitleEn"), Text(r, "JobTitleAr")) },
                                { "org", Both(Text(r, "OrganizationEn"), Text(r, "OrganizationAr")) },
                                { "initials", S(r, "Initials") }, { "photo", Photo(S(r, "ImagePath")) },
                            }
                        },
                    });
                }

                return new JObject
                {
                    { "timeZone", "+03:00" }, { "preliminary", settings["programme_status"] != "final" }, { "tracks", tracks }, { "days", days },
                    { "sessions", new JArray(talks.OrderBy(x => (int)x["day"]).ThenBy(x => (int)x["hall"]).ThenBy(x => (string)x["start"], StringComparer.Ordinal)) },
                };
            });
        }

        /// <summary>The names and pictures of the speakers, for the faces at the top of the Speakers page (the shape of speakers.json).</summary>
        public static JArray Speakers()
        {
            return Cached("speakers", db => new JArray(
                Rows(db, "SELECT SpeakerID, FullNameEn, FullNameAr, ImagePath FROM dbo.Speakers WHERE IsActive = 1 ORDER BY Sorting, SpeakerID")
                    .Select(r => new JObject { { "SpeakerID", I(r, "SpeakerID") }, { "FullNameEn", Text(r, "FullNameEn") }, { "FullNameAr", Text(r, "FullNameAr") }, { "ImagePath", S(r, "ImagePath") } })));
        }

        /* ───── The chatbot's answers ───── */

        private static readonly string[] ArMonths = { "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر" };
        private static readonly string[] EnMonths = { "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December" };
        private static readonly string[] ArWeekdays = { "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت" };
        private static readonly string[] ArOrdinals = { "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع" };

        /// <summary>The values behind {{PROGRAMME}}, {{REGISTRATION}}, {{APP}} and {{SPEAKERS}} in one language.</summary>
        private static Dictionary<string, string> Blanks(SqlConnection db, bool ar)
        {
            var s = ReadSettings(db);
            var blocks = Rows(db, "SELECT day, start_time, end_time, title_en, title_ar FROM dbo.programme_blocks WHERE active = 1 ORDER BY day, start_time, end_time, id");
            var lines = new List<string>();
            foreach (var d in Rows(db, "SELECT day, date FROM dbo.summit_days ORDER BY day"))
            {
                var day = I(d, "day");
                var date = (DateTime)d["date"];
                var parts = blocks.Where(b => I(b, "day") == day).Select(b => S(b, ar ? "title_ar" : "title_en") + " " + S(b, "start_time") + "–" + S(b, "end_time"));
                lines.Add(ar
                    ? "اليوم " + (day >= 1 && day <= ArOrdinals.Length ? ArOrdinals[day - 1] : day.ToString()) + "، " + ArWeekdays[(int)date.DayOfWeek] + " " + date.Day + " " + ArMonths[date.Month - 1] + ": " + string.Join("، ", parts) + "."
                    : "Day " + day + ", " + date.DayOfWeek + " " + date.Day + " " + EnMonths[date.Month - 1] + " " + date.Year + ": " + string.Join(", ", parts) + ".");
            }
            var preliminary = s["programme_status"] == "final" ? "" : ar ? "البرنامج مبدئي وقابل للتعديل. " : "The program is preliminary and subject to change. ";
            var programme = preliminary + string.Join(" ", lines)
                + (ar ? " جميع الأوقات بتوقيت الرياض، وتجد في صفحة البرنامج كل محاضرة وقاعتها." : " All times are Riyadh time. The Program page has each talk and its hall.");

            var url = s["registration_url"];
            string registration;
            if (s["registration_status"] == "open")
                registration = ar
                    ? "التسجيل مفتوح الآن" + (url.Length > 0 ? " عبر " + url + "." : " في تطبيق SAIRH.")
                    : "Registration is open" + (url.Length > 0 ? " at " + url + "." : " in the SAIRH app.");
            else if (s["registration_status"] == "closed")
                registration = ar ? "أُغلق التسجيل. للاستفسار راسل Rad-AI@iau.edu.sa." : "Registration is closed. For questions, email Rad-AI@iau.edu.sa.";
            else
                registration = ar
                    ? "لم يُفتح التسجيل بعد، وستُعلن تفاصيله في هذا الموقع وفي تطبيق SAIRH. للاستفسار راسل Rad-AI@iau.edu.sa."
                    : "Registration has not opened yet. Details will be announced on this website and in the SAIRH app. For questions, email Rad-AI@iau.edu.sa.";

            var app = s["app_url"].Length > 0
                ? (ar ? "نعم، تطبيق SAIRH متاح على " + s["app_url"] + "." : "Yes. Open the SAIRH app at " + s["app_url"] + ".")
                : (ar ? "تطبيق SAIRH قريبًا، وسيُعلن عنه في هذا الموقع." : "The SAIRH app is coming soon. It will be announced on this website.");

            var speakers = I(Rows(db, "SELECT COUNT(*) AS n FROM dbo.Speakers WHERE IsActive = 1")[0], "n");
            return new Dictionary<string, string>
            {
                { "{{PROGRAMME}}", programme }, { "{{REGISTRATION}}", registration }, { "{{APP}}", app }, { "{{SPEAKERS}}", speakers.ToString(CultureInfo.InvariantCulture) },
            };
        }

        private static string Fill(string text, Dictionary<string, string> values)
        {
            foreach (var kv in values) text = text.Replace(kv.Key, kv.Value);
            return text;
        }

        /// <summary>The answers the website shows, in the shape of Content/data/faqs.json. Those only for the app are left out.</summary>
        public static JArray Faqs()
        {
            return Cached("faqs", db =>
            {
                var en = Blanks(db, false);
                var ar = Blanks(db, true);
                var entries = Rows(db, "SELECT id, section_id, code, question_en, question_ar, answer_en, answer_ar FROM dbo.faq_entries WHERE active = 1 ORDER BY sorting, id");
                var list = new JArray();
                foreach (var c in Rows(db, "SELECT id, name_en, name_ar FROM dbo.faq_sections WHERE app_only = 0 ORDER BY sorting, id"))
                {
                    var questions = new JArray(entries.Where(e => S(e, "section_id") == S(c, "id")).Select(e => new JObject
                    {
                        { "id", S(e, "code") != "" ? S(e, "code") : "q" + I(e, "id") },
                        { "questionAr", S(e, "question_ar") }, { "questionEn", S(e, "question_en") },
                        { "answerAr", Fill(S(e, "answer_ar"), ar) }, { "answerEn", Fill(S(e, "answer_en"), en) },
                    }));
                    if (questions.Count > 0)
                        list.Add(new JObject { { "categoryId", S(c, "id") }, { "categoryNameAr", S(c, "name_ar") }, { "categoryNameEn", S(c, "name_en") }, { "questions", questions } });
                }
                return list.Count > 0 ? list : null; // an empty list means the tables were not filled: keep the file
            });
        }

        /// <summary>The talks as they stand now, one line each, so the chatbot can say who speaks when.</summary>
        public static string Talks()
        {
            return Cached("talks", db =>
            {
                var sb = new StringBuilder();
                foreach (var r in Rows(db, TalkSql + " ORDER BY x.DayNumber, x.StartDateTime, x.RoomEn"))
                {
                    sb.Append("- Day ").Append(I(r, "DayNumber")).Append(", ").Append(S(r, "StartTime")).Append('-').Append(S(r, "EndTime")).Append(", ").Append(S(r, "RoomEn"))
                      .Append(": ").Append(Text(r, "TitleEn")).Append(" / ").Append(Text(r, "TitleAr"));
                    if (r["SpeakerID"] != null) sb.Append(" (").Append(S(r, "RoleEn")).Append(": ").Append(Text(r, "FullNameEn")).Append(" / ").Append(Text(r, "FullNameAr")).Append(')');
                    sb.Append('\n');
                }
                return sb.ToString();
            });
        }

        /* ───── Partners, notices and settings for the pages ───── */

        public static JObject Summit()
        {
            return Cached("summit", db =>
            {
                var s = ReadSettings(db);
                var companies = new JArray(Rows(db, "SELECT name_en, name_ar, kind, website, logo_file FROM dbo.companies WHERE active = 1 AND on_website = 1 ORDER BY sorting, name_en, id")
                    .Select(c => new JObject
                    {
                        { "name", S(c, "name_en") }, { "nameAr", S(c, "name_ar") }, { "kind", S(c, "kind") },
                        { "website", S(c, "website").StartsWith("https://", StringComparison.OrdinalIgnoreCase) ? S(c, "website") : "" },
                        { "logo", c["logo_file"] == null ? "" : VirtualPathUtility.ToAbsolute("~/api/media/" + I(c, "logo_file")) },
                    }));
                var notices = new JArray(Rows(db,
                    @"SELECT TOP (2) id, title, body, title_ar, body_ar FROM dbo.announcements
                       WHERE on_website = 1 AND removed_at IS NULL AND (expires_at IS NULL OR expires_at > SYSUTCDATETIME()) ORDER BY created_at DESC, id DESC")
                    .Select(n => new JObject { { "id", I(n, "id") }, { "title", S(n, "title") }, { "body", S(n, "body") }, { "titleAr", S(n, "title_ar") }, { "bodyAr", S(n, "body_ar") } }));
                return new JObject
                {
                    { "programmeStatus", s["programme_status"] }, { "registrationStatus", s["registration_status"] },
                    { "registrationUrl", s["registration_url"] }, { "appUrl", s["app_url"] },
                    { "companies", companies }, { "notices", notices },
                };
            });
        }

        /* ───── Uploaded pictures and CVs ───── */

        public sealed class Upload
        {
            public string ContentType;
            public byte[] Bytes;
        }

        /// <summary>Only what a visitor may already see: a shown speaker's photo or CV, or the logo of a company marked to show.</summary>
        public static Upload Media(int id)
        {
            var setting = ConfigurationManager.ConnectionStrings["AIEConnectionString"];
            if (setting == null) return null;
            using (var db = new SqlConnection(new SqlConnectionStringBuilder(setting.ConnectionString) { ConnectTimeout = 5 }.ConnectionString))
            using (var cmd = new SqlCommand(
                @"SELECT f.content_type, f.bytes FROM dbo.site_files f
                   WHERE f.id = @id AND (EXISTS (SELECT 1 FROM dbo.Speakers s WHERE s.IsActive = 1 AND (s.ImagePath = @path OR s.CvPdfPath = @path))
                                      OR EXISTS (SELECT 1 FROM dbo.companies c WHERE c.active = 1 AND c.on_website = 1 AND c.logo_file = f.id))", db) { CommandTimeout = 30 })
            {
                cmd.Parameters.Add("@id", SqlDbType.Int).Value = id;
                cmd.Parameters.Add("@path", SqlDbType.NVarChar, 100).Value = "/api/media/" + id.ToString(CultureInfo.InvariantCulture);
                db.Open();
                using (var r = cmd.ExecuteReader())
                    return r.Read() ? new Upload { ContentType = r.GetString(0), Bytes = (byte[])r.GetValue(1) } : null;
            }
        }
    }
}
