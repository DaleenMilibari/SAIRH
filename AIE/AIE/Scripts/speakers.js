/**
 * SAIRH 2027 - Interactive Speakers & Filters Engine
 * Handles real-time search, track filtering, and responsive modal display.
 */

(function () {
  'use strict';

  var currentTrack = 'all';
  var currentSearch = '';

  /**
   * Normalizes text for resilient English & Arabic comparison:
   * Strips diacritics/tashkeel, unifies Arabic alef/taa marbuta/alef maksura, and trims whitespace.
   */
  function normalizeText(str) {
    if (!str) return '';
    return str
      .toString()
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '') // Remove Arabic tashkeel / harakat
      .replace(/[أإآٱ]/g, 'ا')               // Normalize Alef variations
      .replace(/ة/g, 'ه')                    // Normalize Taa Marbuta
      .replace(/ى/g, 'ي')                    // Normalize Alef Maksura
      .replace(/&[a-z0-9#]+;/gi, ' ')        // Remove HTML entities like &mdash;
      .replace(/[\r\n\t]+/g, ' ')
      .trim();
  }

  function initSpeakers() {
    var trackButtons = document.querySelectorAll('.track-tab-btn');
    var searchInput = document.getElementById('speakerSearch');
    var clearSearchBtn = document.getElementById('clearSearchBtn');
    var resetFiltersBtn = document.getElementById('btnResetFilters');

    // Search input (first filter)
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        currentSearch = this.value;
        if (clearSearchBtn) {
          clearSearchBtn.style.display = currentSearch.trim().length > 0 ? 'inline-flex' : 'none';
        }
        applyFilters();
      });
    }

    // Clear search button
    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', function () {
        if (searchInput) {
          searchInput.value = '';
          currentSearch = '';
          clearSearchBtn.style.display = 'none';
          searchInput.focus();
          applyFilters();
        }
      });
    }

    // Track tabs (below search bar)
    trackButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        trackButtons.forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
        currentTrack = this.getAttribute('data-track') || 'all';
        applyFilters();
      });
    });

    // Reset filters button
    if (resetFiltersBtn) {
      resetFiltersBtn.addEventListener('click', window.resetAllFilters);
    }

    // Close modal on ESC key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        window.closeSpeakerModal();
      }
    });

    // Check URL parameters (e.g. ?track=track-a)
    try {
      var params = new URLSearchParams(window.location.search);
      var trackParam = params.get('track');
      if (trackParam) {
        var targetBtn = document.querySelector('.track-tab-btn[data-track="' + trackParam.toLowerCase() + '"]');
        if (targetBtn) {
          targetBtn.click();
        }
      }
    } catch (e) {
      // Ignore URLSearchParams error on legacy browsers
    }
    updateCounts();
    applyFilters();
  }

  // A speaker may have sessions in several tracks: data-tracks holds them all (space separated).
  function cardTracks(card) {
    return (card.getAttribute('data-tracks') || card.getAttribute('data-track') || '')
      .toLowerCase().trim().split(/\s+/).filter(Boolean);
  }
  function countTrack(track) {
    return Array.prototype.filter.call(document.querySelectorAll('.speaker-card'), function (c) {
      return cardTracks(c).indexOf(track) !== -1;
    }).length;
  }

  function updateCounts() {
    var cards = document.querySelectorAll('.speaker-card');
    var totalCards = cards.length;
    var trackACards = countTrack('track-a');
    var trackBCards = countTrack('track-b');
    var trackCCards = countTrack('track-c');

    var totalBadge = document.querySelector('.track-tab-btn[data-track="all"] .tab-count');
    if (totalBadge) totalBadge.textContent = totalCards;
    var trackABadge = document.querySelector('.track-tab-btn[data-track="track-a"] .tab-count');
    if (trackABadge) trackABadge.textContent = trackACards;
    var trackBBadge = document.querySelector('.track-tab-btn[data-track="track-b"] .tab-count');
    if (trackBBadge) trackBBadge.textContent = trackBCards;
    var trackCBadge = document.querySelector('.track-tab-btn[data-track="track-c"] .tab-count');
    if (trackCBadge) trackCBadge.textContent = trackCCards;

    var totalCountEl = document.getElementById('speakersTotalCount');
    if (totalCountEl) totalCountEl.textContent = totalCards;
  }

  function applyFilters() {
    var cards = document.querySelectorAll('.speaker-card');
    var visibleCount = 0;
    var emptyState = document.getElementById('speakersEmptyState');
    var countEl = document.getElementById('speakersCount');
    var resetBtn = document.getElementById('btnResetFilters');

    var rawSearch = (currentSearch || '').trim();
    var normSearch = normalizeText(rawSearch);
    var searchTokens = normSearch ? normSearch.split(/\s+/).filter(Boolean) : [];

    cards.forEach(function (card) {
      var cardTrack = (card.getAttribute('data-track') || '').toLowerCase().trim();

      // Gather card fields for targeted matching (speaker name, session title, track name, role, org, room)
      var speakerName = card.getAttribute('data-name') || '';
      var lectureTitle = card.getAttribute('data-lecture') || '';
      var trackName = card.getAttribute('data-track-name') || '';
      var role = card.getAttribute('data-role') || '';
      var org = card.getAttribute('data-org') || '';
      var room = card.getAttribute('data-room') || '';
      var sessionRole = card.getAttribute('data-session-role') || '';

      var combinedText = (
        speakerName + ' ' +
        lectureTitle + ' ' +
        trackName + ' ' +
        role + ' ' +
        org + ' ' +
        room + ' ' +
        sessionRole + ' ' +
        card.textContent
      );

      var normCardText = normalizeText(combinedText);

      // Track match
      var matchTrack = (currentTrack === 'all' || cardTracks(card).indexOf(currentTrack) !== -1);

      // Search match: all tokens must be present
      var matchSearch = true;
      if (searchTokens.length > 0) {
        matchSearch = searchTokens.every(function (token) {
          return normCardText.indexOf(token) !== -1;
        });
      }

      var isFiltered = (currentTrack !== 'all' || searchTokens.length > 0);
      if (matchTrack && matchSearch) {
        card.style.display = '';
        if (isFiltered) {
          card.classList.add('is-revealed');
        }
        visibleCount++;
      } else {
        card.style.display = 'none';
      }
    });

    if (countEl) {
      countEl.textContent = visibleCount;
    }

    if (emptyState) {
      if (visibleCount === 0) {
        emptyState.classList.add('active');
      } else {
        emptyState.classList.remove('active');
      }
    }

    // Show reset button if search is filled or a specific track is chosen
    var isFiltered = (currentTrack !== 'all' || searchTokens.length > 0);
    if (resetBtn) {
      resetBtn.style.display = isFiltered ? 'inline-flex' : 'none';
    }
  }

  window.filterToTrack = function (trackId) {
    if (currentTrack === trackId) {
      currentTrack = 'all';
    } else {
      currentTrack = trackId || 'all';
    }

    var trackButtons = document.querySelectorAll('.track-tab-btn');
    trackButtons.forEach(function (b) {
      if (b.getAttribute('data-track') === currentTrack) {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });

    applyFilters();

    var filterSec = document.getElementById('speakersFilterSection');
    if (filterSec) {
      filterSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  window.resetAllFilters = function () {
    currentTrack = 'all';
    currentSearch = '';

    var trackButtons = document.querySelectorAll('.track-tab-btn');
    trackButtons.forEach(function (b) {
      if (b.getAttribute('data-track') === 'all') {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });

    var searchInput = document.getElementById('speakerSearch');
    if (searchInput) searchInput.value = '';

    var clearSearchBtn = document.getElementById('clearSearchBtn');
    if (clearSearchBtn) clearSearchBtn.style.display = 'none';

    applyFilters();
  };

  window.openSpeakerModal = function (card) {
    if (!card) return;
    var modal = document.getElementById('speakerModal');
    if (!modal) return;

    var name = card.getAttribute('data-name') || (card.querySelector('.speaker-name') ? card.querySelector('.speaker-name').textContent : '');
    var role = card.getAttribute('data-role') || (card.querySelector('.speaker-title') ? card.querySelector('.speaker-title').textContent : '');
    var org = card.getAttribute('data-org') || (card.querySelector('.speaker-org span') ? card.querySelector('.speaker-org span').textContent : '');
    var lecture = card.getAttribute('data-lecture') || (card.querySelector('.speaker-lecture-title') ? card.querySelector('.speaker-lecture-title').textContent : '');
    var initials = card.getAttribute('data-initials') || 'SP';
    var flag = card.getAttribute('data-flag') || '🇸🇦';
    var photo = card.getAttribute('data-photo') || '';
    var cv = card.getAttribute('data-cv') || '';
    var trackName = card.getAttribute('data-track-name') || '';
    var sessionRole = card.getAttribute('data-session-role') || '';
    var room = card.getAttribute('data-room') || '';
    var time = card.getAttribute('data-time') || '';
    var day = card.getAttribute('data-day') || '';

    // Normalize paths to absolute root so they work from any route
    if (photo && !photo.startsWith('/') && !photo.startsWith('http')) {
      photo = '/' + photo;
    }
    if (cv && !cv.startsWith('/') && !cv.startsWith('http')) {
      cv = '/' + cv;
    }

    // Populate modal elements: Photo, Name, Job Title, Organisation, Lecture, and CV PDF button
    var nameEl = document.getElementById('modalSpeakerName');
    if (nameEl) nameEl.textContent = name;

    var roleEl = document.getElementById('modalSpeakerRole');
    if (roleEl) {
      roleEl.textContent = role;
      roleEl.style.display = role ? 'block' : 'none';
    }

    var orgEl = document.getElementById('modalSpeakerOrg');
    var orgWrap = document.getElementById('modalSpeakerOrgWrap');
    if (orgEl) {
      var orgSpan = orgEl.querySelector('span');
      if (orgSpan) orgSpan.textContent = org;
      else orgEl.textContent = org;
    }
    if (orgWrap) {
      orgWrap.style.display = org ? 'inline-flex' : 'none';
    }

    // Lecture & Presentation Details
    var lectureEl = document.getElementById('modalLectureTitle');
    var lectureWrap = document.getElementById('modalLectureWrapper');
    var sessions = [];
    try { sessions = JSON.parse(card.getAttribute('data-sessions') || '[]'); } catch (e) { sessions = []; }
    var multi = sessions.length > 1;
    if (lectureEl) {
      if (multi) {
        var isArModal = document.documentElement.getAttribute('dir') === 'rtl' || document.body.getAttribute('dir') === 'rtl';
        lectureEl.textContent = '';
        var decode = function (t) { var ta = document.createElement('textarea'); ta.innerHTML = t || ''; return ta.value; };
        sessions.forEach(function (sx, i) {
          var item = document.createElement('div');
          item.style.marginTop = i ? '14px' : '0';
          var t = document.createElement('div');
          t.textContent = (i + 1) + '. ' + decode(sx.lecture);
          item.appendChild(t);
          var meta = [];
          if (sx.trackName) meta.push(decode(sx.trackName));
          if (sx.day) meta.push((isArModal ? 'اليوم ' : 'Day ') + sx.day);
          if (sx.time) meta.push(sx.time);
          if (sx.room) meta.push(sx.room);
          if (meta.length) {
            var m = document.createElement('div');
            m.style.cssText = 'font-size:0.8rem;font-weight:400;opacity:0.75;margin-top:4px;';
            m.textContent = meta.join(' \u2022 ');
            item.appendChild(m);
          }
          lectureEl.appendChild(item);
        });
      } else {
        lectureEl.textContent = lecture;
      }
    }
    if (lectureWrap) {
      lectureWrap.style.display = (lecture || multi) ? 'block' : 'none';
    }

    // Session Meta: Room, Time, Day
    var roomEl = document.getElementById('modalMetaRoom');
    var roomWrap = document.getElementById('modalMetaRoomWrap');
    if (roomEl) roomEl.textContent = room;
    if (roomWrap) roomWrap.style.display = room ? 'inline-flex' : 'none';

    var timeEl = document.getElementById('modalMetaTime');
    var timeWrap = document.getElementById('modalMetaTimeWrap');
    if (timeEl) timeEl.textContent = time;
    if (timeWrap) timeWrap.style.display = time ? 'inline-flex' : 'none';

    var dayEl = document.getElementById('modalMetaDay');
    var dayWrap = document.getElementById('modalMetaDayWrap');
    if (dayEl) {
      var isAr = document.documentElement.getAttribute('dir') === 'rtl' || document.body.getAttribute('dir') === 'rtl';
      dayEl.textContent = day ? (isAr ? ('اليوم ' + day) : ('Day ' + day)) : '';
    }
    if (dayWrap) dayWrap.style.display = day ? 'inline-flex' : 'none';

    var metaRow = document.getElementById('modalSessionMeta');
    if (metaRow) {
      metaRow.style.display = (!multi && (room || time || day)) ? 'flex' : 'none';
    }

    var initialsEl = document.getElementById('modalSpeakerInitials');
    if (initialsEl) initialsEl.textContent = initials;

    var flagEl = document.getElementById('modalSpeakerFlag');
    if (flagEl) flagEl.textContent = flag;

    // Speaker Photo
    var photoEl = document.getElementById('modalSpeakerPhoto');
    if (photoEl) {
      if (photo) {
        photoEl.src = photo;
        photoEl.style.display = 'block';
        if (initialsEl) initialsEl.style.display = 'none';
      } else {
        photoEl.src = '';
        photoEl.style.display = 'none';
        if (initialsEl) initialsEl.style.display = 'flex';
      }
    }

    // Speaker CV PDF Button (View in new tab)
    var cvBtn = document.getElementById('modalCvBtn');
    var noCvMsg = document.getElementById('modalNoCvMsg');
    if (cvBtn) {
      if (cv) {
        cvBtn.href = cv;
        cvBtn.target = '_blank';
        cvBtn.rel = 'noopener noreferrer';
        cvBtn.removeAttribute('download');
        cvBtn.style.display = 'inline-flex';
        if (noCvMsg) noCvMsg.style.display = 'none';
      } else {
        cvBtn.style.display = 'none';
        if (noCvMsg) noCvMsg.style.display = 'inline-flex';
      }
    }

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  window.closeSpeakerModal = function () {
    var modal = document.getElementById('speakerModal');
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  };

  /**
   * Reloads speakers live from the /api/speakers database endpoint and refreshes the grid dynamically.
   */
  window.reloadSpeakers = async function () {
    try {
      var isAr = document.documentElement.getAttribute('dir') === 'rtl' || window.location.pathname.toLowerCase().includes('/ar_sa');
      var res = await fetch('/api/speakers?lang=' + (isAr ? 'ar' : 'en'), { cache: 'no-store' });
      if (!res.ok) return;
      var data = await res.json();
      if (!data || !data.speakers) return;

      var grid = document.getElementById('speakersGrid');
      if (!grid) return;

      var trackIcons = { 'track-a': 'bi bi-cpu', 'track-b': 'bi bi-activity', 'track-c': 'bi bi-lightbulb' };
      var sectorIcons = { 'clinical': 'bi bi-hospital', 'academic': 'bi bi-mortarboard', 'industry': 'bi bi-building', 'international': 'bi bi-globe' };

      grid.innerHTML = data.speakers.map(function (s) {
        var track = (s.track || 'track-a').toLowerCase();
        var sector = (s.sector || 'clinical').toLowerCase();
        var region = (s.region || 'national').toLowerCase();
        var tIcon = trackIcons[track] || 'bi bi-cpu';
        var sIcon = sectorIcons[sector] || 'bi bi-hospital';

        var tBadge = isAr ? (track === 'track-a' ? 'المسار أ' : track === 'track-b' ? 'المسار ب' : 'المسار ج') : (track === 'track-a' ? 'Track A' : track === 'track-b' ? 'Track B' : 'Track C');
        var sBadge = isAr ? (sector === 'clinical' ? 'قطاع سريري' : sector === 'academic' ? 'قطاع أكاديمي' : sector === 'industry' ? 'قطاع صناعي' : 'دولي') : (sector === 'clinical' ? 'Clinical' : sector === 'academic' ? 'Academic' : sector === 'industry' ? 'Industry' : 'International');
        var sessArr = (s.sessions && s.sessions.length) ? s.sessions : [{ lectureTitle: s.lectureTitle, track: track, trackName: s.trackName, room: s.room, day: s.day, time: s.time, sessionRole: s.sessionRole }];
        var lecturesArr = sessArr.map(function (x) { return x.lectureTitle || ''; }).filter(Boolean);
        var tracksArr = [];
        sessArr.forEach(function (x) { var t = (x.track || track).toLowerCase(); if (tracksArr.indexOf(t) === -1) tracksArr.push(t); });
        var badgeOf = function (t) { return isAr ? (t === 'track-a' ? 'المسار أ' : t === 'track-b' ? 'المسار ب' : 'المسار ج') : (t === 'track-a' ? 'Track A' : t === 'track-b' ? 'Track B' : 'Track C'); };
        var trackTags = tracksArr.map(function (t) {
          return '<span class="speaker-track-tag tag-' + t + '" onclick="filterToTrack(\'' + t + '\')" style="cursor:pointer;"><i class="' + (trackIcons[t] || 'bi bi-cpu') + '"></i> ' + badgeOf(t) + '</span>';
        }).join('');
        var attrEsc = function (v) { return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
        var sessionsAttr = attrEsc(JSON.stringify(sessArr.map(function (x) {
          return { lecture: x.lectureTitle || '', track: x.track || track, trackName: x.trackName || '', room: x.room || '', day: x.day || 1, time: x.time || '', role: x.sessionRole || '' };
        })));
        var lecLabel = isAr ? 'عنوان المحاضرة' : 'Lecture Presentation';
        if (lecturesArr.length > 1) lecLabel = isAr ? 'المحاضرات' : 'Lecture Presentations';
        var quickBtn = isAr ? 'نظرة سريعة' : 'Quick Overview';

        var lecHtml = lecturesArr.length ? '<div class="speaker-lecture-card">' +
            '<div class="speaker-lecture-label"><i class="bi bi-mic-fill"></i> ' + lecLabel + '</div>' +
            lecturesArr.map(function (t, i) { return '<p class="speaker-lecture-title"' + (i ? ' style="margin-top:10px;"' : '') + '>' + t + '</p>'; }).join('') +
        '</div>' : '';

        return '<article class="speaker-card ' + track + '"' +
          ' data-photo="' + (s.photo || '') + '"' +
          ' data-cv="' + (s.cvPdfPath || '') + '"' +
          ' data-track="' + track + '"' +
          ' data-tracks="' + tracksArr.join(' ') + '"' +
          ' data-sessions="' + sessionsAttr + '"' +
          ' data-sector="' + sector + '"' +
          ' data-region="' + region + '"' +
          ' data-name="' + (s.name || '') + '"' +
          ' data-role="' + (s.role || '') + '"' +
          ' data-org="' + (s.organization || '') + '"' +
          ' data-lecture="' + attrEsc(lecturesArr.join(' | ')) + '"' +
          ' data-track-name="' + (s.trackName || '') + '"' +
          ' data-sector-name="' + (s.sectorName || '') + '"' +
          ' data-region-name="' + (s.regionName || '') + '"' +
          ' data-flag="' + (s.flag || '🇸🇦') + '"' +
          ' data-initials="' + (s.initials || 'SP') + '"' +
          ' data-room="' + (s.room || '') + '"' +
          ' data-time="' + (s.time || '') + '"' +
          ' data-day="' + (s.day || 1) + '"' +
          ' data-session-role="' + (s.sessionRole || '') + '">' +
          '<div class="speaker-card-header">' +
              '<span style="display:inline-flex;gap:6px;flex-wrap:wrap;">' + trackTags + '</span>' +
              '<span class="speaker-sector-tag">' +
                  '<i class="' + sIcon + '"></i> ' + sBadge +
              '</span>' +
          '</div>' +
          '<div class="speaker-avatar-wrap">' +
              '<img src="' + (s.photo || '') + '" alt="' + (s.name || '') + '" class="speaker-avatar-img" onerror="this.style.display=\'none\'; this.nextElementSibling.style.display=\'flex\';" />' +
              '<div class="speaker-monogram" style="display:none;">' + (s.initials || 'SP') + '</div>' +
              '<span class="speaker-badge-flag" title="' + (s.regionName || '') + '">' + (s.flag || '🇸🇦') + '</span>' +
          '</div>' +
          '<div class="speaker-body">' +
              '<h3 class="speaker-name">' + (s.name || '') + '</h3>' +
              '<p class="speaker-title">' + (s.role || '') + '</p>' +
              '<p class="speaker-org">' +
                  '<i class="bi bi-bank sairh-organization-icon"></i>' +
                  '<span>' + (s.organization || '') + '</span>' +
              '</p>' +
              lecHtml +
          '</div>' +
          '<div class="speaker-card-actions">' +
              '<button type="button" class="btn-speaker-detail" onclick="openSpeakerModal(this.closest(\'.speaker-card\'))">' +
                  '<i class="bi bi-info-circle"></i> ' + quickBtn +
              '</button>' +
          '</div>' +
        '</article>';
      }).join('\n');

      updateCounts();
      applyFilters();
    } catch (err) {
      console.warn('[SAIRH Speakers] Client-side reload error:', err);
    }
  };

  // Close modal on Escape key press
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      window.closeSpeakerModal();
    }
  });

  // Initialize once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSpeakers);
  } else {
    initSpeakers();
  }
})();
