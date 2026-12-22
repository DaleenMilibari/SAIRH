const boothLayout = {
    // Top row R1 to R12
    R1: { x: 90, y: 35 },  R2: { x: 140, y: 35 }, R3: { x: 190, y: 35 }, R4: { x: 240, y: 35 },
    R5: { x: 290, y: 35 }, R6: { x: 340, y: 35 }, R7: { x: 390, y: 35 }, R8: { x: 440, y: 35 },
    R9: { x: 490, y: 35 }, R10: { x: 540, y: 35 }, R11: { x: 590, y: 35 }, R12: { x: 640, y: 35 },

    // Left column R13 to R18
    R13: { x: 35, y: 70 },  R14: { x: 35, y: 98 },  R15: { x: 35, y: 126 },
    R16: { x: 35, y: 154 }, R17: { x: 35, y: 182 }, R18: { x: 35, y: 210 },

    // Bottom row R19 to R30
    R19: { x: 90, y: 220 },  R20: { x: 140, y: 220 }, R21: { x: 190, y: 220 }, R22: { x: 240, y: 220 },
    R23: { x: 290, y: 220 }, R24: { x: 340, y: 220 }, R25: { x: 390, y: 220 }, R26: { x: 440, y: 220 },
    R27: { x: 490, y: 220 }, R28: { x: 540, y: 220 }, R29: { x: 590, y: 220 }, R30: { x: 640, y: 220 },

    // Sponsor Hall: Left column (S1 - S7)
    S1: { x: 755, y: 195 }, S2: { x: 755, y: 235 }, S3: { x: 755, y: 275 },
    S4: { x: 755, y: 315 }, S5: { x: 755, y: 355 }, S6: { x: 755, y: 395 }, S7: { x: 755, y: 435 },

    // Sponsor Hall: Right column (S8 - S15)
    S8:  { x: 920, y: 115 }, S9:  { x: 920, y: 155 }, S10: { x: 920, y: 195 }, S11: { x: 920, y: 235 },
    S12: { x: 920, y: 275 }, S13: { x: 920, y: 315 }, S14: { x: 920, y: 355 }, S15: { x: 920, y: 395 }
};

let activeSelectedBooth = null;
let localBoothsCache = [];
let currentFilter = 'all';
let activeSearchQuery = '';
let currentZoom = 1.0;

function initSVGFloorPlan() {
    // Attach tooltip to document.body so it is never clipped by parent overflow or obscured by toolbar
    const tooltip = document.getElementById("boothHoverTooltip");
    if (tooltip && tooltip.parentElement !== document.body) {
        document.body.appendChild(tooltip);
    }

    const container = document.getElementById("booths-layer");
    if (!container) return;
    let markup = "";

    for (const [code, pos] of Object.entries(boothLayout)) {
        const isSponsor = code.startsWith("S");
        const w = isSponsor ? 64 : 42;
        const h = isSponsor ? 30 : 22;

        markup += `
          <g id="group-${code}" data-booth="${code}">
            <rect id="rect-${code}" class="booth-rect" x="${pos.x}" y="${pos.y}" width="${w}" height="${h}" rx="6" fill="${isSponsor ? 'var(--sponsor-color)' : 'var(--research-color)'}" stroke="${isSponsor ? 'var(--sponsor-stroke)' : 'var(--research-stroke)'}" stroke-width="1.5" />
            <text id="text-${code}" class="booth-label" x="${pos.x + w / 2}" y="${pos.y + h / 2}">${code}</text>
          </g>
        `;
    }
    container.innerHTML = markup;
    Array.prototype.forEach.call(container.querySelectorAll("g[data-booth]"), function (g) {
        const code = g.getAttribute("data-booth");
        g.addEventListener("click", function (e) { handleBoothClick(e, code); });
        g.addEventListener("mouseenter", function (e) { showBoothTooltip(e, code); });
        g.addEventListener("mousemove", moveBoothTooltip);
        g.addEventListener("mouseleave", hideBoothTooltip);
    });
}

function setMapFilter(filterType) {
    currentFilter = filterType;
    const pills = document.querySelectorAll(".expo-filter-pill");
    pills.forEach(p => p.classList.remove("active"));
    
    const targetMap = {
        'all': 'fltAll',
        'sponsor': 'fltSponsors',
        'research': 'fltResearch'
    };
    const btn = document.getElementById(targetMap[filterType]);
    if (btn) btn.classList.add("active");

    applyFilterAndSearch();
}

function handleMapSearch(val) {
    activeSearchQuery = (val || "").trim().toLowerCase();
    const btnClear = document.getElementById("btnClearMapSearch");
    if (btnClear) btnClear.style.display = activeSearchQuery ? "inline-block" : "none";
    applyFilterAndSearch();
}

function clearMapSearch() {
    const input = document.getElementById("mapSearchInput");
    if (input) input.value = "";
    activeSearchQuery = "";
    const btnClear = document.getElementById("btnClearMapSearch");
    if (btnClear) btnClear.style.display = "none";
    applyFilterAndSearch();
}

function applyFilterAndSearch() {
    let matchCount = 0;
    const noticeEl = document.getElementById("searchMatchNotice");

    for (const [code] of Object.entries(boothLayout)) {
        const rect = document.getElementById(`rect-${code}`);
        const b = localBoothsCache.find(x => x.boothCode === code);
        if (!rect) continue;

        let matchesFilter = true;
        if (currentFilter === 'sponsor') {
            matchesFilter = code.startsWith('S');
        } else if (currentFilter === 'research') {
            matchesFilter = code.startsWith('R');
        }

        let matchesSearch = true;
        if (activeSearchQuery) {
            const searchStr = `${code} ${b ? b.name : ''} ${b && b.organization ? b.organization : ''} ${(b && b.categories) ? b.categories.join(' ') : ''}`.toLowerCase();
            matchesSearch = searchStr.includes(activeSearchQuery);
        }

        if (matchesFilter && matchesSearch) {
            rect.classList.remove("dimmed");
            if (activeSearchQuery) {
                rect.classList.add("highlighted-match");
            } else {
                rect.classList.remove("highlighted-match");
            }
            matchCount++;
        } else {
            rect.classList.add("dimmed");
            rect.classList.remove("highlighted-match");
        }
    }

    if (noticeEl) {
        if (activeSearchQuery) {
            noticeEl.style.display = "inline";
            noticeEl.innerText = `Matches: ${matchCount} booth${matchCount === 1 ? '' : 's'}`;
        } else {
            noticeEl.style.display = "none";
        }
    }
}

function handleBoothClick(e, boothCode) {
    showBoothTooltip(e, boothCode);
    openBoothModal(boothCode);
}

// Tooltip Handlers
function showBoothTooltip(e, boothCode) {
    const tooltip = document.getElementById("boothHoverTooltip");
    const b = localBoothsCache.find(x => x.boothCode === boothCode);
    if (!tooltip) return;

    const isSponsor = boothCode.startsWith("S");
    document.getElementById("tooltipCode").innerText = boothCode;
    document.getElementById("tooltipHall").innerText = isSponsor ? "Sponsor Hall" : "Research Hall";
    document.getElementById("tooltipName").innerText = b ? b.name : (isSponsor ? `Sponsor Booth ${boothCode}` : `Research Display ${boothCode}`);
    document.getElementById("tooltipOrg").innerText = b && b.organization ? b.organization : (isSponsor ? "Exhibitor Partner" : "Research Project");

    tooltip.style.display = "block";
    moveBoothTooltip(e);
}

function moveBoothTooltip(e) {
    const tooltip = document.getElementById("boothHoverTooltip");
    if (!tooltip) return;

    let x = e.clientX;
    let y = e.clientY;

    // Keep within horizontal viewport bounds
    const tooltipWidth = 270;
    if (x < tooltipWidth / 2 + 12) {
        x = tooltipWidth / 2 + 12;
    } else if (x > window.innerWidth - tooltipWidth / 2 - 12) {
        x = window.innerWidth - tooltipWidth / 2 - 12;
    }

    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;

    // Display on top (above booth) with high z-index over toolbar; flip down if near viewport top
    if (y < 130) {
        tooltip.style.transform = "translate(-50%, 25px)";
    } else {
        tooltip.style.transform = "translate(-50%, -120%)";
    }
}

function hideBoothTooltip() {
    const tooltip = document.getElementById("boothHoverTooltip");
    if (tooltip) tooltip.style.display = "none";
}

// Map Zoom Controls
function zoomMap(factor) {
    currentZoom = Math.max(0.75, Math.min(2.0, currentZoom * factor));
    const svg = document.getElementById("exhibition-map");
    if (svg) {
        svg.style.transform = `scale(${currentZoom})`;
        svg.style.transformOrigin = "center center";
    }
}

function resetMapZoom() {
    currentZoom = 1.0;
    const svg = document.getElementById("exhibition-map");
    if (svg) {
        svg.style.transform = "scale(1)";
    }
}

function highlightBooth(code) {
    const card = document.getElementById("sitemapCanvasCard");
    if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    openBoothModal(code);
}

function openBoothModal(boothCode) {
    hideBoothTooltip();
    activeSelectedBooth = boothCode;
    const b = localBoothsCache.find(x => x.boothCode === boothCode);

    const titleEl = document.getElementById("modalTitle");
    const badgeEl = document.getElementById("modalBadge");
    const orgEl = document.getElementById("modalOrg");
    const catEl = document.getElementById("modalCategories");

    const isSponsor = boothCode.startsWith("S");
    titleEl.innerText = b ? b.name : (isSponsor ? `Sponsor Booth ${boothCode}` : `Research Display ${boothCode}`);
    orgEl.innerText = b && b.organization ? b.organization : (isSponsor ? "Summit Sponsor" : "Research Initiative");

    if (b && b.categories && b.categories.length > 0) {
        catEl.innerHTML = b.categories.map(c => `<span class="badge mr-1 mb-1" style="background: rgba(56, 189, 248, 0.15); color: #bae6fd; border: 1px solid rgba(56, 189, 248, 0.3); font-size: 0.72rem; padding: 4px 8px; border-radius: 6px;">${c}</span>`).join('');
    } else {
        catEl.innerHTML = `<span class="badge" style="background: rgba(56, 189, 248, 0.15); color: #bae6fd; border: 1px solid rgba(56, 189, 248, 0.3); font-size: 0.72rem; padding: 4px 8px; border-radius: 6px;">AI, Radiology & Digital Health</span>`;
    }

    if (isSponsor) {
        badgeEl.innerText = "Sponsor Innovation Hall";
        badgeEl.style.background = "rgba(16, 185, 129, 0.18)";
        badgeEl.style.border = "1px solid rgba(52, 211, 153, 0.4)";
        badgeEl.style.color = "#34d399";
    } else {
        badgeEl.innerText = "Research Screen Hall";
        badgeEl.style.background = "rgba(14, 165, 233, 0.18)";
        badgeEl.style.border = "1px solid rgba(56, 189, 248, 0.4)";
        badgeEl.style.color = "#38bdf8";
    }

    document.getElementById("boothModal").style.display = "flex";
}

function closeModal() {
    document.getElementById("boothModal").style.display = "none";
    hideBoothTooltip();
}

// Initialize and setup live polling loop
document.addEventListener("DOMContentLoaded", function () {
    initSVGFloorPlan();
});
