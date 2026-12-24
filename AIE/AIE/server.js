/**
 * A preview of the SAIRH website on this computer, without IIS or a database.
 *
 *   node server.js        then open http://localhost:52541
 *
 * It is a stand-in, not the website: the server runs the ASP.NET pages under IIS. This file fills the few server tags the
 * pages use, sends the same security policy as Web.config, and answers the contact form and the chat so both can be tried.
 * Nothing typed into it is stored. Test on IIS Express before publishing: the stand-in hides faults that only IIS shows.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const querystring = require('querystring');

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
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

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

function speakerSessionsOf(sp) {
  return (Array.isArray(sp.Sessions) && sp.Sessions.length) ? sp.Sessions : [sp];
}

function readSpeakers() {
  const list = JSON.parse(fs.readFileSync(path.join(BASE_DIR, 'Content', 'data', 'speakers.json'), 'utf8'));
  return groupSpeakerSessions(list);
}

const PAGES = ['Default', 'Schedules', 'Ceremony', 'Speakers', 'Sponsors', 'ContactUs', 'Privacy'];

/** The .aspx file a clean address stands for, or null. */
function pageFor(pathname) {
  const isArabic = /^ar_sa(\/|$)/i.test(pathname);
  let slug = (isArabic ? pathname.slice(5) : pathname).replace(/^\/+|\/+$/g, '').replace(/\.aspx$/i, '').toLowerCase();
  if (slug === '' || slug === 'home') slug = 'default';
  if (slug === 'judges') slug = 'speakers';
  const name = PAGES.find(p => p.toLowerCase() === slug);
  return name ? (isArabic ? 'Ar_Sa/' : '') + name + '.aspx' : null;
}

/** Fills the server tags of a page and its master page. */
function renderPage(file, requestPath, options = {}) {
  const { errorAlert = null, successAlert = null, formData = {} } = options;
  const strip = s => s.replace(/<%--[\s\S]*?--%>/g, '');
  const page = strip(fs.readFileSync(path.join(BASE_DIR, file), 'utf8'));
  const master = page.match(/MasterPageFile=["']~\/([^"']+)["']/i);
  let rendered = master ? strip(fs.readFileSync(path.join(BASE_DIR, master[1]), 'utf8')) : page;
  const content = id => (page.match(new RegExp('<asp:Content[^>]*ContentPlaceHolderID=["\']' + id + '["\'][^>]*>([\\s\\S]*?)<\\/asp:Content>', 'i')) || [])[1] || '';
  for (const id of ['head', 'ContentPlaceHolder1']) {
    const inner = content(id);
    rendered = rendered.replace(new RegExp('<asp:ContentPlaceHolder[^>]*ID=["\']' + id + '["\'][^>]*>[\\s\\S]*?<\\/asp:ContentPlaceHolder>', 'gi'), () => inner);
  }

  rendered = rendered.replace(/<form\b([^>]*)runat=["']server["']([^>]*)>/gi, '<form$1method="post" action="" novalidate="novalidate"$2>');
  // page title and public addresses, as the masters' code writes them on the real server
  const pageName = path.basename(requestPath).replace(/\.aspx$/i, '');
  const publicName = /^(default|ar_sa)?$/i.test(pageName) ? '' : pageName;
  const enUrl = 'https://www.sairh.ruaahealth.sa/' + publicName, arUrl = 'https://www.sairh.ruaahealth.sa/Ar_Sa/' + publicName;
  const own = /ar_sa/i.test(requestPath) ? arUrl : enUrl;
  rendered = rendered.replace(/<%=\s*SeoTags\(\)\s*%>/g, `<link rel="canonical" href="${own}" />\n    <link rel="alternate" hreflang="en" href="${enUrl}" />\n    <link rel="alternate" hreflang="ar" href="${arUrl}" />\n    <meta property="og:url" content="${own}" />`);
  rendered = rendered.replace(/<%=\s*ResolveUrl\(["']~?\/?([^"']*)["']\)\s*%>/g, '/$1');
  rendered = rendered.replace(/<%=\s*DateTime\.Now\.Year(?:\.ToString\(\))?\s*%>/g, String(new Date().getFullYear()));
  rendered = rendered.replace(/<%=\s*([a-zA-Z0-9_]+)\.ClientID\s*%>/g, '$1');
  rendered = rendered.replace(/<%@[\s\S]*?%>/g, '');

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
      // as ASP.NET writes it: the class goes on a span around the box and its label
      return `<span${cls ? ` class="${cls}"` : ''}>${inputHtml.replace(cls ? ` class="${cls}"` : '', '')}<label for="${id}">${txt}</label></span>`;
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

  // The language button is an asp:HyperLink
  rendered = rendered.replace(/<asp:HyperLink([^>]*)>([\s\S]*?)<\/asp:HyperLink>/gi, (m, attrs, body) => {
    const id = (attrs.match(/ID=["']([^"']+)["']/i) || [])[1] || '';
    const cls = (attrs.match(/CssClass=["']([^"']+)["']/i) || [])[1] || '';
    const url = ((attrs.match(/NavigateUrl=["']([^"']+)["']/i) || [])[1] || '#').replace('~/', '/');
    return `<a href="${url}" id="${id}" class="${cls}">${body}</a>`;
  });

  if (errorAlert || successAlert) {
    const kind = errorAlert ? 'alert-danger' : 'alert-success';
    rendered = rendered.replace(/<div[^>]*id=["']divError["'][^>]*>[\s\S]*?<\/div>/i, () => `<div id="divError" class="auth-alert alert ${kind}" style="display:block;" role="alert">${errorAlert || successAlert}</div>`);
  }

  // Render <asp:Repeater ID="rptSpeakers"> from Content/data/speakers.json, as Speakers.aspx.cs does
  if (rendered.includes('rptSpeakers')) {
    const isArPage = requestPath.toLowerCase().includes('/ar_sa');
    const spList = readSpeakers();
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

    rendered = rendered.replace(/<asp:Repeater[^>]*ID=["']rptSpeakers["'][^>]*>[\s\S]*?<\/asp:Repeater>/gi, cardsHtml.join('\n'));
  }

  // Dynamic active navigation highlight
  const reqLower = requestPath.toLowerCase();
  const isAr = reqLower.includes('/ar_sa');

  if (isAr) {
    if (reqLower.includes('schedules')) rendered = rendered.replace('id="linkSchedulesAr"', 'id="linkSchedulesAr" class="active"');
    else if (reqLower.includes('ceremony')) rendered = rendered.replace('id="linkCeremonyAr"', 'id="linkCeremonyAr" class="active"');
    else if (reqLower.includes('judges') || reqLower.includes('speaker')) rendered = rendered.replace('id="linkSpeakersAr"', 'id="linkSpeakersAr" class="active"').replace('id="linkJudgesAr"', 'id="linkJudgesAr" class="active"');
    else if (reqLower.includes('sponsors')) rendered = rendered.replace('id="linkSponsorsAr"', 'id="linkSponsorsAr" class="active"');
    else if (reqLower.includes('contactus')) rendered = rendered.replace('id="linkContactUsAr"', 'id="linkContactUsAr" class="active"');
    else if (reqLower === '/ar_sa' || reqLower === '/ar_sa/' || reqLower.endsWith('/default') || reqLower.endsWith('/default.aspx')) rendered = rendered.replace('id="linkHomeAr"', 'id="linkHomeAr" class="active"');
  } else {
    if (reqLower.includes('schedules')) rendered = rendered.replace('id="linkSchedules"', 'id="linkSchedules" class="active"');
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

  rendered = rendered.replace(/href="~\//g, 'href="/');
  // what the page leaves at visible="false" stays off screen, as ASP.NET leaves it out
  return rendered.replace(/<(div|p|span)\b([^>]*)\brunat=["']server["']([^>]*)\bvisible=["']false["']/gi, '<$1$2runat="server"$3hidden style="display:none"');
}

function send(res, status, type, body) {
  res.writeHead(status, { 'Content-Type': type });
  res.end(body);
}
const sendHtml = (res, html) => send(res, 200, 'text/html; charset=utf-8', html);
const sendJson = (res, status, value) => send(res, status, 'application/json; charset=utf-8', JSON.stringify(value));

/** The contact form: the same checks as ContactUs.aspx.cs, nothing saved. */
function contact(req, res, file, requestPath, post) {
  const isArabic = file.startsWith('Ar_Sa/');
  const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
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
      const html = renderPage(file, requestPath, { errorAlert: errHtml, formData: post });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(html);
    }

    const successMsg = isArabic
      ? 'تم إرسال رسالتك بنجاح! شكراً لتواصلك مع فريق SAIRH 2027.'
      : 'Your message has been submitted successfully! Thank you for contacting SAIRH 2027.';

    if (isAjax) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ success: true, message: successMsg }));
    }

    const html = renderPage(file, requestPath, { successAlert: successMsg, formData: {} });
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
}

/** The chat: its ready answers come from the same file the real server reads. */
function chat(res, payload) {
  const message = String(payload.message || '').trim();
  const arabic = payload.language === 'ar';
  if (!message) return sendJson(res, 400, { error: 'Message cannot be empty.' });
  const norm = s => String(s || '').trim().replace(/[?؟!.]$/, '').trim().toLowerCase();
  const faqs = JSON.parse(fs.readFileSync(path.join(BASE_DIR, 'Content/data/faqs.json'), 'utf8'));
  for (const q of faqs.flatMap(cat => cat.questions || [])) {
    if (norm(q.questionEn) === norm(message) || norm(q.questionAr) === norm(message)) {
      return sendJson(res, 200, { answer: arabic ? q.answerAr : q.answerEn, source: 'faq' });
    }
  }
  sendJson(res, 200, { answer: arabic ? 'يمكنك تصفّح البرنامج والمتحدثين من القائمة العلوية، أو التواصل معنا من صفحة «تواصل معنا».' : 'Please browse the program and speakers from the menu, or write to us on the Contact page.', source: 'default' });
}

function handleRequest(req, res) {
  const requestPath = new URL(req.url, 'http://localhost').pathname;
  let pathname;
  try { pathname = decodeURIComponent(requestPath).replace(/^\/+/, ''); } catch (e) { return send(res, 400, 'text/plain', 'Bad request'); }

  // the same browser policy as the real server, so the preview fails where the server would
  const policy = fs.readFileSync(path.join(BASE_DIR, 'Web.config'), 'utf8').match(/name="Content-Security-Policy" value="([^"]*)"/);
  if (policy) res.setHeader('Content-Security-Policy', policy[1]);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');

  // Old addresses, as LegacyAppRedirect.cs and RouteConfig.cs answer them on the real site.
  const clean = pathname.toLowerCase().replace(/\.aspx$/, '').replace(/\/+$/, '');
  const slug = clean.replace(/^ar_sa\//, '');
  if (['login', 'register', 'profile', 'forgotpassword', 'resetpassword', 'survey', 'boothvisit', 'qrcode', 'dashboard'].includes(slug)) {
    res.writeHead(302, { Location: (clean.startsWith('ar_sa/') ? '/Ar_Sa/' : '/') + '#qr-section' });
    return res.end();
  }
  if (slug === 'publication' || slug === 'publication_m') {
    res.writeHead(302, { Location: (clean.startsWith('ar_sa/') ? '/Ar_Sa/' : '/') + 'Ceremony' });
    return res.end();
  }
  const retired = { judges_m: 'Speakers', schedules_m: 'Schedules' }[clean];
  if (retired) { res.writeHead(301, { Location: '/' + retired }); return res.end(); }

  // Without a database the real site answers with these files too (ContentController); there is no summit information to add.
  const content = { 'api/content/agenda': 'agenda.json', 'api/content/speakers': 'speakers.json' }[clean];
  if (content && req.method === 'GET') return send(res, 200, 'application/json; charset=utf-8', fs.readFileSync(path.join(BASE_DIR, 'Content/data', content)));
  if (clean === 'api/content/summit') return send(res, 503, 'text/plain; charset=utf-8', 'No database');

  if (clean === 'api/chat/faqs' && req.method === 'GET') {
    return send(res, 200, 'application/json; charset=utf-8', fs.readFileSync(path.join(BASE_DIR, 'Content/data/faqs.json')));
  }

  // Files: only the public folders and the few files at the top that browsers and search engines ask for.
  const asset = pathname.replace(/^ar_sa\/(?=(content|scripts)\/)/i, '');
  if (/^(content|scripts)\/|^(robots\.txt|sitemap\.xml|favicon\.ico)$/i.test(asset)) {
    const filePath = path.resolve(BASE_DIR, asset);
    const type = MIME_TYPES[path.extname(filePath).toLowerCase()];
    if (type && filePath.startsWith(BASE_DIR + path.sep) && !/\.\.|\\\./.test(asset) && fs.existsSync(filePath)) {
      res.writeHead(200, { 'Content-Type': type });
      return fs.createReadStream(filePath).pipe(res);
    }
    return send(res, 404, 'text/plain; charset=utf-8', 'Not found');
  }

  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 1e6) req.destroy(); });
    req.on('end', () => {
      let data;
      try { data = /json/.test(req.headers['content-type'] || '') ? JSON.parse(body) : querystring.parse(body); }
      catch (e) { return sendJson(res, 400, { error: 'Bad request.' }); }
      if (clean === 'api/chat/ask') return chat(res, data);
      const file = pageFor(pathname);
      if (file && /ContactUs\.aspx$/.test(file)) return contact(req, res, file, requestPath, data);
      if (file) return sendHtml(res, renderPage(file, requestPath));
      send(res, 404, 'text/plain; charset=utf-8', '404 - Not Found');
    });
    return;
  }

  const file = pageFor(pathname);
  if (file && fs.existsSync(path.join(BASE_DIR, file))) return sendHtml(res, renderPage(file, requestPath));
  send(res, 404, 'text/plain; charset=utf-8', '404 - Not Found');
}

// Only this computer by default; set HOST=0.0.0.0 on purpose to share it on the network.
const PORT = 52541;
http.createServer((req, res) => {
  try { handleRequest(req, res); }
  catch (err) {
    console.error(err);
    if (!res.headersSent) send(res, 500, 'text/plain; charset=utf-8', 'The preview could not answer. See the terminal.');
  }
}).listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`SAIRH preview: http://localhost:${PORT}`));
