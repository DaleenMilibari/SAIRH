/**
 * SAIRH - Saudi AI in Radiology Platform Local Server (Node.js)
 * Supports HTTPS on port 7198 and HTTP on port 52541.
 * Dynamically merges Master pages and ASPX templates, serves static assets,
 * and provides full interactive mock authentication (Register, Login, Profile)
 * with OWASP PBKDF2-SHA512 password hashing and strong password scheme enforcement.
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');
const querystring = require('querystring');
const crypto = require('crypto');

const BASE_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf'
};

const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password12', 'password123', 'password1234', 'passw0rd', 'p@ssw0rd',
  '12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', '12341234',
  'qwertyui', 'qwerty12', 'qwerty123', 'qwertyuiop', 'admin123', 'admin@123', 'welcome123',
  'sairh2026', 'sairh123', 'sairh@2026', 'sairh2026!', 'radiology', 'radiology1', 'radiology2026'
]);

// In-memory mock user database with hashed password storage
const USERS_FILE = path.join(BASE_DIR, 'mock_users.json');
let DEV_USERS = {};

// Database Connection (SQL Server on localhost:14333) & Dynamic Data Providers
let sql = null;
let dbPool = null;

try {
  sql = require('mssql');
} catch (e) {
  console.info("[SAIRH DB] 'mssql' package not installed in Node.js. Running in local fallback storage mode.");
}

function getDbConfigCandidates() {
  const candidates = [];

  // 1. Try reading Web.config
  const webConfigPath = path.join(BASE_DIR, 'Web.config');
  if (fs.existsSync(webConfigPath)) {
    try {
      const content = fs.readFileSync(webConfigPath, 'utf8');
      const m = content.match(/name=["']AIEConnectionString["']\s+connectionString=["']([^"']+)["']/i);
      if (m) {
        const parts = {};
        m[1].split(';').forEach(p => {
          const idx = p.indexOf('=');
          if (idx > -1) parts[p.slice(0, idx).trim().toLowerCase()] = p.slice(idx + 1).trim();
        });
        const serverRaw = parts['server'] || parts['data source'] || 'localhost';
        let host = serverRaw;
        let port = 14333;
        if (host.includes(',')) {
          const split = host.split(',');
          host = split[0].trim();
          port = parseInt(split[1].trim(), 10) || 14333;
        } else if (host.includes(':')) {
          const split = host.split(':');
          host = split[0].trim();
          port = parseInt(split[1].trim(), 10) || 14333;
        }
        candidates.push({
          user: parts['user id'] || parts['uid'] || 'sa',
          password: parts['password'] || parts['pwd'] || '',
          server: host,
          port: port,
          database: parts['database'] || parts['initial catalog'] || 'SAIRH',
          options: { trustServerCertificate: true, encrypt: false, connectTimeout: 4000 }
        });
      }
    } catch (e) {}
  }

  // 2. Default SAIRH config on 14333
  candidates.push({
    user: 'sa',
    password: process.env.SA_PASSWORD || '',
    server: process.env.DB_SERVER || 'localhost',
    port: parseInt(process.env.DB_PORT || '14333', 10),
    database: process.env.DB_DATABASE || 'SAIRH',
    options: { trustServerCertificate: true, encrypt: false, connectTimeout: 4000 }
  });

  // 3. Fallback database name SAIRH_DB
  candidates.push({
    user: 'sa',
    password: process.env.SA_PASSWORD || 'SairhPass2026!',
    server: 'localhost',
    port: 14333,
    database: 'SAIRH_DB',
    options: { trustServerCertificate: true, encrypt: false, connectTimeout: 4000 }
  });

  return candidates;
}

let connectingPromise = null;
async function getDbPool() {
  if (dbPool && dbPool.connected) return dbPool;
  if (connectingPromise) return connectingPromise;

  connectingPromise = (async () => {
    if (!sql) {
      try { sql = require('mssql'); } catch (e) { return null; }
    }
    const candidates = getDbConfigCandidates();
    for (const cfg of candidates) {
      try {
        const pool = await new sql.ConnectionPool(cfg).connect();
        dbPool = pool;
        console.log(`[SAIRH DB] Connected successfully to SQL Server (${cfg.server}:${cfg.port}/${cfg.database})!`);
        syncMockUsersToDatabase(pool).catch(() => {});
        return dbPool;
      } catch (err) {
        // try next candidate
      }
    }
    return null;
  })();

  try {
    const res = await connectingPromise;
    connectingPromise = null;
    return res;
  } catch (err) {
    connectingPromise = null;
    return null;
  }
}

// Initial connection attempt on startup
if (sql) {
  getDbPool().catch(err => {
    console.warn('[SAIRH DB] Initial connection notice:', err.message);
  });
}

function computeInitials(name) {
  if (!name || typeof name !== 'string') return 'SP';
  const clean = name.replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Eng\.|د\.|أ\.|م\.|بروفيسور\.)\s*/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return 'SP';
}

// One dataset row per SESSION comes from the DB / speakers.json. A speaker with several
// lectures must appear once, with all of their lectures, so group rows by speaker.
function groupSpeakerSessions(list) {
  const groups = new Map();
  (list || []).forEach(row => {
    const key = (row.SpeakerID !== undefined && row.SpeakerID !== null && row.SpeakerID !== '')
      ? 'id:' + row.SpeakerID
      : 'nm:' + String(row.FullNameEn || row.Name || '').trim().toLowerCase();
    const sess = {
      SessionID: row.SessionID,
      LectureTitleEn: row.LectureTitleEn, LectureTitleAr: row.LectureTitleAr, LectureTitle: row.LectureTitle,
      Track: row.Track, TrackNameEn: row.TrackNameEn, TrackNameAr: row.TrackNameAr, TrackName: row.TrackName,
      RoomEn: row.RoomEn, RoomAr: row.RoomAr, DayNumber: row.DayNumber,
      StartTime: row.StartTime, EndTime: row.EndTime, StartDateTime: row.StartDateTime,
      SessionRoleEn: row.SessionRoleEn, SessionRoleAr: row.SessionRoleAr
    };
    const hasLecture = !!(sess.LectureTitleEn || sess.LectureTitleAr || sess.LectureTitle);
    let g = groups.get(key);
    if (!g) {
      g = Object.assign({}, row, { Sessions: [] });
      groups.set(key, g);
    }
    const dup = g.Sessions.some(x =>
      (x.SessionID !== undefined && x.SessionID !== null && x.SessionID === sess.SessionID) ||
      ((x.LectureTitleEn || '') === (sess.LectureTitleEn || '') && (x.LectureTitleAr || '') === (sess.LectureTitleAr || '') && (x.StartDateTime || '') === (sess.StartDateTime || '')));
    if (hasLecture && !dup) g.Sessions.push(sess);
  });
  return Array.from(groups.values()).map(g => {
    g.Sessions.sort((a, b) => String(a.StartDateTime || a.DayNumber || '').localeCompare(String(b.StartDateTime || b.DayNumber || '')) ||
                              String(a.StartTime || '').localeCompare(String(b.StartTime || '')));
    return g;
  });
}

// Sessions of a (grouped) speaker; falls back to the row itself when it carries no Sessions list.
function speakerSessionsOf(sp) {
  return (Array.isArray(sp.Sessions) && sp.Sessions.length) ? sp.Sessions : [sp];
}

async function getLiveSpeakersDataset() {
  const ds = await getLiveSpeakersDatasetRaw();
  return Object.assign({}, ds, { speakers: groupSpeakerSessions(ds.speakers) });
}

async function getLiveSpeakersDatasetRaw() {
  const pool = await getDbPool();
  if (pool && sql) {
    try {
      const query = `
        IF OBJECT_ID(N'[dbo].[vw_SummitSpeakers]', N'V') IS NOT NULL
        BEGIN
            SELECT * FROM [dbo].[vw_SummitSpeakers] ORDER BY [Sorting] ASC, [SpeakerID] ASC;
        END
        ELSE IF OBJECT_ID(N'[dbo].[Sessions]', N'U') IS NOT NULL
        BEGIN
            SELECT s.*, 
                   sess.[SessionID],
                   sess.[TitleEn] AS [LectureTitleEn],
                   sess.[TitleAr] AS [LectureTitleAr],
                   sess.[Track] AS [Track],
                   sess.[TrackNameEn] AS [TrackNameEn],
                   sess.[TrackNameAr] AS [TrackNameAr],
                   sess.[RoomEn], sess.[RoomAr],
                   sess.[DayNumber], sess.[StartTime], sess.[EndTime],
                   sess.[RoleEn] AS [SessionRoleEn], sess.[RoleAr] AS [SessionRoleAr]
            FROM [dbo].[Speakers] s
            LEFT JOIN [dbo].[Sessions] sess ON s.[SpeakerID] = sess.[SpeakerID]
            WHERE s.[IsActive] = 1
            ORDER BY s.[Sorting] ASC, s.[SpeakerID] ASC;
        END
        ELSE
        BEGIN
            SELECT * FROM [dbo].[Speakers] WHERE [IsActive] = 1 ORDER BY [Sorting] ASC, [SpeakerID] ASC;
        END
      `;
      const result = await pool.request().query(query);
      if (result.recordset && result.recordset.length > 0) {
        const liveSpeakers = result.recordset;
        // Asynchronously update speakers.json cache so file fallback is always fresh
        try {
          const speakersJsonPath = path.join(BASE_DIR, 'Content', 'data', 'speakers.json');
          fs.writeFile(speakersJsonPath, JSON.stringify(liveSpeakers, null, 2), 'utf8', () => {});
        } catch (e) {}
        return {
          speakers: liveSpeakers,
          source: 'Live SQL Server database (dbo.vw_SummitSpeakers)',
          fromDb: true
        };
      }
    } catch (err) {
      console.warn('[SAIRH DB] Error querying live speakers from SQL Server:', err.message);
    }
  }

  // Fallback to speakers.json
  const speakersJsonPath = path.join(BASE_DIR, 'Content', 'data', 'speakers.json');
  if (fs.existsSync(speakersJsonPath)) {
    try {
      const spList = JSON.parse(fs.readFileSync(speakersJsonPath, 'utf8'));
      return {
        speakers: spList,
        source: 'static speakers.json cache',
        fromDb: false
      };
    } catch (err) {
      console.error('Error reading speakers.json:', err);
    }
  }
  return { speakers: [], source: 'empty', fromDb: false };
}

async function syncMockUsersToDatabase(pool) {
  if (!pool || !sql) return;
  try {
    for (const [email, u] of Object.entries(DEV_USERS)) {
      if (!u || !email) continue;
      const cleanEmail = email.trim().toLowerCase();
      const chk = await pool.request()
        .input('Email', sql.VarChar, cleanEmail)
        .query('SELECT COUNT(1) AS cnt FROM dbo.Attendees WHERE Email = @Email');

      if (chk.recordset[0].cnt === 0) {
        const passCode = 'PASS-' + Math.floor(100000 + Math.random() * 900000);
        await pool.request()
          .input('FullName', sql.NVarChar, u.fullName || 'Attendee')
          .input('Email', sql.VarChar, cleanEmail)
          .input('MobileNo', sql.VarChar, u.mobile || '')
          .input('PasswordHash', sql.NVarChar, u.passwordHash || '')
          .input('Organization', sql.NVarChar, u.organization || '')
          .input('JobTitle', sql.NVarChar, u.jobTitle || '')
          .input('UserLevel', sql.VarChar, u.role === 'Administrator' ? 'Admin' : 'User')
          .input('PassCode', sql.VarChar, passCode)
          .query(`
            INSERT INTO dbo.Attendees (
              FullName, Email, MobileNo, PasswordHash, Organization, JobTitle,
              UserLevel, PassCode, IsBlocked, IsEmailVerified, SecurityStamp, RegisteredAt, UpdatedAtUtc
            ) VALUES (
              @FullName, @Email, @MobileNo, @PasswordHash, @Organization, @JobTitle,
              @UserLevel, @PassCode, 0, 1, NEWID(), GETDATE(), SYSUTCDATETIME()
            )
          `);
        console.log(`[SAIRH DB] Synced existing account '${cleanEmail}' into SQL Server dbo.Attendees!`);
      }
    }
  } catch (err) {
    console.warn('[SAIRH DB] syncMockUsersToDatabase warning:', err.message);
  }
}

try {
  if (fs.existsSync(USERS_FILE)) {
    DEV_USERS = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  }
} catch (e) {
  DEV_USERS = {};
}

function saveUsers() {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(DEV_USERS, null, 2), 'utf8');
  } catch (e) {
    console.error('Error saving users file:', e);
  }
}

function seedDefaultAccounts() {
  const seeds = [
    {
      email: 'admin@sairh.com',
      fullName: 'SAIRH System Administrator',
      mobile: '+966 50 000 0001',
      organization: 'SAIRH Organizing Committee',
      jobTitle: 'Chief Technology Officer',
      specialty: 'Health AI',
      role: 'Administrator',
      isAdmin: true,
      passwordHash: 'PBKDF2-SHA512$210000$SzIEvmPTW7K3sWS0dszu1Q==$EobVOQGvH3Dd3DMdlrWu8NBA2aN/M+03faGIHFnpIMQ='
    },
    {
      email: 'attendee@sairh.com',
      fullName: 'Dr. Sarah Al-Ahmad',
      mobile: '+966 50 123 4567',
      organization: 'King Faisal Specialist Hospital',
      jobTitle: 'Radiology Consultant',
      specialty: 'Neuroradiology & AI',
      role: 'Attendee',
      isAdmin: false,
      passwordHash: 'PBKDF2-SHA512$210000$OmA5KPTUEKDSf291nAbGMg==$YCg6a7S9ScfG+99qu+MkHMdfknV4ilgG7lyFhyMky5U='
    },
    {
      email: 'speaker@sairh.com',
      fullName: 'Dr. Test Speaker',
      mobile: '+966 50 999 8888',
      organization: 'King Fahad Specialist Hospital Dammam',
      jobTitle: 'Executive Director of Health Informatics',
      specialty: 'Thoracic AI Imaging',
      role: 'Speaker',
      isAdmin: false,
      passwordHash: 'PBKDF2-SHA512$210000$wTKpejY4u7uk1muRJZco7Q==$OXiyio664+V/Rih34Golh/RLpGXrJ/a/T8E99/ApaZ4='
    }
  ];

  let modified = false;
  for (const s of seeds) {
    const k = s.email.toLowerCase();
    if (!DEV_USERS[k]) {
      DEV_USERS[k] = {
        ...s,
        linkedIn: '',
        passwordHistory: [s.passwordHash],
        failedAttempts: 0,
        lockoutUntil: null,
        lastLogin: new Date().toISOString(),
        passwordChangedDate: new Date().toISOString(),
        hasCompletedSurvey: false,
        surveyRoadmap: []
      };
      modified = true;
    } else if (!DEV_USERS[k].passwordHash) {
      DEV_USERS[k].passwordHash = s.passwordHash;
      if (!DEV_USERS[k].passwordHistory) DEV_USERS[k].passwordHistory = [s.passwordHash];
      if (!DEV_USERS[k].role) DEV_USERS[k].role = s.role;
      modified = true;
    }
  }
  if (modified) saveUsers();
}
seedDefaultAccounts();

// -----------------------------------------------------------------------------
// Exhibition Floor Booths & Balanced Recommendation Engine (SAIRH.SiteMap & Survey)
// -----------------------------------------------------------------------------
const ALL_BOOTHS = [];
const BOOTH_COOLDOWNS = {};
const USER_VISITS = {};
const RESET_TOKENS = {};

(function initBooths() {
  const sponsors = [
    { code: "S1", nameEn: "Sponsor Booth S1", nameAr: "جناح الراعي S1", orgEn: "AI Imaging Sponsor", orgAr: "راعي الذكاء الاصطناعي والتصوير", catEn: ["AI & Digital Technology", "Medical Imaging & Radiology", "AI Companies", "New Technology"], catAr: ["الذكاء الاصطناعي والتقنية الرقمية", "التصوير الطبي والأشعة", "شركات الذكاء الاصطناعي", "تقنيات جديدة"], x: 755, y: 195 },
    { code: "S2", nameEn: "Sponsor Booth S2", nameAr: "جناح الراعي S2", orgEn: "Radiology Technology Sponsor", orgAr: "راعي تقنيات الأشعة", catEn: ["Medical Imaging & Radiology", "Healthcare Technology", "Medical Imaging Companies", "Products"], catAr: ["التصوير الطبي والأشعة", "تقنية الرعاية الصحية", "شركات التصوير الطبي", "منتجات وخدمات"], x: 755, y: 235 },
    { code: "S3", nameEn: "Sponsor Booth S3", nameAr: "جناح الراعي S3", orgEn: "Healthcare Innovation Sponsor", orgAr: "راعي الابتكار الصحي", catEn: ["Health Innovation", "Healthcare Technology", "Healthcare Organizations", "Healthcare Solutions"], catAr: ["الابتكار الصحي", "تقنية الرعاية الصحية", "المنظمات الصحية", "حلول الرعاية الصحية"], x: 755, y: 275 },
    { code: "S4", nameEn: "Sponsor Booth S4", nameAr: "جناح الراعي S4", orgEn: "AI Solutions Sponsor", orgAr: "راعي حلول الذكاء الاصطناعي", catEn: ["AI & Digital Technology", "AI Companies", "Healthcare Technology", "New Technology"], catAr: ["الذكاء الاصطناعي والتقنية الرقمية", "شركات الذكاء الاصطناعي", "تقنية الرعاية الصحية", "تقنيات جديدة"], x: 755, y: 315 },
    { code: "S5", nameEn: "Sponsor Booth S5", nameAr: "جناح الراعي S5", orgEn: "Medical Imaging Sponsor", orgAr: "راعي التصوير الطبي", catEn: ["Medical Imaging & Radiology", "Medical Imaging Companies", "Products", "New Technology"], catAr: ["التصوير الطبي والأشعة", "شركات التصوير الطبي", "منتجات وخدمات", "تقنيات جديدة"], x: 755, y: 355 },
    { code: "S6", nameEn: "Sponsor Booth S6", nameAr: "جناح الراعي S6", orgEn: "University Partner", orgAr: "الشريك الأكاديمي والجامعي", catEn: ["Research & Education", "Universities & Colleges", "Research", "Networking"], catAr: ["البحث والتعليم", "الجامعات والكليات", "أبحاث سريرية", "تواصل مهني"], x: 755, y: 395 },
    { code: "S7", nameEn: "Sponsor Booth S7", nameAr: "جناح الراعي S7", orgEn: "Health Organization Partner", orgAr: "شريك المنظمات الصحية", catEn: ["Health Innovation", "Healthcare Organizations", "Healthcare Solutions", "Networking"], catAr: ["الابتكار الصحي", "المنظمات الصحية", "حلول الرعاية الصحية", "تواصل مهني"], x: 755, y: 435 },
    { code: "S8", nameEn: "Sponsor Booth S8", nameAr: "جناح الراعي S8", orgEn: "Medical Technology Sponsor", orgAr: "راعي التقنيات الطبية المتقدمة", catEn: ["Healthcare Technology", "Medical Imaging & Radiology", "Medical Imaging Companies", "Products"], catAr: ["تقنية الرعاية الصحية", "التصوير الطبي والأشعة", "شركات التصوير الطبي", "منتجات وخدمات"], x: 920, y: 115 },
    { code: "S9", nameEn: "Sponsor Booth S9", nameAr: "جناح الراعي S9", orgEn: "AI Healthcare Sponsor", orgAr: "راعي الذكاء الاصطناعي الصحي", catEn: ["AI & Digital Technology", "Health Innovation", "AI Companies", "Healthcare Solutions"], catAr: ["الذكاء الاصطناعي والتقنية الرقمية", "الابتكار الصحي", "شركات الذكاء الاصطناعي", "حلول الرعاية الصحية"], x: 920, y: 155 },
    { code: "S10", nameEn: "Sponsor Booth S10", nameAr: "جناح الراعي S10", orgEn: "Startup Sponsor", orgAr: "راعي الشركات الناشئة والريادة", catEn: ["Startups & Innovation", "Startups", "Innovation", "Networking"], catAr: ["الشركات الناشئة والابتكار", "الشركات الناشئة", "ابتكار وتقنيات واعدة", "تواصل مهني"], x: 920, y: 195 },
    { code: "S11", nameEn: "Sponsor Booth S11", nameAr: "جناح الراعي S11", orgEn: "Digital Health Sponsor", orgAr: "راعي الصحة الرقمية", catEn: ["AI & Digital Technology", "Health Innovation", "Healthcare Technology", "New Technology"], catAr: ["الذكاء الاصطناعي والتقنية الرقمية", "الابتكار الصحي", "تقنية الرعاية الصحية", "تقنيات جديدة"], x: 920, y: 235 },
    { code: "S12", nameEn: "Sponsor Booth S12", nameAr: "جناح الراعي S12", orgEn: "Research Partner", orgAr: "الشريك البحثي الوطني", catEn: ["Research & Education", "Universities & Colleges", "Research", "Networking"], catAr: ["البحث والتعليم", "الجامعات والكليات", "أبحاث سريرية", "تواصل مهني"], x: 920, y: 275 },
    { code: "S13", nameEn: "Sponsor Booth S13", nameAr: "جناح الراعي S13", orgEn: "Clinical Technology Sponsor", orgAr: "راعي التقنيات السريرية", catEn: ["Medical Imaging & Radiology", "Healthcare Organizations", "Healthcare Solutions", "Products"], catAr: ["التصوير الطبي والأشعة", "المنظمات الصحية", "حلول الرعاية الصحية", "منتجات وخدمات"], x: 920, y: 315 },
    { code: "S14", nameEn: "Sponsor Booth S14", nameAr: "جناح الراعي S14", orgEn: "Innovation Sponsor", orgAr: "راعي الابتكار المستقبلي", catEn: ["Startups & Innovation", "Health Innovation", "Innovation", "New Technology"], catAr: ["الشركات الناشئة والابتكار", "الابتكار الصحي", "ابتكار وتقنيات واعدة", "تقنيات جديدة"], x: 920, y: 355 },
    { code: "S15", nameEn: "Sponsor Booth S15", nameAr: "جناح الراعي S15", orgEn: "AI Research Sponsor", orgAr: "راعي أبحاث الذكاء الاصطناعي", catEn: ["AI & Digital Technology", "Research & Education", "AI Companies", "Research"], catAr: ["الذكاء الاصطناعي والتقنية الرقمية", "البحث والتعليم", "شركات الذكاء الاصطناعي", "أبحاث سريرية"], x: 920, y: 395 }
  ];

  sponsors.forEach((s, idx) => {
    ALL_BOOTHS.push({
      id: idx + 1,
      boothCode: s.code,
      nameEn: s.nameEn,
      nameAr: s.nameAr,
      organizationEn: s.orgEn,
      organizationAr: s.orgAr,
      type: "SponsorBooth",
      hallEn: "Sponsor Hall",
      hallAr: "قاعة الرعاة والشركاء",
      categoriesEn: s.catEn,
      categoriesAr: s.catAr,
      projectedAvgMinutes: 5,
      x: s.x,
      y: s.y
    });
  });

  const resCatEn = [
    ["AI & Digital Technology", "Research & Education", "Research Displays", "Research"],
    ["Medical Imaging & Radiology", "Research & Education", "Research Displays", "Research"],
    ["Health Innovation", "Research & Education", "Research Displays", "Research"],
    ["AI & Digital Technology", "Medical Imaging & Radiology", "Research Displays", "New Technology"],
    ["Healthcare Technology", "Health Innovation", "Research Displays", "Healthcare Solutions"],
    ["AI & Digital Technology", "Research & Education", "Research Displays", "New Technology"]
  ];
  const resCatAr = [
    ["الذكاء الاصطناعي والتقنية الرقمية", "البحث والتعليم", "منصات عرض الأبحاث", "أبحاث سريرية"],
    ["التصوير الطبي والأشعة", "البحث والتعليم", "منصات عرض الأبحاث", "أبحاث سريرية"],
    ["الابتكار الصحي", "البحث والتعليم", "منصات عرض الأبحاث", "أبحاث سريرية"],
    ["الذكاء الاصطناعي والتقنية الرقمية", "التصوير الطبي والأشعة", "منصات عرض الأبحاث", "تقنيات جديدة"],
    ["تقنية الرعاية الصحية", "الابتكار الصحي", "منصات عرض الأبحاث", "حلول الرعاية الصحية"],
    ["الذكاء الاصطناعي والتقنية الرقمية", "البحث والتعليم", "منصات عرض الأبحاث", "تقنيات جديدة"]
  ];

  for (let i = 1; i <= 30; i++) {
    let x, y;
    if (i <= 12) { x = 90 + (i - 1) * 50; y = 35; }
    else if (i <= 18) { x = 35; y = 70 + (i - 13) * 28; }
    else { x = 90 + (i - 19) * 50; y = 220; }

    const catIdx = (i - 1) % 6;
    ALL_BOOTHS.push({
      id: 15 + i,
      boothCode: `R${i}`,
      nameEn: `Research Display R${i}`,
      nameAr: `شاشة عرض أبحاث R${i}`,
      organizationEn: `Academic & Clinical Research ${i}`,
      organizationAr: `الأبحاث الأكاديمية والسريرية ${i}`,
      type: "ResearchScreen",
      hallEn: "Research Screen Hall",
      hallAr: "قاعة شاشات الأبحاث",
      categoriesEn: resCatEn[catIdx],
      categoriesAr: resCatAr[catIdx],
      projectedAvgMinutes: 5,
      x,
      y
    });
  }
})();

const BOOTH_VISITS_LOG = [];
let SUMMIT_SETTINGS = {
  titleEn: "Saudi AI in Radiology & Healthcare Summit 2026",
  titleAr: "ملتقى الذكاء الاصطناعي في الأشعة والرعاية الصحية 2026",
  startDate: "2027-03-28",
  endDate: "2027-03-29",
  venueEn: "Crowne Plaza RDC Hotel & Convention, Riyadh",
  venueAr: "فندق كراون بلازا آر دي سي ومركز المؤتمرات، الرياض"
};

function calculateRecommendations(interests = [], boothTypes = [], goals = [], boothCount = 5) {
  const normInterests = (Array.isArray(interests) ? interests : [interests]).map(s => String(s).toLowerCase().trim());
  const normTypes = (Array.isArray(boothTypes) ? boothTypes : [boothTypes]).map(s => String(s).toLowerCase().trim());
  const normGoals = (Array.isArray(goals) ? goals : [goals]).map(s => String(s).toLowerCase().trim());
  let count = parseInt(boothCount, 10);
  if (isNaN(count) || count <= 0) count = 5;

  const scored = ALL_BOOTHS.map(b => {
    let score = 0;
    const catEn = b.categoriesEn.map(c => c.toLowerCase());
    score += catEn.filter(c => normInterests.includes(c)).length * 3;
    score += catEn.filter(c => normTypes.includes(c)).length * 2;
    score += catEn.filter(c => normGoals.includes(c)).length;

    if (b.type === 'ResearchScreen') {
      if (normTypes.some(t => t.includes('research'))) score += 5;
      if (normInterests.some(i => i.includes('research'))) score += 3;
      if (normGoals.some(g => g.includes('research'))) score += 3;
    }
    return { ...b, matchScore: score };
  });

  const matchingSponsors = scored.filter(b => b.type === 'SponsorBooth' && b.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore || a.id - b.id);
  const matchingResearch = scored.filter(b => b.type === 'ResearchScreen' && b.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore || a.id - b.id);

  const recommended = [];
  if (count >= 2 && matchingSponsors.length > 0 && matchingResearch.length > 0) {
    recommended.push(matchingSponsors[0]);
    recommended.push(matchingResearch[0]);
  } else if (count === 1) {
    const best = [...scored].filter(b => b.matchScore > 0).sort((a, b) => b.matchScore - a.matchScore)[0];
    if (best) recommended.push(best);
  }

  const recCodes = new Set(recommended.map(r => r.boothCode));
  const remaining = scored.filter(b => b.matchScore > 0 && !recCodes.has(b.boothCode))
    .sort((a, b) => b.matchScore - a.matchScore || (b.type === 'ResearchScreen' ? 0 : 1) || a.id - b.id);

  for (const b of remaining) {
    if (recommended.length >= count) break;
    recommended.push(b);
    recCodes.add(b.boothCode);
  }

  if (recommended.length < count) {
    const fallbacks = scored.filter(b => !recCodes.has(b.boothCode))
      .sort((a, b) => b.matchScore - a.matchScore || (b.type === 'ResearchScreen' ? 0 : 1) || a.id - b.id);
    for (const b of fallbacks) {
      if (recommended.length >= count) break;
      recommended.push(b);
      recCodes.add(b.boothCode);
    }
  }

  return recommended.sort((a, b) => b.matchScore - a.matchScore);
}

function getMapStatus(email = '', isArabic = false) {
  const normEmail = (email || '').trim().toLowerCase();
  const userRoadmap = normEmail && DEV_USERS[normEmail] ? (DEV_USERS[normEmail].surveyRoadmap || []) : [];
  const roadmapSet = new Set(userRoadmap);

  const visitedSet = new Set(
    normEmail && USER_VISITS[normEmail] ? Array.from(USER_VISITS[normEmail]) :
    (normEmail && DEV_USERS[normEmail] && DEV_USERS[normEmail].visitedBooths ? DEV_USERS[normEmail].visitedBooths : [])
  );

  const nowSec = Date.now() / 1000;
  return ALL_BOOTHS.map(b => {
    const lastScanned = BOOTH_COOLDOWNS[b.boothCode] || 0;
    const elapsed = nowSec - lastScanned;
    const isBusy = elapsed < 300;
    const remaining = isBusy ? Math.floor(300 - elapsed) : 0;

    return {
      boothCode: b.boothCode,
      name: isArabic ? b.nameAr : b.nameEn,
      organization: isArabic ? b.organizationAr : b.organizationEn,
      type: b.type,
      hall: isArabic ? b.hallAr : b.hallEn,
      categories: isArabic ? b.categoriesAr : b.categoriesEn,
      status: isBusy ? 1 : 0,
      isVisitedByCurrentUser: visitedSet.has(b.boothCode),
      isRecommended: roadmapSet.has(b.boothCode),
      remainingBusySeconds: remaining
    };
  });
}

function registerScan(boothCode, email = null) {
  const code = (boothCode || '').trim().toUpperCase();
  if (!code) return;
  BOOTH_COOLDOWNS[code] = Date.now() / 1000;
  if (email) {
    const e = email.trim().toLowerCase();
    if (!USER_VISITS[e]) USER_VISITS[e] = new Set();
    USER_VISITS[e].add(code);
    if (DEV_USERS[e]) {
      const v = new Set(DEV_USERS[e].visitedBooths || []);
      v.add(code);
      DEV_USERS[e].visitedBooths = Array.from(v);
      saveUsers();
    }
  }
}

// -----------------------------------------------------------------------------
// Cryptographic Password Hashing (PBKDF2-HMAC-SHA512)
// -----------------------------------------------------------------------------
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const iterations = 210000;
  const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha512');
  return `PBKDF2-SHA512$${iterations}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

// Constant dummy hash computed with 210,000 iterations to mitigate timing attacks on invalid emails
const DUMMY_HASH = 'PBKDF2-SHA512$210000$wTKpejY4u7uk1muRJZco7Q==$OXiyio664+V/Rih34Golh/RLpGXrJ/a/T8E99/ApaZ4=';

function verifyPassword(password, storedHash) {
  if (!password || !storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'PBKDF2-SHA512') return false;
  const iterations = parseInt(parts[1], 10);
  if (isNaN(iterations) || iterations < 1000 || iterations > 1000000) return false;
  try {
    const salt = Buffer.from(parts[2], 'base64');
    const expected = Buffer.from(parts[3], 'base64');
    if (salt.length !== 16 || expected.length !== 32) return false;
    const actual = crypto.pbkdf2Sync(password, salt, iterations, expected.length, 'sha512');
    return crypto.timingSafeEqual(actual, expected);
  } catch (e) {
    return false;
  }
}

function isPasswordInHistory(newPassword, historyArray, max = 3) {
  if (!historyArray || !Array.isArray(historyArray)) return false;
  const recent = historyArray.slice(0, max);
  for (const h of recent) {
    if (verifyPassword(newPassword, h)) return true;
  }
  return false;
}

function hasSequentialRun(s, minLength = 4) {
  if (!s || s.length < minLength) return false;
  let ascCount = 1;
  let descCount = 1;
  for (let i = 1; i < s.length; i++) {
    const prev = s.charCodeAt(i - 1);
    const curr = s.charCodeAt(i);
    const isAlphanumeric = (c) => (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
    if (isAlphanumeric(prev) && isAlphanumeric(curr)) {
      if (curr === prev + 1) {
        ascCount++;
        if (ascCount >= minLength) return true;
      } else {
        ascCount = 1;
      }
      if (curr === prev - 1) {
        descCount++;
        if (descCount >= minLength) return true;
      } else {
        descCount = 1;
      }
    } else {
      ascCount = 1;
      descCount = 1;
    }
  }
  return false;
}

// -----------------------------------------------------------------------------
// Strong Password Scheme Validation
// -----------------------------------------------------------------------------
function validatePasswordStrength(password, email, fullName, isArabic) {
  const errors = [];
  if (!password) {
    errors.push(isArabic ? 'يرجى إدخال كلمة المرور.' : 'Please enter a password.');
    return errors;
  }

  if (password.length < 8) {
    errors.push(isArabic ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' : 'Password must be at least 8 characters long.');
  }
  if (password.length > 128) {
    errors.push(isArabic ? 'يجب ألا تتجاوز كلمة المرور 128 حرفاً.' : 'Password must be 128 characters or fewer.');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push(isArabic ? 'يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل (A-Z).' : 'Password must contain at least one uppercase letter (A-Z).');
  }
  if (!/[a-z]/.test(password)) {
    errors.push(isArabic ? 'يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل (a-z).' : 'Password must contain at least one lowercase letter (a-z).');
  }
  if (!/[0-9]/.test(password)) {
    errors.push(isArabic ? 'يجب أن تحتوي كلمة المرور على رقم واحد على الأقل (0-9).' : 'Password must contain at least one number (0-9).');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push(isArabic ? 'يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل (!@#$%^&*...).' : 'Password must contain at least one special symbol (!@#$%^&*...).');
  }
  if (/(.)\1{3,}/.test(password)) {
    errors.push(isArabic ? 'يجب ألا تحتوي كلمة المرور على أحرف مكررة متتالية (مثل aaaa أو 1111).' : 'Password must not contain repeated characters (e.g. aaaa or 1111).');
  }
  if (hasSequentialRun(password, 4)) {
    errors.push(isArabic ? 'يجب ألا تحتوي كلمة المرور على تسلسلات متتالية سهلة التخمين (مثل 1234 أو abcd).' : 'Password must not contain predictable sequences (e.g. 1234 or abcd).');
  }

  // Common passwords check
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    errors.push(isArabic ? 'كلمة المرور هذه شائعة أو سهلة التخمين. يرجى اختيار كلمة مرور أقوى.' : 'This password is too common or easy to guess. Please choose a stronger one.');
  }

  // Email username check
  if (email) {
    const local = email.split('@')[0];
    if (local && local.length >= 3 && password.toLowerCase().includes(local.toLowerCase())) {
      errors.push(isArabic ? 'يجب ألا تحتوي كلمة المرور على اسم بريدك الإلكتروني.' : 'Password must not contain your email username.');
    }
  }

  // Full name check
  if (fullName) {
    const parts = fullName.split(/[\s\-_]+/);
    for (const p of parts) {
      if (p.length >= 3 && password.toLowerCase().includes(p.toLowerCase())) {
        errors.push(isArabic ? 'يجب ألا تحتوي كلمة المرور على أجزاء من اسمك.' : 'Password must not contain parts of your name.');
        break;
      }
    }
  }

  return errors;
}

function getCookie(req, name) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

// -----------------------------------------------------------------------------
// Enterprise Session Security & HMAC-SHA256 Cookie Signing
// -----------------------------------------------------------------------------
const SESSION_COOKIE_NAME = 'sairh_user';
const SESSION_SECRET = process.env.SESSION_SECRET || 'sairh_enterprise_session_hmac_secret_2026_dev_key';

function signSession(email) {
  const normalized = (email || '').trim().toLowerCase();
  const data = Buffer.from(normalized, 'utf8').toString('base64url');
  const hmac = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${hmac}`;
}

function verifySessionCookie(cookieValue) {
  if (!cookieValue || typeof cookieValue !== 'string') return null;
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  try {
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const email = Buffer.from(data, 'base64url').toString('utf8');
    return email.toLowerCase();
  } catch (e) {
    return null;
  }
}

function buildSessionCookieHeader(req, email, rememberMe = false) {
  const token = signSession(email);
  const isHttps = !!(req && ((req.connection && req.connection.encrypted) || (req.socket && req.socket.encrypted) || (req.headers && req.headers['x-forwarded-proto'] === 'https')));
  let header = `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax`;
  if (rememberMe) {
    header += '; Max-Age=2592000'; // 30 days
  }
  if (isHttps) {
    header += '; Secure';
  }
  return header;
}

function buildClearSessionCookieHeader(req) {
  const isHttps = !!(req && ((req.connection && req.connection.encrypted) || (req.socket && req.socket.encrypted) || (req.headers && req.headers['x-forwarded-proto'] === 'https')));
  let header = `${SESSION_COOKIE_NAME}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax`;
  if (isHttps) {
    header += '; Secure';
  }
  return header;
}

function escapeRegExp(str) {
  if (!str) return '';
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const LETTERS_ONLY_REGEX = /^[a-zA-Z\u0600-\u06FF\s]+$/;
const SAFE_EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
const LINKEDIN_REGEX = /^https?:\/\/([a-zA-Z0-9-]+\.)?linkedin\.com\/(in|company|pub|school)\/[a-zA-Z0-9_/%-]+(?:\?[a-zA-Z0-9_=&%-]+)?$/i;

function validateLettersOnly(val, minLen = 0, maxLen = 150) {
  if (!val || typeof val !== 'string') return minLen === 0;
  const trimmed = val.trim();
  if (minLen > 0 && trimmed.length < minLen) return false;
  if (maxLen > 0 && trimmed.length > maxLen) return false;
  return LETTERS_ONLY_REGEX.test(trimmed);
}

function sanitizeLettersOnly(val, maxLen = 150) {
  if (!val || typeof val !== 'string') return '';
  let cleaned = val.replace(/[^a-zA-Z\u0600-\u06FF\s]/g, '');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  if (maxLen > 0) cleaned = cleaned.slice(0, maxLen);
  return cleaned;
}

function validateEmailAddress(email) {
  if (!email || typeof email !== 'string') return false;
  const clean = email.trim();
  if (clean.length < 5 || clean.length > 100) return false;
  // Disallow injection characters: quotes, angle brackets, newlines, null bytes, backslashes, semicolons
  if (/[<>"'\\\r\n\0;]/.test(clean)) return false;
  return SAFE_EMAIL_REGEX.test(clean);
}

function sanitizeInput(val, maxLen = 200) {
  if (!val || typeof val !== 'string') return '';
  // Strip null bytes and ASCII control characters except tab and newline
  let cleaned = val.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  // Unicode normalization (NFKC)
  try { cleaned = cleaned.normalize('NFKC'); } catch (_) {}
  // Strip dangerous tag brackets to prevent stored HTML/XSS injection
  cleaned = cleaned.replace(/[<>]/g, '');
  cleaned = cleaned.trim();
  if (maxLen > 0) {
    cleaned = cleaned.slice(0, maxLen);
  }
  return cleaned;
}

function splitPhoneNumber(phone) {
  if (!phone || typeof phone !== 'string') return { countryCode: '+966', nationalNumber: '' };
  let p = phone.trim();
  // Normalize Arabic/Persian digits
  p = p.replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x0660))
       .replace(/[\u06F0-\u06F9]/g, c => String(c.charCodeAt(0) - 0x06F0));

  // Common international calling codes
  const codes = ['+966', '+971', '+965', '+973', '+974', '+968', '+20', '+962', '+961', '+964', '+967', '+44', '+1', '+49', '+33', '+90', '+91', '+92', '+60', '+65', '+61'];
  for (const code of codes) {
    if (p.startsWith(code)) {
      return { countryCode: code, nationalNumber: p.substring(code.length).replace(/^0+/, '') };
    }
  }

  // Saudi local format (05XXXXXXXX -> 5XXXXXXXX)
  if (/^0?5\d{8}$/.test(p)) {
    return { countryCode: '+966', nationalNumber: p.replace(/^0/, '') };
  }

  if (p.startsWith('+')) {
    return { countryCode: '', nationalNumber: p };
  }

  return { countryCode: '+966', nationalNumber: p.replace(/^0+/, '') };
}

function formatDisplayPhone(mobile) {
  if (!mobile) return '-';
  const clean = String(mobile).trim();
  if (!clean || clean === '-') return '-';
  if (clean.startsWith('+')) {
    const split = splitPhoneNumber(clean);
    if (split.countryCode && split.nationalNumber) {
      if (split.countryCode === '+966' && split.nationalNumber.length === 9) {
        return `+966 ${split.nationalNumber.slice(0, 2)} ${split.nationalNumber.slice(2, 5)} ${split.nationalNumber.slice(5)}`;
      }
      return `${split.countryCode} ${split.nationalNumber}`;
    }
    return clean;
  }
  if (/^0?5\d{8}$/.test(clean)) {
    const digits = clean.replace(/^0/, '');
    return `+966 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  return clean;
}

function normalizeAndValidatePhone(countryCode, nationalNumber, isArabic = false) {
  countryCode = (countryCode || '').trim();
  let raw = (nationalNumber || '').trim();

  if (!raw) {
    return { valid: true, fullPhone: '', error: null };
  }

  // Convert Arabic/Persian digits
  raw = raw.replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x0660))
           .replace(/[\u06F0-\u06F9]/g, c => String(c.charCodeAt(0) - 0x06F0));

  // Strip spaces, dashes, parentheses
  let digits = raw.replace(/[\s\-()]/g, '');

  // Strip duplicate country prefix in national number
  if (countryCode && countryCode.startsWith('+')) {
    const codeNum = countryCode.substring(1);
    if (digits.startsWith(countryCode)) {
      digits = digits.substring(countryCode.length);
    } else if (digits.startsWith(codeNum)) {
      digits = digits.substring(codeNum.length);
    }
  }

  // Strip leading 0 if country code is selected
  if (countryCode && digits.startsWith('0')) {
    digits = digits.substring(1);
  }

  // Validate only digits remain (or leading + for custom)
  if (countryCode) {
    if (!/^\d+$/.test(digits)) {
      return {
        valid: false,
        fullPhone: '',
        error: isArabic ? 'يجب أن يحتوي رقم الجوال على أرقام فقط.' : 'Phone number must contain digits only.'
      };
    }
  } else {
    // Custom/other
    if (!/^\+?\d+$/.test(digits)) {
      return {
        valid: false,
        fullPhone: '',
        error: isArabic ? 'يرجى إدخال رقم هاتف دولي صحيح يتضمن رمز الدولة (+...)' : 'Please enter a valid international phone number (+...)'
      };
    }
  }

  // Validate according to country
  if (countryCode === '+966') {
    if (!/^5\d{8}$/.test(digits)) {
      return {
        valid: false,
        fullPhone: '',
        error: isArabic
          ? 'يرجى إدخال رقم جوال سعودي صحيح يتكون من 9 أرقام ويبدأ بـ 5 (مثال: 501234567).'
          : 'Please enter a valid 9-digit Saudi mobile starting with 5 (e.g. 50 123 4567).'
      };
    }
    return { valid: true, fullPhone: '+966' + digits, error: null };
  }

  if (countryCode) {
    const combined = countryCode + digits;
    if (!/^\+[1-9]\d{6,14}$/.test(combined)) {
      return {
        valid: false,
        fullPhone: '',
        error: isArabic ? 'يرجى إدخال رقم هاتف دولي صالح يتراوح طوله بين 7 و 15 رقماً.' : 'Please enter a valid international phone number (7 to 15 digits).'
      };
    }
    return { valid: true, fullPhone: combined, error: null };
  }

  // Custom
  const full = digits.startsWith('+') ? digits : '+' + digits;
  if (!/^\+[1-9]\d{6,14}$/.test(full)) {
    return {
      valid: false,
      fullPhone: '',
      error: isArabic ? 'يرجى إدخال رقم هاتف دولي صالح يتضمن مفتاح الدولة.' : 'Please enter a valid international phone number with country code.'
    };
  }
  return { valid: true, fullPhone: full, error: null };
}

function validateLinkedInUrl(url) {
  if (!url || typeof url !== 'string') return { valid: true, url: '' };
  let clean = url.trim();
  if (!clean) return { valid: true, url: '' };

  // Reject dangerous protocols and characters outright to prevent stored/DOM XSS
  if (/^(?:javascript|data|vbscript|file|about|blob):/i.test(clean) || /[<>"';(){}[\]\\]/.test(clean)) {
    return { valid: false, url: '' };
  }

  if (!/^https?:\/\//i.test(clean)) {
    if (/^(?:www\.)?linkedin\.com/i.test(clean) || /^in\//i.test(clean)) {
      clean = 'https://' + (clean.startsWith('in/') ? 'linkedin.com/' + clean : clean);
    } else if (clean.indexOf('/') === -1 && !clean.includes('.')) {
      clean = 'https://linkedin.com/in/' + clean;
    } else {
      clean = 'https://' + clean;
    }
  }

  if (clean.length > 300) return { valid: false, url: '' };
  if (!LINKEDIN_REGEX.test(clean)) return { valid: false, url: '' };

  return { valid: true, url: clean };
}

function getSafeReturnUrl(returnUrl, fallbackUrl) {
  if (!returnUrl || typeof returnUrl !== 'string') return fallbackUrl;
  const trimmed = returnUrl.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\') && !trimmed.includes(':') && !/[\r\n]/.test(trimmed)) {
    return trimmed;
  }
  return fallbackUrl;
}

function render403AccessDenied(isAr) {
  const title = isAr ? '403 - الوصول محظور | أمن النظام' : '403 - Forbidden | Security Protected';
  const heading = isAr ? '403 - تم حظر الوصول' : '403 - Access Denied';
  const msg1 = isAr ? 'لا تملك صلاحيات المشرف للوصول إلى هذه اللوحة الإدارية.' : 'You do not have administrative privileges to access this control panel.';
  const msg2 = isAr ? 'تم منع التصفح القسري المباشر (Forced Browsing) وفقاً لمعايير التحكم في الوصول OWASP BAC.' : 'Forced browsing to administrative endpoints is strictly blocked in accordance with OWASP Broken Access Control (BAC) standards.';
  const loginText = isAr ? 'تسجيل الدخول كمشرف' : 'Sign in as Administrator';
  const homeText = isAr ? 'العودة للصفحة الرئيسية' : 'Return to Summit Home';
  const loginUrl = isAr ? '/Ar_Sa/Login' : '/Login';
  const homeUrl = isAr ? '/Ar_Sa/' : '/';
  const dir = isAr ? 'dir="rtl"' : '';

  return `<!DOCTYPE html>
<html lang="${isAr ? 'ar' : 'en'}" ${dir}>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body {
      background: #0a0f1d;
      color: #fff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      margin: 0;
      padding: 20px;
      box-sizing: border-box;
    }
    .card {
      max-width: 520px;
      width: 100%;
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid rgba(239, 68, 68, 0.4);
      border-radius: 20px;
      padding: 40px 30px;
      text-align: center;
      box-shadow: 0 20px 50px rgba(0,0,0,0.6);
      backdrop-filter: blur(16px);
    }
    .badge {
      display: inline-block;
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
      border: 1px solid rgba(239, 68, 68, 0.4);
      margin-bottom: 16px;
    }
    h1 {
      color: #f87171;
      font-size: 1.8rem;
      margin: 0 0 12px;
    }
    p {
      color: #cbd5e1;
      font-size: 0.95rem;
      line-height: 1.6;
      margin: 0 0 16px;
    }
    .note {
      color: #94a3b8;
      font-size: 0.85rem;
      background: rgba(255,255,255,0.04);
      padding: 10px;
      border-radius: 10px;
      margin-bottom: 24px;
    }
    .links a {
      color: #38bdf8;
      text-decoration: none;
      font-weight: 600;
      margin: 0 10px;
    }
    .links a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">OWASP BAC Protection</div>
    <h1>${heading}</h1>
    <p>${msg1}</p>
    <div class="note">${msg2}</div>
    <div class="links">
      <a href="${loginUrl}">${loginText}</a> |
      <a href="${homeUrl}">${homeText}</a>
    </div>
  </div>
</body>
</html>`;
}

async function parseAspx(aspxPath, relativeUrl, options = {}) {
  if (!fs.existsSync(aspxPath)) return null;

  const {
    user = null,
    errorAlert = null,
    successAlert = null,
    formData = {},
    resetSuccessUrl = null,
    invalidToken = false,
    resetDone = false
  } = options;
  let aspxContent = fs.readFileSync(aspxPath, 'utf8');

  // Remove server-side comments <%-- ... --%>
  aspxContent = aspxContent.replace(/<%--[\s\S]*?--%>/g, '');

  // Check for MasterPageFile
  const masterMatch = aspxContent.match(/MasterPageFile=["']([^"']+)["']/i);
  let rendered = aspxContent;

  if (masterMatch) {
    const masterRel = masterMatch[1].replace('~/', '').replace(/\\/g, '/');
    const masterPath = path.normalize(path.join(BASE_DIR, masterRel));
    if (fs.existsSync(masterPath)) {
      rendered = fs.readFileSync(masterPath, 'utf8');
    }
  }

  // Remove comments from master
  rendered = rendered.replace(/<%--[\s\S]*?--%>/g, '');

  // Extract head and main content
  let headContent = '';
  const headMatch = aspxContent.match(/<asp:Content[^>]*ContentPlaceHolderID=["']head["'][^>]*>([\s\S]*?)<\/asp:Content>/i);
  if (headMatch) headContent = headMatch[1];

  let mainContent = '';
  const mainMatch = aspxContent.match(/<asp:Content[^>]*ContentPlaceHolderID=["']ContentPlaceHolder1["'][^>]*>([\s\S]*?)<\/asp:Content>/i);
  if (mainMatch) {
    mainContent = mainMatch[1];
  } else if (!masterMatch) {
    mainContent = aspxContent;
  }

  // Inject into placeholders
  rendered = rendered.replace(/<asp:ContentPlaceHolder[^>]*ID=["']head["'][^>]*>[\s\S]*?<\/asp:ContentPlaceHolder>/gi, () => headContent);
  rendered = rendered.replace(/<asp:ContentPlaceHolder[^>]*ID=["']ContentPlaceHolder1["'][^>]*>[\s\S]*?<\/asp:ContentPlaceHolder>/gi, () => mainContent);

  // Convert <form ... runat="server"> to <form ... method="post" action="">
  rendered = rendered.replace(/<form\b([^>]*)runat=["']server["']([^>]*)>/gi, '<form$1method="post" action="" novalidate="novalidate"$2>');

  // Resolve dates and expressions
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const todayIso = `${year}-${month}-${day}`;

  rendered = rendered.replace(/<%=\s*ResolveUrl\(["']~?\/([^"']+)["']\)\s*%>/g, '/$1');
  rendered = rendered.replace(/<%=\s*ResolveUrl\(["']([^"']+)["']\)\s*%>/g, '/$1');
  rendered = rendered.replace(/<%=\s*HttpUtility\.JavaScriptStringEncode\([^%]*\)\s*%>/g, ''); // no database here, so no database error
  rendered = rendered.replace(/<%=\s*DateTime\.Now\.Year\.ToString\(\)\s*%>/g, String(year));
  rendered = rendered.replace(/<%=\s*IsLoadedFromDatabase\s*\?\s*"true"\s*:\s*"false"\s*%>/g, 'false'); // the stand-in reads the JSON file, not the database
  rendered = rendered.replace(/<%=\s*DateTime\.Today\.ToString\([^)]*\)\s*%>/gi, todayIso);
  rendered = rendered.replace(/<%=\s*DateTime\.Now\.ToString\([^)]*\)\s*%>/gi, todayIso);
  rendered = rendered.replace(/<%=\s*DateTime\.(?:Today|Now)(?:\.ToString\([^)]*\))?\s*%>/gi, todayIso);

  // Replace ClientID expressions
  rendered = rendered.replace(/<%=\s*([a-zA-Z0-9_]+)\.ClientID\s*%>/g, '$1');

  // Remove ScriptManager & directives
  rendered = rendered.replace(/<%@[\s\S]*?%>/g, '');
  rendered = rendered.replace(/<asp:ScriptManager[^>]*><\/asp:ScriptManager>/gi, '');
  rendered = rendered.replace(/<asp:ScriptManager[^>]*\/>/gi, '');

  // Handle Literal tags
  rendered = rendered.replace(/<asp:Literal[^>]*ID=["']LitUserName["'][^>]*>[\s\S]*?<\/asp:Literal>/gi, () => {
    return user ? escapeHtml(user.fullName) : 'Attendee';
  });

  // Handle select country code dropdowns
  rendered = rendered.replace(/<select\b([^>]*\bid=["'](DdlCountryCode|DdlEditCountryCode|DdlContactCountryCode)["'][^>]*)>([\s\S]*?)<\/select>/gi, (m, selectAttrs, selectId, optionsHtml) => {
    let desiredCode = '+966';
    if (formData && formData[selectId] !== undefined) {
      desiredCode = formData[selectId];
    } else if (selectId === 'DdlEditCountryCode' && user && user.mobile) {
      desiredCode = splitPhoneNumber(user.mobile).countryCode || '+966';
    } else if (selectId === 'DdlContactCountryCode' && user && user.mobile) {
      desiredCode = splitPhoneNumber(user.mobile).countryCode || '+966';
    }

    let updatedOptions = optionsHtml.replace(/\s*selected(?:=["'][^"']*["'])?/gi, '');
    const valPattern = new RegExp(`(<option\\b[^>]*value=["']${escapeRegExp(desiredCode)}["'][^>]*)>`, 'i');
    if (valPattern.test(updatedOptions)) {
      updatedOptions = updatedOptions.replace(valPattern, '$1 selected="selected">');
    } else {
      updatedOptions = updatedOptions.replace(/<option\b/i, '<option selected="selected"');
    }
    return `<select${selectAttrs}>${updatedOptions}</select>`;
  });

  // Replace TextBox
  rendered = rendered.replace(/<asp:TextBox([^>]*)(?:\/>|>[\s\S]*?<\/asp:TextBox>)/gi, (m, attrs) => {
    const id = (attrs.match(/ID=["']([^"']+)["']/i) || [])[1] || '';
    const cls = (attrs.match(/CssClass=["']([^"']+)["']/i) || [])[1] || '';
    const ph = (attrs.match(/placeholder=["']([^"']+)["']/i) || [])[1] || '';
    const tm = ((attrs.match(/TextMode=["']([^"']+)["']/i) || [])[1] || '').toLowerCase();
    const rows = (attrs.match(/Rows=["']([^"']+)["']/i) || [])[1] || '3';
    const ac = (attrs.match(/autocomplete=["']([^"']+)["']/i) || [])[1];
    const ml = (attrs.match(/MaxLength=["']([^"']+)["']/i) || [])[1];
    const req = /required(?:=["'][^"']*["'])?/i.test(attrs);
    let extra = '';
    if (ac) extra += ` autocomplete="${ac}"`;
    if (ml) extra += ` maxlength="${ml}"`;
    if (req) extra += ` required="required"`;

    let val = formData[id] !== undefined ? formData[id] : '';
    if (!val && user) {
      if (id === 'TxtEditFullName') val = user.fullName || '';
      else if (id === 'TxtEditMobile') {
        val = splitPhoneNumber(user.mobile || '').nationalNumber;
      }
      else if (id === 'TxtEditOrg') val = user.organization || '';
      else if (id === 'TxtEditJobTitle') val = user.jobTitle || '';
      else if (id === 'TxtEditSpecialty') val = user.specialty || '';
      else if (id === 'TxtEditLinkedIn') val = user.linkedIn || user.linkedInUrl || '';
      else if (id === 'TxtName' && relativeUrl.toLowerCase().includes('contactus')) val = user.fullName || '';
      else if (id === 'TxtEmail' && relativeUrl.toLowerCase().includes('contactus')) val = user.email || '';
      else if (id === 'TxtMobile' && relativeUrl.toLowerCase().includes('contactus')) {
        val = splitPhoneNumber(user.mobile || '').nationalNumber;
      }
    }

    const valAttr = val ? ` value="${escapeHtml(val)}"` : '';

    if (tm === 'multiline') {
      return `<textarea name="${id}" id="${id}" class="${cls}" placeholder="${ph}" rows="${rows}"${extra}>${escapeHtml(val)}</textarea>`;
    } else if (tm === 'password') {
      return `<input type="password" name="${id}" id="${id}" class="${cls}" placeholder="${ph}"${extra} />`;
    } else if (tm === 'phone' || tm === 'tel') {
      return `<input type="tel" name="${id}" id="${id}" class="${cls}" placeholder="${ph}"${extra}${valAttr} />`;
    } else if (tm === 'email') {
      return `<input type="email" name="${id}" id="${id}" class="${cls}" placeholder="${ph}"${extra}${valAttr} />`;
    }
    return `<input type="text" name="${id}" id="${id}" class="${cls}" placeholder="${ph}"${extra}${valAttr} />`;
  });

  // Replace CheckBox
  rendered = rendered.replace(/<asp:CheckBox([^>]*)(?:\/>|>[\s\S]*?<\/asp:CheckBox>)/gi, (m, attrs) => {
    const id = (attrs.match(/ID=["']([^"']+)["']/i) || [])[1] || '';
    const cls = (attrs.match(/CssClass=["']([^"']+)["']/i) || [])[1] || '';
    const txt = (attrs.match(/Text=["']([^"']*)["']/i) || [])[1] || '';
    const isChecked = /Checked=["']true["']/i.test(attrs) || (formData && (formData[id] === 'true' || formData[id] === 'on'));
    const checkedAttr = isChecked ? ' checked="checked"' : '';
    const inputHtml = `<input type="checkbox" name="${id}" id="${id}" value="true"${cls ? ` class="${cls}"` : ''}${checkedAttr} />`;
    if (txt) {
      return `<label for="${id}" class="sairh-checkbox-label" style="display:inline-flex;align-items:center;gap:0.5rem;cursor:pointer;">${inputHtml}<span>${txt}</span></label>`;
    }
    return inputHtml;
  });

  // Replace Button
  rendered = rendered.replace(/<asp:Button([^>]*)(?:\/>|>[\s\S]*?<\/asp:Button>)/gi, (m, attrs) => {
    const id = (attrs.match(/ID=["']([^"']+)["']/i) || [])[1] || '';
    const cls = (attrs.match(/CssClass=["']([^"']+)["']/i) || [])[1] || '';
    const txt = (attrs.match(/Text=["']([^"']*)["']/i) || [])[1] || '';
    const ld = (attrs.match(/data-loading-text=["']([^"']+)["']/i) || [])[1];
    const fnv = /formnovalidate/i.test(attrs);
    let extra = '';
    if (ld) extra += ` data-loading-text="${ld}"`;
    if (fnv) extra += ' formnovalidate="formnovalidate"';
    return `<button type="submit" name="${id}" id="${id}" class="${cls}"${extra}>${txt}</button>`;
  });

  // Replace Label
  rendered = rendered.replace(/<asp:Label([^>]*)(?:\/>|>([\s\S]*?)<\/asp:Label>)/gi, (m, attrs, body) => {
    const id = (attrs.match(/ID=["']([^"']+)["']/i) || [])[1] || '';
    const cls = (attrs.match(/CssClass=["']([^"']+)["']/i) || [])[1] || '';
    let txt = (attrs.match(/Text=["']([^"']*)["']/i) || [])[1] || '';
    const isVisibleFalse = /Visible=["']false["']/i.test(attrs);
    if (isVisibleFalse) return '';

    if (user) {
      const isArPage = relativeUrl.toLowerCase().includes('/ar_sa');
      if (id === 'LblName') txt = escapeHtml(user.fullName);
      else if (id === 'TxtEmail') txt = escapeHtml(user.email);
      else if (id === 'TxtMobile') txt = escapeHtml(formatDisplayPhone(user.mobile));
      else if (id === 'LblUserRoleBadge') {
        const role = user.role || 'Attendee';
        if (isArPage) {
          txt = role === 'Administrator' ? 'مشرف النظام' : (role === 'Speaker' ? 'متحدث رئيسي' : 'حاضر ومشارك');
        } else {
          txt = escapeHtml(role);
        }
      }
      else if (id === 'LblOrgTitle') {
        const parts = [user.jobTitle, user.organization].filter(Boolean).map(escapeHtml);
        txt = parts.join(' • ');
      }
      else if (id === 'LblLastLogin') {
        if (user.lastLogin) {
          try {
            const dt = new Date(user.lastLogin);
            txt = isArPage ? dt.toLocaleDateString('ar-SA') + ' ' + dt.toLocaleTimeString('ar-SA') : dt.toLocaleString('en-US');
          } catch (e) {
            txt = escapeHtml(user.lastLogin);
          }
        } else {
          txt = isArPage ? 'الجلسة الحالية الأولى' : 'Current active session';
        }
      }
      else if (id === 'LblPasswordAge') {
        if (user.passwordChangedDate) {
          try {
            const dt = new Date(user.passwordChangedDate);
            txt = isArPage ? dt.toLocaleDateString('ar-SA') : dt.toLocaleDateString('en-US');
          } catch (e) {
            txt = escapeHtml(user.passwordChangedDate);
          }
        } else {
          txt = isArPage ? 'محدثة (نشطة)' : 'Active / Up to date';
        }
      }
    }

    const content = txt || body || '';
    const clsAttr = cls ? ` class="${cls}"` : '';
    return `<span id="${id}"${clsAttr}>${content}</span>`;
  });

  // Replace LinkButton
  rendered = rendered.replace(/<asp:LinkButton([^>]*)>([\s\S]*?)<\/asp:LinkButton>/gi, (m, attrs, body) => {
    const id = (attrs.match(/ID=["']([^"']+)["']/i) || [])[1] || '';
    const cls = (attrs.match(/CssClass=["']([^"']+)["']/i) || [])[1] || '';
    let pb = (attrs.match(/PostBackUrl=["']([^"']+)["']/i) || [])[1] || '#';
    pb = pb.replace('~/', '/');

    const isAr = relativeUrl.toLowerCase().includes('/ar_sa');
    if (id === 'BtnToAr') pb = '/Ar_Sa/';
    else if (id === 'BtnToEn') pb = '/';
    else if (id === 'BtnDashboard') pb = isAr ? '/Ar_Sa/Admin/ManageSummit' : '/Admin/ManageSummit';
    else if (id === 'BtnProfile') pb = isAr ? '/Ar_Sa/Profile' : '/Profile';
    else if (id === 'BtnSignOut') pb = (isAr ? '/Ar_Sa/Login' : '/Login') + '?logout=1';

    return `<a href="${pb}" id="${id}" class="${cls}">${body}</a>`;
  });

  // The language button is an asp:HyperLink
  rendered = rendered.replace(/<asp:HyperLink([^>]*)>([\s\S]*?)<\/asp:HyperLink>/gi, (m, attrs, body) => {
    const id = (attrs.match(/ID=["']([^"']+)["']/i) || [])[1] || '';
    const cls = (attrs.match(/CssClass=["']([^"']+)["']/i) || [])[1] || '';
    const url = ((attrs.match(/NavigateUrl=["']([^"']+)["']/i) || [])[1] || '#').replace('~/', '/');
    return `<a href="${url}" id="${id}" class="${cls}">${body}</a>`;
  });

  // Handle Error/Success Alert Banners & Profile Tabs
  const isProfilePage = aspxPath.toLowerCase().includes('profile');
  const activeTab = options.activeTab || (relativeUrl.toLowerCase().includes('tab=password') ? 'password' : 'profile');

  if (isProfilePage) {
    if (activeTab === 'password') {
      rendered = rendered.replace(/<div([^>]*\bid=["']div_editprofile["'][^>]*)>/i, '<div$1 style="display:none;">');
      rendered = rendered.replace(/<div([^>]*\bid=["']div_changepasss["'][^>]*)>/i, (m, attrs) => {
        const clean = attrs.replace(/\bvisible=["']false["']/i, '');
        return `<div${clean} style="display:block;">`;
      });
      rendered = rendered.replace(/(id=["']BtnShowChangePass["'][^>]*class=["'][^"']*)/i, (m) => m.includes('active') ? m : m + ' active');
      rendered = rendered.replace(/(id=["']BtnShowProfile["'][^>]*class=["'][^"']*)\bactive\b/i, '$1');

      const passErr = options.passwordErrorAlert || (errorAlert && activeTab === 'password' ? errorAlert : null);
      const passSucc = options.passwordSuccessAlert || (successAlert && activeTab === 'password' ? successAlert : null);
      if (passErr) {
        rendered = rendered.replace(/<div[^>]*id=["']divError["'][^>]*>[\s\S]*?<\/div>/i, `<div id="divError" class="auth-alert alert alert-danger" style="display:block;" role="alert">${passErr}</div>`);
      } else if (passSucc) {
        rendered = rendered.replace(/<div[^>]*id=["']divError["'][^>]*>[\s\S]*?<\/div>/i, `<div id="divError" class="auth-alert alert alert-success" style="display:block;" role="alert">${passSucc}</div>`);
      } else {
        rendered = rendered.replace(/<div([^>]*id=["']divError["'][^>]*)>/i, '<div$1 style="display:none;">');
      }
      rendered = rendered.replace(/<div([^>]*id=["']divErrorProfile["'][^>]*)>/i, '<div$1 style="display:none;">');
    } else {
      rendered = rendered.replace(/<div([^>]*\bid=["']div_editprofile["'][^>]*)>/i, (m, attrs) => {
        const clean = attrs.replace(/\bvisible=["']false["']/i, '');
        return `<div${clean} style="display:block;">`;
      });
      rendered = rendered.replace(/<div([^>]*\bid=["']div_changepasss["'][^>]*)>/i, '<div$1 style="display:none;">');
      rendered = rendered.replace(/(id=["']BtnShowProfile["'][^>]*class=["'][^"']*)/i, (m) => m.includes('active') ? m : m + ' active');
      rendered = rendered.replace(/(id=["']BtnShowChangePass["'][^>]*class=["'][^"']*)\bactive\b/i, '$1');

      const profErr = options.profileErrorAlert || (errorAlert && activeTab !== 'password' ? errorAlert : null);
      const profSucc = options.profileSuccessAlert || (successAlert && activeTab !== 'password' ? successAlert : null);
      if (profErr) {
        rendered = rendered.replace(/<div[^>]*id=["']divErrorProfile["'][^>]*>[\s\S]*?<\/div>/i, `<div id="divErrorProfile" class="auth-alert alert alert-danger" style="display:block;" role="alert">${profErr}</div>`);
      } else if (profSucc) {
        rendered = rendered.replace(/<div[^>]*id=["']divErrorProfile["'][^>]*>[\s\S]*?<\/div>/i, `<div id="divErrorProfile" class="auth-alert alert alert-success" style="display:block;" role="alert">${profSucc}</div>`);
      } else {
        rendered = rendered.replace(/<div([^>]*id=["']divErrorProfile["'][^>]*)>/i, '<div$1 style="display:none;">');
      }
      rendered = rendered.replace(/<div([^>]*id=["']divError["'][^>]*)>/i, '<div$1 style="display:none;">');
    }
  } else {
    if (errorAlert) {
      rendered = rendered.replace(/<div[^>]*id=["']divError["'][^>]*>[\s\S]*?<\/div>/i, `<div id="divError" class="auth-alert alert alert-danger" style="display:block;" role="alert">${errorAlert}</div>`);
    } else if (successAlert) {
      rendered = rendered.replace(/<div[^>]*id=["']divError["'][^>]*>[\s\S]*?<\/div>/i, `<div id="divError" class="auth-alert alert alert-success" style="display:block;" role="alert">${successAlert}</div>`);
    }
  }

  // Header user dropdown visibility:
  // Signed-in user: only Account Management and Log Out (hide liLogin)
  // Guest / No user: only Registration and Sign In (hide liProfile)
  if (user) {
    rendered = rendered.replace(/\bid=["']liLogin["']/g, 'id="liLogin" style="display:none;"');
    const isArPage = relativeUrl.toLowerCase().includes('/ar_sa');
    const displayName = user.fullName || (isArPage ? 'حسابي' : 'Account');
    rendered = rendered.replace(/<button([^>]*id=["']userDropdownTrigger["'][^>]*)>([\s\S]*?)<\/button>/i, (m, attrs) => {
      let updatedAttrs = attrs;
      if (isProfilePage && !attrs.includes('active')) {
        updatedAttrs = attrs.replace(/class=["']([^"']*)["']/i, 'class="$1 active"');
      }
      return `<button${updatedAttrs}><i class="bi bi-person-circle"></i> <span>${escapeHtml(displayName)}</span> <i class="bi bi-chevron-down user-dropdown-caret"></i></button>`;
    });
  } else {
    rendered = rendered.replace(/\bid=["']liProfile["']/g, 'id="liProfile" style="display:none;"');
  }
  rendered = rendered.replace(/<span[^>]*id=["']liDashboard["'][^>]*>[\s\S]*?<\/span>/gi, '');

  // Remove UpdatePanel
  rendered = rendered.replace(/<\/?asp:UpdatePanel[^>]*>/gi, '');
  rendered = rendered.replace(/<\/?ContentTemplate>/gi, '');

  // Render <asp:Repeater ID="rptSpeakers"> dynamically from SQL Server DB
  if (rendered.includes('rptSpeakers')) {
    const isArPage = relativeUrl.toLowerCase().includes('/ar_sa');
    const { speakers: spList, source: speakerSource, fromDb } = await getLiveSpeakersDataset();
    const trackIcons = { 'track-a': 'bi bi-cpu', 'track-b': 'bi bi-activity', 'track-c': 'bi bi-lightbulb' };
    const sectorIcons = { 'clinical': 'bi bi-hospital', 'academic': 'bi bi-mortarboard', 'industry': 'bi bi-building', 'international': 'bi bi-globe' };

    const cardsHtml = spList.map(s => {
      const track = (s.Track || 'track-a').toLowerCase().trim();
      const sector = (s.Sector || 'clinical').toLowerCase().trim();
      const region = (s.Region || 'national').toLowerCase().trim();

      const name = escapeHtml(isArPage && s.FullNameAr ? s.FullNameAr : (s.FullNameEn || s.Name || ''));
      const role = escapeHtml(isArPage && s.JobTitleAr ? s.JobTitleAr : (s.JobTitleEn || s.JobTitle || ''));
      const org = escapeHtml(isArPage && s.OrganizationAr ? s.OrganizationAr : (s.OrganizationEn || s.Organization || ''));
      const lecture = escapeHtml(isArPage && s.LectureTitleAr ? s.LectureTitleAr : (s.LectureTitleEn || s.LectureTitle || ''));

      const trackName = escapeHtml(isArPage && s.TrackNameAr ? s.TrackNameAr : (s.TrackNameEn || s.TrackName || ''));
      const sectorName = escapeHtml(isArPage && s.SectorNameAr ? s.SectorNameAr : (s.SectorNameEn || s.SectorName || ''));
      const regionName = escapeHtml(isArPage && s.RegionNameAr ? s.RegionNameAr : (s.RegionNameEn || s.RegionName || ''));

      let photo = s.ImagePath || '/Content/images/speakers/Speaker-Photo.png';
      if (photo.startsWith('~')) photo = photo.slice(1);
      let cv = s.CvPdfPath || '';
      if (cv && cv.startsWith('~')) cv = cv.slice(1);

      const flag = s.Flag || '🇸🇦';
      const initials = escapeHtml(s.Initials || computeInitials(name) || 'SP');
      const roomVal = isArPage ? (s.RoomAr || s.RoomEn || '') : (s.RoomEn || s.RoomAr || '');
      const room = escapeHtml(roomVal);
      const startT = s.StartTime || '';
      const endT = s.EndTime || '';
      const timeVal = (startT && endT) ? `${startT} - ${endT}` : startT;
      const timeStr = escapeHtml(timeVal);
      const day = String(s.DayNumber || 1);
      const sessionRole = escapeHtml(isArPage ? (s.SessionRoleAr || s.RoleAr || 'متحدث') : (s.SessionRoleEn || s.RoleEn || 'Speaker'));

      const tBadge = isArPage ? (track === 'track-a' ? 'المسار أ' : track === 'track-b' ? 'المسار ب' : 'المسار ج') : (track === 'track-a' ? 'Track A' : track === 'track-b' ? 'Track B' : 'Track C');
      const tIcon = trackIcons[track] || 'bi bi-cpu';

      const sBadge = isArPage ? (sector === 'clinical' ? 'قطاع سريري' : sector === 'academic' ? 'قطاع أكاديمي' : sector === 'industry' ? 'قطاع صناعي' : 'دولي') : (sector === 'clinical' ? 'Clinical' : sector === 'academic' ? 'Academic' : sector === 'industry' ? 'Industry' : 'International');
      const sIcon = sectorIcons[sector] || 'bi bi-hospital';

      const lecLabel = isArPage ? 'عنوان المحاضرة' : 'Lecture Presentation';
      const lecLabelMulti = isArPage ? 'المحاضرات' : 'Lecture Presentations';

      // All sessions of this speaker (one card per speaker, every lecture listed on it)
      const sessList = speakerSessionsOf(s).map(x => ({
        lecture: isArPage && x.LectureTitleAr ? x.LectureTitleAr : (x.LectureTitleEn || x.LectureTitle || ''),
        track: (x.Track || s.Track || 'track-a').toLowerCase().trim(),
        trackName: isArPage && x.TrackNameAr ? x.TrackNameAr : (x.TrackNameEn || x.TrackName || ''),
        room: isArPage ? (x.RoomAr || x.RoomEn || '') : (x.RoomEn || x.RoomAr || ''),
        day: String(x.DayNumber || 1),
        time: (x.StartTime && x.EndTime) ? `${x.StartTime} - ${x.EndTime}` : (x.StartTime || ''),
        role: isArPage ? (x.SessionRoleAr || 'متحدث') : (x.SessionRoleEn || 'Speaker')
      }));
      const lectures = sessList.map(x => x.lecture).filter(Boolean);
      const allTracks = Array.from(new Set(sessList.map(x => x.track)));
      const trackBadgeOf = t => isArPage ? (t === 'track-a' ? 'المسار أ' : t === 'track-b' ? 'المسار ب' : 'المسار ج') : (t === 'track-a' ? 'Track A' : t === 'track-b' ? 'Track B' : 'Track C');
      const trackTagsHtml = allTracks.map(t => `<span class="speaker-track-tag tag-${t}" data-act="filterToTrack" data-arg="${t}" style="cursor:pointer;"><i class="${trackIcons[t] || 'bi bi-cpu'}"></i> ${trackBadgeOf(t)}</span>`).join('');
      const trackNameAll = escapeHtml(Array.from(new Set(sessList.map(x => x.trackName).filter(Boolean))).join(' | '));
      const quickBtn = isArPage ? 'نظرة سريعة' : 'Quick Overview';

      const lecHtml = lectures.length ? `<div class="speaker-lecture-card">
          <div class="speaker-lecture-label"><i class="bi bi-mic-fill"></i> ${lectures.length > 1 ? lecLabelMulti : lecLabel}</div>
          ${lectures.map((t, i) => `<p class="speaker-lecture-title"${i ? ' style="margin-top:10px;"' : ''}>${escapeHtml(t)}</p>`).join('')}
      </div>` : '';

      return `<article class="speaker-card ${track}"
               data-photo="${photo}"
               data-cv="${cv}"
               data-track="${track}"
               data-tracks="${allTracks.join(' ')}"
               data-sessions="${escapeHtml(JSON.stringify(sessList))}"
               data-sector="${sector}"
               data-region="${region}"
               data-name="${name}"
               data-role="${role}"
               data-org="${org}"
               data-lecture="${escapeHtml(lectures.join(' | '))}"
               data-track-name="${trackNameAll || trackName}"
               data-sector-name="${sectorName}"
               data-region-name="${regionName}"
               data-flag="${flag}"
               data-initials="${initials}"
               data-room="${room}"
               data-time="${timeStr}"
               data-day="${day}"
               data-session-role="${sessionRole}">
          <div class="speaker-card-header">
              <span style="display:inline-flex;gap:6px;flex-wrap:wrap;">${trackTagsHtml}</span>
              <span class="speaker-sector-tag">
                  <i class="${sIcon}"></i> ${sBadge}
              </span>
          </div>
          <div class="speaker-avatar-wrap">
              <img src="${photo}" alt="${name}" class="speaker-avatar-img" loading="lazy" decoding="async" data-fallback="1" />
              <div class="speaker-monogram" style="display:none;">${initials}</div>
              <span class="speaker-badge-flag" title="${regionName}">${flag}</span>
          </div>
          <div class="speaker-body">
              <h3 class="speaker-name">${name}</h3>
              <p class="speaker-title">${role}</p>
              <p class="speaker-org">
                  <i class="bi bi-bank sairh-organization-icon"></i>
                  <span>${org}</span>
              </p>
              ${lecHtml}
          </div>
          <div class="speaker-card-actions">
              <button type="button" class="btn-speaker-detail" data-act-closest="openSpeakerModal" data-closest=".speaker-card">
                  <i class="bi bi-info-circle"></i> ${quickBtn}
              </button>
          </div>
      </article>`;
    });

    // Update tab counts and total counts in HTML
    const totalCnt = spList.length;
    const trackACnt = spList.filter(s => speakerSessionsOf(s).some(x => (x.Track || s.Track || '').toLowerCase().trim() === 'track-a')).length;
    const trackBCnt = spList.filter(s => speakerSessionsOf(s).some(x => (x.Track || s.Track || '').toLowerCase().trim() === 'track-b')).length;
    const trackCCnt = spList.filter(s => speakerSessionsOf(s).some(x => (x.Track || s.Track || '').toLowerCase().trim() === 'track-c')).length;

    rendered = rendered.replace(/(data-track="all"[^>]*>[\s\S]*?<span class="tab-count">)[^<]*(<\/span>)/gi, `$1${totalCnt}$2`);
    rendered = rendered.replace(/(data-track="track-a"[^>]*>[\s\S]*?<span class="tab-count">)[^<]*(<\/span>)/gi, `$1${trackACnt}$2`);
    rendered = rendered.replace(/(data-track="track-b"[^>]*>[\s\S]*?<span class="tab-count">)[^<]*(<\/span>)/gi, `$1${trackBCnt}$2`);
    rendered = rendered.replace(/(data-track="track-c"[^>]*>[\s\S]*?<span class="tab-count">)[^<]*(<\/span>)/gi, `$1${trackCCnt}$2`);
    rendered = rendered.replace(/(id="speakersCount"[^>]*>)[^<]*(<)/gi, `$1${totalCnt}$2`);
    rendered = rendered.replace(/(id="speakersTotalCount"[^>]*>)[^<]*(<)/gi, `$1${totalCnt}$2`);

    const consoleLog = fromDb
      ? `console.info("[SAIRH DB] Loaded ${totalCnt} speakers dynamically from ${speakerSource}.");`
      : `console.warn("[SAIRH DB] Loaded ${totalCnt} speakers from ${speakerSource}.");`;
    // (the real page writes no script of its own, and the browser policy refuses one)

    rendered = rendered.replace(/<asp:Repeater[^>]*ID=["']rptSpeakers["'][^>]*>[\s\S]*?<\/asp:Repeater>/gi, cardsHtml.join('\n'));
  }

  // Dynamic active navigation highlight
  const reqLower = relativeUrl.toLowerCase();
  const isAr = reqLower.includes('/ar_sa');

  if (isAr) {
    if (reqLower.includes('publication')) rendered = rendered.replace('id="linkPublicationAr"', 'id="linkPublicationAr" class="active"');
    else if (reqLower.includes('schedules')) rendered = rendered.replace('id="linkSchedulesAr"', 'id="linkSchedulesAr" class="active"');
    else if (reqLower.includes('ceremony')) rendered = rendered.replace('id="linkCeremonyAr"', 'id="linkCeremonyAr" class="active"');
    else if (reqLower.includes('judges') || reqLower.includes('speaker')) rendered = rendered.replace('id="linkSpeakersAr"', 'id="linkSpeakersAr" class="active"').replace('id="linkJudgesAr"', 'id="linkJudgesAr" class="active"');
    else if (reqLower.includes('sponsors')) rendered = rendered.replace('id="linkSponsorsAr"', 'id="linkSponsorsAr" class="active"');
    else if (reqLower.includes('contactus')) rendered = rendered.replace('id="linkContactUsAr"', 'id="linkContactUsAr" class="active"');
    else if (reqLower === '/ar_sa' || reqLower === '/ar_sa/' || reqLower.endsWith('/default') || reqLower.endsWith('/default.aspx')) rendered = rendered.replace('id="linkHomeAr"', 'id="linkHomeAr" class="active"');
  } else {
    if (reqLower.includes('publication')) rendered = rendered.replace('id="linkPublication"', 'id="linkPublication" class="active"');
    else if (reqLower.includes('schedules')) rendered = rendered.replace('id="linkSchedules"', 'id="linkSchedules" class="active"');
    else if (reqLower.includes('ceremony')) rendered = rendered.replace('id="linkCeremony"', 'id="linkCeremony" class="active"');
    else if (reqLower.includes('judges') || reqLower.includes('speaker')) rendered = rendered.replace('id="linkSpeakers"', 'id="linkSpeakers" class="active"').replace('id="linkJudges"', 'id="linkJudges" class="active"');
    else if (reqLower.includes('sponsors')) rendered = rendered.replace('id="linkSponsors"', 'id="linkSponsors" class="active"');
    else if (reqLower.includes('contactus')) rendered = rendered.replace('id="linkContactUs"', 'id="linkContactUs" class="active"');
    else if (reqLower === '/' || reqLower === '' || reqLower.endsWith('/default') || reqLower.endsWith('/default.aspx')) rendered = rendered.replace('id="linkHome"', 'id="linkHome" class="active"');
  }

  rendered = rendered.replace(/href="~\/Default\.aspx"/gi, 'href="/Default.aspx"');
  rendered = rendered.replace(/href="~\/Ar_Sa\/Default\.aspx"/gi, 'href="/Ar_Sa/Default.aspx"');
  rendered = rendered.replace(/href="~\/"/g, 'href="/"');
  rendered = rendered.replace(/href="~\/Ar_Sa\/"/gi, 'href="/Ar_Sa/"');

  // First-time welcome banner for Survey.aspx
  const isFirstTime = relativeUrl.includes('first=1');
  if (isFirstTime) {
    rendered = rendered.replace(/id=["']pnlFirstTimeBanner["'][^>]*visible=["']false["']/gi, 'id="pnlFirstTimeBanner" style="display:flex;"');
  } else {
    rendered = rendered.replace(/<div[^>]*id=["']pnlFirstTimeBanner["'][^>]*>[\s\S]*?<\/div>\s*<\/div>/gi, '');
  }

  // Schedules.aspx personalized roadmap rendering
  if (aspxPath.toLowerCase().includes('schedules')) {
    const roadmap = user && user.surveyRoadmap ? user.surveyRoadmap : [];
    if (roadmap && roadmap.length > 0) {
      rendered = rendered.replace(/<div[^>]*\bid=["']pnlRoadmap["'][^>]*>/gi, '<div class="expo-roadmap-banner" id="pnlRoadmap" style="display:block;">');
      rendered = rendered.replace(/id=["']pnlSurveyCTA["']/gi, 'id="pnlSurveyCTA" style="display:none;"');
      const isAr = relativeUrl.toLowerCase().includes('/ar_sa') || aspxPath.toLowerCase().includes('ar_sa');
      const cards = roadmap.map(code => {
        const booth = ALL_BOOTHS.find(b => b.boothCode === code);
        if (!booth) return '';
        const hall = isAr ? booth.hallAr : booth.hallEn;
        const name = isAr ? booth.nameAr : booth.nameEn;
        const org = isAr ? booth.organizationAr : booth.organizationEn;
        return `
          <div class="recommended-stop-card" data-act="highlightBooth" data-arg="${code}" style="cursor:pointer;">
              <div class="d-flex justify-content-between align-items-center mb-2">
                  <span class="badge" style="background: rgba(56, 189, 248, 0.18); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.35); font-size: 0.72rem; padding: 4px 8px; border-radius: 6px;">${escapeHtml(hall)}</span>
                  <strong class="text-white" style="letter-spacing: 0.5px;">${code}</strong>
              </div>
              <div class="text-white font-weight-bold mb-1" style="font-size: 0.95rem;">${escapeHtml(name)}</div>
              <div class="text-secondary small" style="font-size: 0.82rem;">${escapeHtml(org)}</div>
          </div>`;
      }).join('');
      rendered = rendered.replace(/<div[^>]*id=["']recCardsContainer["'][^>]*>[\s\S]*?<\/div>/i, `<div class="recommended-cards-grid" id="recCardsContainer">${cards}</div>`);
    } else {
      rendered = rendered.replace(/<div[^>]*\bid=["']pnlRoadmap["'][^>]*>/gi, '<div class="expo-roadmap-banner" id="pnlRoadmap" style="display:none;">');
    }
  }

  // Profile.aspx exhibition roadmap box rendering
  if (aspxPath.toLowerCase().includes('profile')) {
    if (user && (user.organization || user.jobTitle)) {
      rendered = rendered.replace(/<p([^>]*)id=["']pOrgTitle["']([^>]*)visible=["']false["']/gi, '<p$1id="pOrgTitle"$2style="display:block;"');
      rendered = rendered.replace(/<p([^>]*)id=["']pOrgTitle["']([^>]*)style=["']display:none;?["']/gi, '<p$1id="pOrgTitle"$2style="display:block;"');
    } else {
      rendered = rendered.replace(/<p([^>]*)id=["']pOrgTitle["']([^>]*)>/gi, '<p$1id="pOrgTitle" style="display:none;">');
    }
    const isAr = relativeUrl.toLowerCase().includes('/ar_sa') || aspxPath.toLowerCase().includes('ar_sa');
    const roadmap = user && user.surveyRoadmap ? user.surveyRoadmap : [];
    // Remove any status badge from the Exhibition Roadmap card header
    rendered = rendered.replace(/<(?:asp:Label|span)[^>]*id=["']LblSurveyBadge["'][^>]*>[\s\S]*?<\/(?:asp:Label|span)>/gi, '');

    if (roadmap && roadmap.length > 0) {
      const cnt = roadmap.length;
      const descText = isAr ? `مسارك المخصص نشط ويتضمن ${cnt} محطة استكشافية موصى بها تناسب اهتماماتك.` : `Your personalized itinerary is active with ${cnt} recommended booth and research stops.`;
      const chips = roadmap.map(c => `<span class="roadmap-stop-chip ${isAr ? 'ml-1' : 'mr-1'} mb-1">${c}</span>`).join('');
      
      rendered = rendered.replace(/<p[^>]*id=["']pRoadmapDesc["'][^>]*>[\s\S]*?<\/p>/i, `<p class="small mb-3" id="pRoadmapDesc" style="color: #94a3b8; font-size: 0.82rem; line-height: 1.45;">${descText}</p>`);
      rendered = rendered.replace(/(<div[^>]*\bid=["']pnlSurveyStops["'][^>]*style=["'])display:none;\s*/i, '$1display:block; ');
      rendered = rendered.replace(/<div[^>]*id=["']pnlStopsChips["'][^>]*>[\s\S]*?<\/div>/i, `<div id="pnlStopsChips" class="d-flex flex-wrap" style="gap: 5px;">${chips}</div>`);
      
      const arrowIcon = isAr ? 'bi-arrow-left mr-2' : 'bi-arrow-right ml-2';
      const marginClass = isAr ? 'ml-2' : 'mr-2';
      const primaryTitle = isAr ? 'عرض على خريطة المعرض' : 'View on Floor Map';
      const secondaryTitle = isAr ? 'إعادة الاستبيان' : 'Retake Survey';
      const primaryTile = `<a href="Schedules" id="lnkFloorMapAction" class="roadmap-highlight-cta"><i class="bi bi-compass ${marginClass}"></i><span>${primaryTitle}</span><i class="bi ${arrowIcon} cta-arrow"></i></a>`;
      const secondaryTile = `<a href="Survey" id="lnkSurveyAction" class="roadmap-retake-btn"><i class="bi bi-arrow-repeat ${marginClass}"></i><span>${secondaryTitle}</span></a>`;
      const actionsHtml = `<div id="pnlRoadmapActions" class="roadmap-actions-container">\n${primaryTile}\n${secondaryTile}\n</div>`;
      rendered = rendered.replace(/<div[^>]*id=["']pnlRoadmapActions["'][^>]*>[\s\S]*?<\/div>/i, actionsHtml);
    } else {
      const descText = isAr ? "أجب عن 3 أسئلة سريعة للحصول على مسار ذكي ومخصص يوجهك لأجنحة المعرض وشاشات الأبحاث." : "Answer 3 quick questions to generate a personalized tour of exhibitor booths and research showcases.";
      
      rendered = rendered.replace(/<p[^>]*id=["']pRoadmapDesc["'][^>]*>[\s\S]*?<\/p>/i, `<p class="small mb-3" id="pRoadmapDesc" style="color: #94a3b8; font-size: 0.82rem; line-height: 1.45;">${descText}</p>`);
      
      const arrowIcon = isAr ? 'bi-arrow-left mr-2' : 'bi-arrow-right ml-2';
      const marginClass = isAr ? 'ml-2' : 'mr-2';
      const primaryTitle = isAr ? 'بناء مساري المخصص' : 'Build My Roadmap';
      const highlightBtn = `<a href="Survey" id="lnkSurveyAction" class="roadmap-highlight-cta"><i class="bi bi-magic ${marginClass}"></i><span>${primaryTitle}</span><i class="bi ${arrowIcon} cta-arrow"></i></a>`;
      const actionsHtml = `<div id="pnlRoadmapActions" class="roadmap-actions-container">\n${highlightBtn}\n</div>`;
      rendered = rendered.replace(/<div[^>]*id=["']pnlRoadmapActions["'][^>]*>[\s\S]*?<\/div>/i, actionsHtml);
    }
  }

  // ForgotPassword.aspx state handling
  if (resetSuccessUrl) {
    rendered = rendered.replace(/id=["']pnlForm["']/gi, 'id="pnlForm" style="display:none;"');
    rendered = rendered.replace(/id=["']pnlSuccess["'][^>]*visible=["']false["']/gi, 'id="pnlSuccess" style="display:block;"');
    rendered = rendered.replace(/<(?:asp:HyperLink|a)[^>]*id=["']LnkResetAction["'][^>]*>[\s\S]*?<\/(?:asp:HyperLink|a)>/i, `<a href="${resetSuccessUrl}" id="LnkResetAction" class="cyan-glow-btn d-inline-block px-4 py-3 text-white font-weight-bold text-decoration-none"><i class="bi bi-arrow-right-circle mr-1"></i> Proceed to Reset Password</a>`);
  }

  // ResetPassword.aspx state handling
  if (invalidToken) {
    rendered = rendered.replace(/id=["']pnlForm["']/gi, 'id="pnlForm" style="display:none;"');
    rendered = rendered.replace(/id=["']pnlInvalidToken["'][^>]*visible=["']false["']/gi, 'id="pnlInvalidToken" style="display:block;"');
  } else if (resetDone) {
    rendered = rendered.replace(/id=["']pnlForm["']/gi, 'id="pnlForm" style="display:none;"');
    rendered = rendered.replace(/id=["']pnlSuccess["'][^>]*visible=["']false["']/gi, 'id="pnlSuccess" style="display:block;"');
  } else if (aspxPath.toLowerCase().includes('resetpassword')) {
    const tMatch = relativeUrl.match(/[?&]token=([^&]+)/);
    if (tMatch) {
      const tVal = escapeHtml(tMatch[1]);
      rendered = rendered.replace(/(<div[^>]*id=["']pnlForm["'][^>]*>)/i, `$1<input type="hidden" name="token" value="${tVal}" />`);
    }
  }

  // anything the page leaves at visible="false" stays off screen, as ASP.NET leaves it out
  rendered = rendered.replace(/<(div|p|span)\b([^>]*)\brunat=["']server["']([^>]*)\bvisible=["']false["']/gi, '<$1$2runat="server"$3hidden style="display:none"');
  return rendered;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderErrorList(errors) {
  if (errors.length === 1) return escapeHtml(errors[0]);
  return `<ul class="auth-alert-list">${errors.map(e => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`;
}

function readRequestBody(req, callback) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 1e6) req.connection.destroy();
  });
  req.on('end', () => {
    if (!body) return callback({});
    try {
      return callback(JSON.parse(body));
    } catch (e) {
      try {
        return callback(querystring.parse(body));
      } catch (err) {
        return callback({});
      }
    }
  });
}

async function handleRequest(req, res) {
  const parsed = url.parse(req.url, true);
  let pathname = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');

  // Standard Security Headers & no-cache
  // the same browser policy as the real server (Web.config), so the preview fails where the server would
  const policies = fs.readFileSync(path.join(__dirname, 'Web.config'), 'utf8').match(/name="Content-Security-Policy" value="[^"]*"/g) || [];
  const policy = policies[/^\/(ar_sa\/)?admin\//i.test(req.url) ? 1 : 0];
  if (policy) res.setHeader('Content-Security-Policy', policy.slice(policy.indexOf('value="') + 7, -1));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

  // Registration, sign-in, profile, survey, booth visit, QR pass and the account dashboard live only in the app now.
  // Old links go to the Home page's "download the app" section (the same as LegacyAppRedirect.cs on the real site).
  {
    const lp = pathname.toLowerCase().replace(/\.aspx$/, '').replace(/\/+$/, '');
    const isArPath = lp.startsWith('ar_sa/');
    const slug = isArPath ? lp.slice(6) : lp;
    if (['login', 'register', 'profile', 'forgotpassword', 'resetpassword', 'survey', 'boothvisit', 'qrcode', 'dashboard'].includes(slug)) {
      res.writeHead(302, { 'Location': (isArPath ? '/Ar_Sa/' : '/') + '#qr-section' });
      return res.end();
    }
    const retired = { judges_m: 'Speakers', publication_m: 'Publication', schedules_m: 'Schedules' };
    if (retired[lp]) { res.writeHead(301, { 'Location': '/' + retired[lp] }); return res.end(); }     // the phone-only pages were retired (RouteConfig.cs does the same on IIS)
    if (lp.startsWith('api/auth/')) {
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ success: false, message: 'Not found' }));
    }
  }

  // Handle Logout
  if (parsed.query.logout) {
    res.writeHead(302, {
      'Set-Cookie': buildClearSessionCookieHeader(req),
      'Location': pathname.toLowerCase().startsWith('ar_sa') ? '/Ar_Sa/Login' : '/Login'
    });
    return res.end();
  }

  // Normalize static asset paths if requested relative to /Ar_Sa/
  if (pathname.toLowerCase().startsWith('ar_sa/content/')) {
    pathname = pathname.substring(6);
  } else if (pathname.toLowerCase().startsWith('ar_sa/scripts/')) {
    pathname = pathname.substring(6);
  }

  // Check static asset
  const ext = path.extname(pathname).toLowerCase();
  if (MIME_TYPES[ext] && ext !== '.html') {
    // Stay inside the site folder and never serve the server's own files, secrets or tools (found by the 21 Dec security check).
    const filePath = path.resolve(BASE_DIR, pathname);
    const inside = filePath === BASE_DIR || filePath.startsWith(BASE_DIR + path.sep);
    const secret = /(^|[\\/])(\.|server\.js|server\.js\.backup|mock_users\.json|appsettings[^\\/]*\.json|web\.config|package(-lock)?\.json|dev_server\.py|database[\\/]|chrome-data[\\/])/i.test(path.relative(BASE_DIR, filePath));
    if (!inside || secret) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
    if (fs.existsSync(filePath)) {
      const stream = fs.createReadStream(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] });
      return stream.pipe(res);
    }
  }

  // Current authenticated user check (HMAC-SHA256 verified)
  const rawCookie = getCookie(req, SESSION_COOKIE_NAME);
  const userEmail = verifySessionCookie(rawCookie);
  const currentUser = (userEmail && DEV_USERS[userEmail.toLowerCase()]) ? DEV_USERS[userEmail.toLowerCase()] : null;

  // Handle Speakers RESTful API (Dynamic from DB)
  if (pathname.toLowerCase() === 'api/speakers' || pathname.toLowerCase() === 'api/summit/speakers') {
    const isAr = (parsed.query.lang || '').toLowerCase() === 'ar' || (req.headers['accept-language'] && req.headers['accept-language'].startsWith('ar'));
    const trackFilter = (parsed.query.track || '').toLowerCase().trim();
    const dataset = await getLiveSpeakersDataset();
    let list = dataset.speakers || [];
    if (trackFilter && trackFilter !== 'all') {
      list = list.filter(s => (s.Track || '').toLowerCase().trim() === trackFilter);
    }
    const formatted = list.map(s => {
      const track = (s.Track || 'track-a').toLowerCase().trim();
      const sector = (s.Sector || 'clinical').toLowerCase().trim();
      const region = (s.Region || 'national').toLowerCase().trim();
      const name = isAr && s.FullNameAr ? s.FullNameAr : (s.FullNameEn || s.Name || '');
      const role = isAr && s.JobTitleAr ? s.JobTitleAr : (s.JobTitleEn || s.JobTitle || '');
      const org = isAr && s.OrganizationAr ? s.OrganizationAr : (s.OrganizationEn || s.Organization || '');
      const lecture = isAr && s.LectureTitleAr ? s.LectureTitleAr : (s.LectureTitleEn || s.LectureTitle || '');
      const trackName = isAr && s.TrackNameAr ? s.TrackNameAr : (s.TrackNameEn || s.TrackName || '');
      const sectorName = isAr && s.SectorNameAr ? s.SectorNameAr : (s.SectorNameEn || s.SectorName || '');
      const regionName = isAr && s.RegionNameAr ? s.RegionNameAr : (s.RegionNameEn || s.RegionName || '');
      const room = isAr ? (s.RoomAr || s.RoomEn || '') : (s.RoomEn || s.RoomAr || '');
      const sessionRole = isAr ? (s.SessionRoleAr || s.RoleAr || 'متحدث') : (s.SessionRoleEn || s.RoleEn || 'Speaker');
      let photo = s.ImagePath || '/Content/images/speakers/Speaker-Photo.png';
      if (photo.startsWith('~')) photo = photo.slice(1);
      let cv = s.CvPdfPath || '';
      if (cv && cv.startsWith('~')) cv = cv.slice(1);
      const startT = s.StartTime || '';
      const endT = s.EndTime || '';
      const timeStr = (startT && endT) ? `${startT} - ${endT}` : startT;

      return {
        speakerId: s.SpeakerID,
        name,
        role,
        organization: org,
        lectureTitle: lecture,
        track,
        trackName,
        sector,
        sectorName,
        region,
        regionName,
        flag: s.Flag || '🇸🇦',
        initials: s.Initials || computeInitials(name),
        room,
        time: timeStr,
        day: s.DayNumber || 1,
        sessionRole,
        photo,
        cvPdfPath: cv,
        sorting: s.Sorting,
        sessions: speakerSessionsOf(s).map(x => ({
          lectureTitle: isAr && x.LectureTitleAr ? x.LectureTitleAr : (x.LectureTitleEn || x.LectureTitle || ''),
          track: (x.Track || s.Track || 'track-a').toLowerCase().trim(),
          trackName: isAr && x.TrackNameAr ? x.TrackNameAr : (x.TrackNameEn || x.TrackName || ''),
          room: isAr ? (x.RoomAr || x.RoomEn || '') : (x.RoomEn || x.RoomAr || ''),
          day: x.DayNumber || 1,
          time: (x.StartTime && x.EndTime) ? `${x.StartTime} - ${x.EndTime}` : (x.StartTime || ''),
          sessionRole: isAr ? (x.SessionRoleAr || 'متحدث') : (x.SessionRoleEn || 'Speaker')
        }))
      };
    });

    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    });
    return res.end(JSON.stringify({
      success: true,
      source: dataset.source,
      fromDb: dataset.fromDb,
      totalCount: formatted.length,
      speakers: formatted
    }));
  }

  // Handle Manual Speakers Sync API
  if (pathname.toLowerCase() === 'api/speakers/sync') {
    const dataset = await getLiveSpeakersDataset();
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    });
    return res.end(JSON.stringify({
      success: true,
      message: 'Speakers successfully loaded and synchronized!',
      source: dataset.source,
      fromDb: dataset.fromDb,
      count: dataset.speakers.length
    }));
  }

  // Handle Admin Summit Settings API (Enforces OWASP BAC server-side)
  if (pathname.toLowerCase() === 'api/admin/summit') {
    const isAdmin = currentUser && (currentUser.role === 'Administrator' || currentUser.role === 'Admin' || currentUser.isAdmin === true);
    if (!isAdmin) {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Forbidden: Administrator privileges required.' }));
    }
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        SUMMIT_SETTINGS = { ...SUMMIT_SETTINGS, ...payload };
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: true, summit: SUMMIT_SETTINGS }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // Handle Admin Booth Projected Time Settings API (Enforces OWASP BAC server-side)
  if (pathname.toLowerCase() === 'api/admin/booth') {
    const isAdmin = currentUser && (currentUser.role === 'Administrator' || currentUser.role === 'Admin' || currentUser.isAdmin === true);
    if (!isAdmin) {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Forbidden: Administrator privileges required.' }));
    }
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const code = (payload.boothCode || '').toUpperCase();
        const b = ALL_BOOTHS.find(x => x.boothCode === code);
        if (b && payload.projectedAvgMinutes) {
          b.projectedAvgMinutes = parseInt(payload.projectedAvgMinutes, 10);
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: true, booth: b }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // The chat's FAQ buttons: the real server answers api/chat/faqs from the same file (ChatController.GetFaqs)
  if (pathname.toLowerCase() === 'api/chat/faqs' && req.method === 'GET') {
    try {
      const body = fs.readFileSync(path.join(BASE_DIR, 'Content/data/faqs.json'));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(body);
    } catch (e) { res.writeHead(404); return res.end(); }
  }

  // Handle Chatbot ask API
  if (pathname.toLowerCase() === 'api/chat/ask') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1e6) req.connection.destroy();
    });
    req.on('end', () => {
      let payload = {};
      try {
        payload = JSON.parse(body);
      } catch (e) {
        payload = querystring.parse(body);
      }
      const message = (payload.message || '').trim();
      const language = payload.language === 'ar' ? 'ar' : 'en';
      if (!message) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: 'Message cannot be empty.' }));
      }
      const faqsPath = path.join(BASE_DIR, 'Content/data/faqs.json');
      let faqs = [];
      if (fs.existsSync(faqsPath)) {
        try { faqs = JSON.parse(fs.readFileSync(faqsPath, 'utf8')); } catch (e) {}
      }
      const norm = (s) => (s || '').trim().replace(/[?؟!.]$/, '').trim().toLowerCase();
      const cleanMsg = norm(message);
      for (const cat of faqs) {
        for (const q of (cat.questions || [])) {
          if (norm(q.questionEn) === cleanMsg || norm(q.questionAr) === cleanMsg) {
            const ans = language === 'ar' ? q.answerAr : q.answerEn;
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            return res.end(JSON.stringify({ answer: ans, source: 'faq' }));
          }
        }
      }
      const defaultAns = language === 'ar'
        ? 'مرحباً بك في الملتقى السعودي للذكاء الاصطناعي في الأشعة! يمكنك استكشاف جدول الجلسات ومعرض الابتكارات عبر القائمة العلوية.'
        : 'Welcome to SAIRH! You can explore the event schedule and exhibition booths using the navigation bar.';
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ answer: defaultAns, source: 'default' }));
    });
    return;
  }

  // Handle POST requests
  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1e6) req.connection.destroy();
    });

    req.on('end', async () => {
      try {
        const post = querystring.parse(body);
        await handlePostRequest(req, res, pathname, post, currentUser);
      } catch (err) {
        console.error('Error in handlePostRequest:', err);
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<h3>500 Internal Server Error</h3><pre>${err.stack || err.message}</pre>`);
        }
      }
    });
    return;
  }

  // Handle GET requests
  try {
    await handleGetRequest(req, res, pathname, currentUser);
  } catch (err) {
    console.error('Error in handleGetRequest:', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<h3>500 Internal Server Error</h3><pre>${err.stack || err.message}</pre>`);
    }
  }
}

async function handlePostRequest(req, res, pathname, post, currentUser) {
  const isArabic = pathname.toLowerCase().startsWith('ar_sa');
  const sub = isArabic ? pathname.slice(5).replace(/^\/+/, '') : pathname;
  const page = sub.toLowerCase();

  // ContactUs POST
  if (['contactus', 'contactus.aspx'].includes(page)) {
    const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest' || (req.headers['accept'] && req.headers['accept'].includes('application/json'));
    const template = isArabic ? 'Ar_Sa/ContactUs.aspx' : 'ContactUs.aspx';

    const name = sanitizeInput(post.TxtName || '', 100);
    const email = (post.TxtEmail || '').trim().toLowerCase().slice(0, 100);
    const countryCode = (post.DdlContactCountryCode || '+966').trim();
    const rawMobile = (post.TxtMobile || '').trim().slice(0, 25);
    const message = sanitizeInput(post.TxtMessage || '', 2000);

    const errors = [];
    if (!name || name.length < 3) {
      errors.push(isArabic ? 'يرجى إدخال الاسم الكامل (3 أحرف على الأقل).' : 'Please enter your full name (at least 3 characters).');
    }
    if (!email || !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/.test(email)) {
      errors.push(isArabic ? 'يرجى إدخال بريد إلكتروني صالح.' : 'Please enter a valid email address.');
    }
    if (!message || message.length < 10) {
      errors.push(isArabic ? 'يرجى كتابة رسالة توضيحية (10 أحرف على الأقل).' : 'Please enter a message (at least 10 characters).');
    }

    let finalMobile = '';
    if (rawMobile) {
      const pRes = normalizeAndValidatePhone(countryCode, rawMobile, isArabic);
      if (!pRes.valid) {
        errors.push(pRes.error);
      } else {
        finalMobile = pRes.fullPhone;
      }
    }

    if (errors.length > 0) {
      const errHtml = renderErrorList(errors);
      if (isAjax) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ success: false, errors }));
      }
      const html = await parseAspx(path.join(BASE_DIR, template), req.url, { errorAlert: errHtml, formData: post });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(html);
    }

    // Success: save into DB if connected or log
    if (dbPool && sql) {
      try {
        await dbPool.request()
          .input('FullName', sql.NVarChar, name)
          .input('Email', sql.VarChar, email)
          .input('MobileNo', sql.VarChar, finalMobile)
          .input('Message', sql.NVarChar, message)
          .query(`
            IF OBJECT_ID('dbo.ContactInquiries', 'U') IS NOT NULL
            BEGIN
              INSERT INTO dbo.ContactInquiries (FullName, Email, MobileNo, Message, CreatedAtUtc)
              VALUES (@FullName, @Email, @MobileNo, @Message, SYSUTCDATETIME());
            END
          `);
      } catch (dbErr) {
        console.warn('[SAIRH DB] Contact inquiry db insert note:', dbErr.message);
      }
    }

    const successMsg = isArabic
      ? 'تم إرسال رسالتك بنجاح! شكراً لتواصلك مع فريق SAIRH 2027.'
      : 'Your message has been submitted successfully! Thank you for contacting SAIRH 2027.';

    if (isAjax) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ success: true, message: successMsg }));
    }

    const html = await parseAspx(path.join(BASE_DIR, template), req.url, { successAlert: successMsg, formData: {} });
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
  }

  // Default POST fallback: re-render page
  await handleGetRequest(req, res, pathname, currentUser);
}

async function handleGetRequest(req, res, pathname, currentUser) {
  const isArabic = pathname.toLowerCase().startsWith('ar_sa');
  const sub = isArabic ? pathname.slice(5).replace(/^\/+/, '') : pathname;
  let aspxFile = null;

  if (isArabic) {
    if (sub.toLowerCase().startsWith('admin')) {
      const isAdmin = !!(currentUser && (currentUser.role === 'Administrator' || currentUser.role === 'Admin' || currentUser.isAdmin === true));
      if (!isAdmin) {
        res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(render403AccessDenied(true));
      }
      aspxFile = 'Ar_Sa/Admin/ManageSummit.aspx';
    }
    else if (!sub || ['default', 'default.aspx', 'home', '~', '~/'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/Default.aspx';
    else if (['publication', 'publication.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/Publication.aspx';
    else if (['schedules', 'schedules.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/Schedules.aspx';
    else if (['ceremony', 'ceremony.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/Ceremony.aspx';
    else if (['judges', 'judges.aspx', 'speakers', 'speakers.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/Speakers.aspx';
    else if (['sponsors', 'sponsors.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/Sponsors.aspx';
    else if (['contactus', 'contactus.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/ContactUs.aspx';
    else if (['login', 'login.aspx'].includes(sub.toLowerCase())) {
      if (currentUser) {
        res.writeHead(302, { 'Location': '/Ar_Sa/Profile' });
        return res.end();
      }
      aspxFile = 'Ar_Sa/Login.aspx';
    }
    else if (['register', 'register.aspx'].includes(sub.toLowerCase())) {
      if (currentUser) {
        res.writeHead(302, { 'Location': '/Ar_Sa/Profile' });
        return res.end();
      }
      aspxFile = 'Ar_Sa/Register.aspx';
    }
    else if (['dashboard', 'dashboard.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/Dashboard.aspx';
    else if (['survey', 'survey.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/Survey.aspx';
    else if (['forgotpassword', 'forgotpassword.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/ForgotPassword.aspx';
    else if (['resetpassword', 'resetpassword.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/ResetPassword.aspx';
    else if (['boothvisit', 'boothvisit.aspx'].includes(sub.toLowerCase())) aspxFile = 'Ar_Sa/BoothVisit.aspx';
    else if (['profile', 'profile.aspx'].includes(sub.toLowerCase())) {
      if (!currentUser) {
        res.writeHead(302, { 'Location': '/Ar_Sa/Login' });
        return res.end();
      }
      aspxFile = 'Ar_Sa/Profile.aspx';
    } else {
      const target = path.join(BASE_DIR, 'Ar_Sa', sub + '.aspx');
      if (fs.existsSync(target)) aspxFile = `Ar_Sa/${sub}.aspx`;
    }
  } else {
    if (pathname.toLowerCase().startsWith('admin')) {
      const isAdmin = !!(currentUser && (currentUser.role === 'Administrator' || currentUser.role === 'Admin' || currentUser.isAdmin === true));
      if (!isAdmin) {
        res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(render403AccessDenied(false));
      }
      aspxFile = 'Admin/ManageSummit.aspx';
    }
    else if (!pathname || ['default', 'default.aspx', 'home', '~', '~/'].includes(pathname.toLowerCase())) aspxFile = 'Default.aspx';
    else if (['publication', 'publication.aspx'].includes(pathname.toLowerCase())) aspxFile = 'Publication.aspx';
    else if (['schedules', 'schedules.aspx'].includes(pathname.toLowerCase())) aspxFile = 'Schedules.aspx';
    else if (['ceremony', 'ceremony.aspx'].includes(pathname.toLowerCase())) aspxFile = 'Ceremony.aspx';
    else if (['judges', 'judges.aspx', 'speakers', 'speakers.aspx'].includes(pathname.toLowerCase())) aspxFile = 'Speakers.aspx';
    else if (['sponsors', 'sponsors.aspx'].includes(pathname.toLowerCase())) aspxFile = 'Sponsors.aspx';
    else if (['contactus', 'contactus.aspx'].includes(pathname.toLowerCase())) aspxFile = 'ContactUs.aspx';
    else if (['login', 'login.aspx'].includes(pathname.toLowerCase())) {
      if (currentUser) {
        res.writeHead(302, { 'Location': '/Profile' });
        return res.end();
      }
      aspxFile = 'Login.aspx';
    }
    else if (['register', 'register.aspx'].includes(pathname.toLowerCase())) {
      if (currentUser) {
        res.writeHead(302, { 'Location': '/Profile' });
        return res.end();
      }
      aspxFile = 'Register.aspx';
    }
    else if (['dashboard', 'dashboard.aspx'].includes(pathname.toLowerCase())) aspxFile = 'Dashboard.aspx';
    else if (['survey', 'survey.aspx'].includes(pathname.toLowerCase())) aspxFile = 'Survey.aspx';
    else if (['forgotpassword', 'forgotpassword.aspx'].includes(pathname.toLowerCase())) aspxFile = 'ForgotPassword.aspx';
    else if (['resetpassword', 'resetpassword.aspx'].includes(pathname.toLowerCase())) aspxFile = 'ResetPassword.aspx';
    else if (['boothvisit', 'boothvisit.aspx'].includes(pathname.toLowerCase())) aspxFile = 'BoothVisit.aspx';
    else if (['profile', 'profile.aspx'].includes(pathname.toLowerCase())) {
      if (!currentUser) {
        res.writeHead(302, { 'Location': '/Login' });
        return res.end();
      }
      aspxFile = 'Profile.aspx';
    } else {
      const target = path.join(BASE_DIR, pathname + '.aspx');
      if (fs.existsSync(target)) aspxFile = `${pathname}.aspx`;
    }
  }

  if (aspxFile) {
    const full = path.join(BASE_DIR, aspxFile);
    let invTok = false;
    if (aspxFile.toLowerCase().includes('resetpassword')) {
      const parsedReq = url.parse(req.url, true);
      const tok = parsedReq.query.token;
      const tokenInfo = RESET_TOKENS[tok];
      if (!tokenInfo || tokenInfo.used || tokenInfo.expires < Date.now()) {
        invTok = true;
      }
    }
    const html = await parseAspx(full, req.url, { user: currentUser, invalidToken: invTok });
    if (html) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(html);
    }
  }

  // Fallback 404
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 - Not Found');
}

const httpsPort = 7198;
const httpPort = 52541;

if (require.main === module) {
  const requestListener = (req, res) => {
    handleRequest(req, res).catch(err => {
      console.error('Unhandled request error:', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<h3>500 Internal Server Error</h3><pre>${err.stack || err.message}</pre>`);
      }
    });
  };

  // Only this computer by default; set HOST=0.0.0.0 on purpose to share it on the network.
  const HOST = process.env.HOST || '127.0.0.1';
  // Start HTTP Server
  http.createServer(requestListener).listen(httpPort, HOST, () => {
    console.log(`[*] SAIRH HTTP Server active on http://localhost:${httpPort}`);
  });

  // Start HTTPS Server only when a local certificate exists (it is no longer kept in git: make one with mkcert or openssl in .certs/).
  const keyPath = path.join(BASE_DIR, '.certs/key.pem'), certPath = path.join(BASE_DIR, '.certs/cert.pem');
  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    const sslOptions = { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) };
    https.createServer(sslOptions, requestListener).listen(httpsPort, HOST, () => {
      console.log(`[*] SAIRH HTTPS Server active on https://localhost:${httpsPort}`);
    });
  } else {
    console.log('[i] No .certs/key.pem and cert.pem found: HTTPS is off, HTTP only.');
  }

  console.log('==========================================================');
  console.log('  SAIRH - Saudi AI in Radiology Platform Node Server      ');
  console.log(`  HTTPS: https://localhost:${httpsPort}`);
  console.log(`  HTTP:  http://localhost:${httpPort}`);
  console.log('==========================================================');
}

module.exports = {
  ALL_BOOTHS,
  calculateRecommendations,
  getMapStatus,
  registerScan,
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
  parseAspx,
  DEV_USERS,
  RESET_TOKENS,
  handleRequest,
  signSession,
  verifySessionCookie,
  buildSessionCookieHeader,
  buildClearSessionCookieHeader,
  getSafeReturnUrl,
  sanitizeInput,
  splitPhoneNumber,
  normalizeAndValidatePhone,
  validateLinkedInUrl,
  getDbPool,
  getLiveSpeakersDataset,
  computeInitials
};
