#!/usr/bin/env python3
"""
SAIRH - Local Development Server & ASPX Engine
Supports HTTPS on port 7198 and HTTP on port 52541
Dynamically parses Master pages and ASPX pages, serves static assets,
and provides full interactive mock authentication (Register, Login, Profile).
"""

import base64
from datetime import datetime as dt, timezone
import hashlib
import hmac
import html as html_lib
import json
import os
import re
import secrets
import ssl
import sys
import threading
import urllib.request
from http.cookies import SimpleCookie
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
USERS_FILE = os.path.join(BASE_DIR, 'mock_users.json')

DEV_USERS = {}
try:
    if os.path.exists(USERS_FILE):
        with open(USERS_FILE, 'r', encoding='utf-8') as f:
            DEV_USERS = json.load(f)
except Exception:
    DEV_USERS = {}


def save_users():
    try:
        with open(USERS_FILE, 'w', encoding='utf-8') as f:
            json.dump(DEV_USERS, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"Error saving users file: {e}")


def seed_default_accounts():
    seeds = [
        {
            'email': 'admin@sairh.com',
            'fullName': 'SAIRH System Administrator',
            'mobile': '+966 50 000 0001',
            'organization': 'SAIRH Organizing Committee',
            'jobTitle': 'Chief Technology Officer',
            'specialty': 'Health AI',
            'role': 'Administrator',
            'isAdmin': True,
            'passwordHash': 'PBKDF2-SHA512$210000$SzIEvmPTW7K3sWS0dszu1Q==$EobVOQGvH3Dd3DMdlrWu8NBA2aN/M+03faGIHFnpIMQ='
        },
        {
            'email': 'attendee@sairh.com',
            'fullName': 'Dr. Sarah Al-Ahmad',
            'mobile': '+966 50 123 4567',
            'organization': 'King Faisal Specialist Hospital',
            'jobTitle': 'Radiology Consultant',
            'specialty': 'Neuroradiology & AI',
            'role': 'Attendee',
            'isAdmin': False,
            'passwordHash': 'PBKDF2-SHA512$210000$OmA5KPTUEKDSf291nAbGMg==$YCg6a7S9ScfG+99qu+MkHMdfknV4ilgG7lyFhyMky5U='
        },
        {
            'email': 'speaker@sairh.com',
            'fullName': 'Dr. Test Speaker',
            'mobile': '+966 50 999 8888',
            'organization': 'King Fahad Specialist Hospital Dammam',
            'jobTitle': 'Executive Director of Health Informatics',
            'specialty': 'Thoracic AI Imaging',
            'role': 'Speaker',
            'isAdmin': False,
            'passwordHash': 'PBKDF2-SHA512$210000$wTKpejY4u7uk1muRJZco7Q==$OXiyio664+V/Rih34Golh/RLpGXrJ/a/T8E99/ApaZ4='
        }
    ]
    modified = False
    for s in seeds:
        k = s['email'].lower()
        if k not in DEV_USERS:
            DEV_USERS[k] = {
                **s,
                'linkedIn': '',
                'passwordHistory': [s['passwordHash']],
                'failedAttempts': 0,
                'lockoutUntil': None,
                'lastLogin': '2026-10-19T09:00:00.000Z',
                'passwordChangedDate': '2026-10-19T09:00:00.000Z',
                'hasCompletedSurvey': False,
                'surveyRoadmap': []
            }
            modified = True
        elif not DEV_USERS[k].get('passwordHash'):
            DEV_USERS[k]['passwordHash'] = s['passwordHash']
            if not DEV_USERS[k].get('passwordHistory'):
                DEV_USERS[k]['passwordHistory'] = [s['passwordHash']]
            if not DEV_USERS[k].get('role'):
                DEV_USERS[k]['role'] = s['role']
            modified = True
    if modified:
        save_users()


seed_default_accounts()

LETTERS_ONLY_REGEX = re.compile(r'^[a-zA-Z\u0600-\u06FF\s]+$')
SAFE_EMAIL_REGEX = re.compile(r'^[a-zA-Z0-9.!#$%&\'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$')
LINKEDIN_REGEX = re.compile(r'^https?://([a-zA-Z0-9-]+\.)?linkedin\.com/(in|company|pub|school)/[a-zA-Z0-9_/%-]+(?:\?[a-zA-Z0-9_=&%-]+)?$', re.IGNORECASE)

def validate_letters_only(val, min_len=0, max_len=150):
    if not val:
        return min_len == 0
    trimmed = str(val).strip()
    if min_len > 0 and len(trimmed) < min_len:
        return False
    if max_len > 0 and len(trimmed) > max_len:
        return False
    return bool(LETTERS_ONLY_REGEX.match(trimmed))

def sanitize_letters_only(val, max_len=150):
    if not val:
        return ''
    cleaned = re.sub(r'[^a-zA-Z\u0600-\u06FF\s]', '', str(val))
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    return cleaned[:max_len] if max_len > 0 else cleaned

def validate_email_address(email):
    if not email:
        return False
    clean = str(email).strip()
    if len(clean) < 5 or len(clean) > 100:
        return False
    if any(c in clean for c in '<>"\'\\\r\n\0;'):
        return False
    return bool(SAFE_EMAIL_REGEX.match(clean))

def validate_linkedin_url(url):
    if not url:
        return True, ''
    clean = str(url).strip()
    if not clean:
        return True, ''
    if re.search(r'^(javascript|data|vbscript|file|about|blob):', clean, re.IGNORECASE) or any(c in clean for c in '<>"\';(){}[\\]'):
        return False, ''
    if not re.match(r'^https?://', clean, re.IGNORECASE):
        if re.match(r'^(?:www\.)?linkedin\.com', clean, re.IGNORECASE) or clean.lower().startswith('in/'):
            clean = 'https://' + ('linkedin.com/' + clean if clean.lower().startswith('in/') else clean)
        elif '/' not in clean and '.' not in clean:
            clean = 'https://linkedin.com/in/' + clean
        else:
            clean = 'https://' + clean
    if len(clean) > 300:
        return False, ''
    if not LINKEDIN_REGEX.match(clean):
        return False, ''
    return True, clean


COMMON_PASSWORDS = {
    'password', 'password1', 'password12', 'password123', 'password1234', 'passw0rd', 'p@ssw0rd',
    '12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', '12341234',
    'qwertyui', 'qwerty12', 'qwerty123', 'qwertyuiop', 'admin123', 'admin@123', 'welcome123',
    'sairh2026', 'sairh123', 'sairh@2026', 'sairh2026!', 'radiology', 'radiology1', 'radiology2026'
}

# -----------------------------------------------------------------------------
# Exhibition Floor Booths & Balanced Recommendation Engine (SAIRH.SiteMap & Survey)
# -----------------------------------------------------------------------------
ALL_BOOTHS = []
BOOTH_COOLDOWNS = {}
USER_VISITS = {}
RESET_TOKENS = {}

def _init_booths():
    global ALL_BOOTHS
    sponsors = [
        {"code": "S1", "nameEn": "Sponsor Booth S1", "nameAr": "جناح الراعي S1", "orgEn": "AI Imaging Sponsor", "orgAr": "راعي الذكاء الاصطناعي والتصوير", "catEn": ["AI & Digital Technology", "Medical Imaging & Radiology", "AI Companies", "New Technology"], "catAr": ["الذكاء الاصطناعي والتقنية الرقمية", "التصوير الطبي والأشعة", "شركات الذكاء الاصطناعي", "تقنيات جديدة"], "x": 755, "y": 195},
        {"code": "S2", "nameEn": "Sponsor Booth S2", "nameAr": "جناح الراعي S2", "orgEn": "Radiology Technology Sponsor", "orgAr": "راعي تقنيات الأشعة", "catEn": ["Medical Imaging & Radiology", "Healthcare Technology", "Medical Imaging Companies", "Products"], "catAr": ["التصوير الطبي والأشعة", "تقنية الرعاية الصحية", "شركات التصوير الطبي", "منتجات وخدمات"], "x": 755, "y": 235},
        {"code": "S3", "nameEn": "Sponsor Booth S3", "nameAr": "جناح الراعي S3", "orgEn": "Healthcare Innovation Sponsor", "orgAr": "راعي الابتكار الصحي", "catEn": ["Health Innovation", "Healthcare Technology", "Healthcare Organizations", "Healthcare Solutions"], "catAr": ["الابتكار الصحي", "تقنية الرعاية الصحية", "المنظمات الصحية", "حلول الرعاية الصحية"], "x": 755, "y": 275},
        {"code": "S4", "nameEn": "Sponsor Booth S4", "nameAr": "جناح الراعي S4", "orgEn": "AI Solutions Sponsor", "orgAr": "راعي حلول الذكاء الاصطناعي", "catEn": ["AI & Digital Technology", "AI Companies", "Healthcare Technology", "New Technology"], "catAr": ["الذكاء الاصطناعي والتقنية الرقمية", "شركات الذكاء الاصطناعي", "تقنية الرعاية الصحية", "تقنيات جديدة"], "x": 755, "y": 315},
        {"code": "S5", "nameEn": "Sponsor Booth S5", "nameAr": "جناح الراعي S5", "orgEn": "Medical Imaging Sponsor", "orgAr": "راعي التصوير الطبي", "catEn": ["Medical Imaging & Radiology", "Medical Imaging Companies", "Products", "New Technology"], "catAr": ["التصوير الطبي والأشعة", "شركات التصوير الطبي", "منتجات وخدمات", "تقنيات جديدة"], "x": 755, "y": 355},
        {"code": "S6", "nameEn": "Sponsor Booth S6", "nameAr": "جناح الراعي S6", "orgEn": "University Partner", "orgAr": "الشريك الأكاديمي والجامعي", "catEn": ["Research & Education", "Universities & Colleges", "Research", "Networking"], "catAr": ["البحث والتعليم", "الجامعات والكليات", "أبحاث سريرية", "تواصل مهني"], "x": 755, "y": 395},
        {"code": "S7", "nameEn": "Sponsor Booth S7", "nameAr": "جناح الراعي S7", "orgEn": "Health Organization Partner", "orgAr": "شريك المنظمات الصحية", "catEn": ["Health Innovation", "Healthcare Organizations", "Healthcare Solutions", "Networking"], "catAr": ["الابتكار الصحي", "المنظمات الصحية", "حلول الرعاية الصحية", "تواصل مهني"], "x": 755, "y": 435},
        {"code": "S8", "nameEn": "Sponsor Booth S8", "nameAr": "جناح الراعي S8", "orgEn": "Medical Technology Sponsor", "orgAr": "راعي التقنيات الطبية المتقدمة", "catEn": ["Healthcare Technology", "Medical Imaging & Radiology", "Medical Imaging Companies", "Products"], "catAr": ["تقنية الرعاية الصحية", "التصوير الطبي والأشعة", "شركات التصوير الطبي", "منتجات وخدمات"], "x": 920, "y": 115},
        {"code": "S9", "nameEn": "Sponsor Booth S9", "nameAr": "جناح الراعي S9", "orgEn": "AI Healthcare Sponsor", "orgAr": "راعي الذكاء الاصطناعي الصحي", "catEn": ["AI & Digital Technology", "Health Innovation", "AI Companies", "Healthcare Solutions"], "catAr": ["الذكاء الاصطناعي والتقنية الرقمية", "الابتكار الصحي", "شركات الذكاء الاصطناعي", "حلول الرعاية الصحية"], "x": 920, "y": 155},
        {"code": "S10", "nameEn": "Sponsor Booth S10", "nameAr": "جناح الراعي S10", "orgEn": "Startup Sponsor", "orgAr": "راعي الشركات الناشئة والريادة", "catEn": ["Startups & Innovation", "Startups", "Innovation", "Networking"], "catAr": ["الشركات الناشئة والابتكار", "الشركات الناشئة", "ابتكار وتقنيات واعدة", "تواصل مهني"], "x": 920, "y": 195},
        {"code": "S11", "nameEn": "Sponsor Booth S11", "nameAr": "جناح الراعي S11", "orgEn": "Digital Health Sponsor", "orgAr": "راعي الصحة الرقمية", "catEn": ["AI & Digital Technology", "Health Innovation", "Healthcare Technology", "New Technology"], "catAr": ["الذكاء الاصطناعي والتقنية الرقمية", "الابتكار الصحي", "تقنية الرعاية الصحية", "تقنيات جديدة"], "x": 920, "y": 235},
        {"code": "S12", "nameEn": "Sponsor Booth S12", "nameAr": "جناح الراعي S12", "orgEn": "Research Partner", "orgAr": "الشريك البحثي الوطني", "catEn": ["Research & Education", "Universities & Colleges", "Research", "Networking"], "catAr": ["البحث والتعليم", "الجامعات والكليات", "أبحاث سريرية", "تواصل مهني"], "x": 920, "y": 275},
        {"code": "S13", "nameEn": "Sponsor Booth S13", "nameAr": "جناح الراعي S13", "orgEn": "Clinical Technology Sponsor", "orgAr": "راعي التقنيات السريرية", "catEn": ["Medical Imaging & Radiology", "Healthcare Organizations", "Healthcare Solutions", "Products"], "catAr": ["التصوير الطبي والأشعة", "المنظمات الصحية", "حلول الرعاية الصحية", "منتجات وخدمات"], "x": 920, "y": 315},
        {"code": "S14", "nameEn": "Sponsor Booth S14", "nameAr": "جناح الراعي S14", "orgEn": "Innovation Sponsor", "orgAr": "راعي الابتكار المستقبلي", "catEn": ["Startups & Innovation", "Health Innovation", "Innovation", "New Technology"], "catAr": ["الشركات الناشئة والابتكار", "الابتكار الصحي", "ابتكار وتقنيات واعدة", "تقنيات جديدة"], "x": 920, "y": 355},
        {"code": "S15", "nameEn": "Sponsor Booth S15", "nameAr": "جناح الراعي S15", "orgEn": "AI Research Sponsor", "orgAr": "راعي أبحاث الذكاء الاصطناعي", "catEn": ["AI & Digital Technology", "Research & Education", "AI Companies", "Research"], "catAr": ["الذكاء الاصطناعي والتقنية الرقمية", "البحث والتعليم", "شركات الذكاء الاصطناعي", "أبحاث سريرية"], "x": 920, "y": 395},
    ]

    for idx, s in enumerate(sponsors, start=1):
        ALL_BOOTHS.append({
            "id": idx,
            "boothCode": s["code"],
            "nameEn": s["nameEn"],
            "nameAr": s["nameAr"],
            "organizationEn": s["orgEn"],
            "organizationAr": s["orgAr"],
            "type": "SponsorBooth",
            "hallEn": "Sponsor Hall",
            "hallAr": "قاعة الرعاة والشركاء",
            "categoriesEn": s["catEn"],
            "categoriesAr": s["catAr"],
            "x": s["x"],
            "y": s["y"]
        })

    res_cat_en = [
        ["AI & Digital Technology", "Research & Education", "Research Displays", "Research"],
        ["Medical Imaging & Radiology", "Research & Education", "Research Displays", "Research"],
        ["Health Innovation", "Research & Education", "Research Displays", "Research"],
        ["AI & Digital Technology", "Medical Imaging & Radiology", "Research Displays", "New Technology"],
        ["Healthcare Technology", "Health Innovation", "Research Displays", "Healthcare Solutions"],
        ["AI & Digital Technology", "Research & Education", "Research Displays", "New Technology"]
    ]
    res_cat_ar = [
        ["الذكاء الاصطناعي والتقنية الرقمية", "البحث والتعليم", "منصات عرض الأبحاث", "أبحاث سريرية"],
        ["التصوير الطبي والأشعة", "البحث والتعليم", "منصات عرض الأبحاث", "أبحاث سريرية"],
        ["الابتكار الصحي", "البحث والتعليم", "منصات عرض الأبحاث", "أبحاث سريرية"],
        ["الذكاء الاصطناعي والتقنية الرقمية", "التصوير الطبي والأشعة", "منصات عرض الأبحاث", "تقنيات جديدة"],
        ["تقنية الرعاية الصحية", "الابتكار الصحي", "منصات عرض الأبحاث", "حلول الرعاية الصحية"],
        ["الذكاء الاصطناعي والتقنية الرقمية", "البحث والتعليم", "منصات عرض الأبحاث", "تقنيات جديدة"]
    ]

    for i in range(1, 31):
        if i <= 12:
            x = 90 + (i - 1) * 50
            y = 35
        elif i <= 18:
            x = 35
            y = 70 + (i - 13) * 28
        else:
            x = 90 + (i - 19) * 50
            y = 220

        cat_idx = (i - 1) % 6
        ALL_BOOTHS.append({
            "id": 15 + i,
            "boothCode": f"R{i}",
            "nameEn": f"Research Display R{i}",
            "nameAr": f"شاشة عرض أبحاث R{i}",
            "organizationEn": f"Academic & Clinical Research {i}",
            "organizationAr": f"الأبحاث الأكاديمية والسريرية {i}",
            "type": "ResearchScreen",
            "hallEn": "Research Screen Hall",
            "hallAr": "قاعة شاشات الأبحاث",
            "categoriesEn": res_cat_en[cat_idx],
            "categoriesAr": res_cat_ar[cat_idx],
            "x": x,
            "y": y
        })

_init_booths()

def calculate_recommendations(interests, booth_types, goals, booth_count=5):
    interests_set = {str(s).strip().lower() for s in (interests or [])}
    types_set = {str(s).strip().lower() for s in (booth_types or [])}
    goals_set = {str(s).strip().lower() for s in (goals or [])}
    if booth_count <= 0:
        booth_count = 5

    scored = []
    for b in ALL_BOOTHS:
        item = dict(b)
        score = 0
        cat_en = [c.lower() for c in item['categoriesEn']]
        score += sum(3 for c in cat_en if c in interests_set)
        score += sum(2 for c in cat_en if c in types_set)
        score += sum(1 for c in cat_en if c in goals_set)

        if item['type'] == 'ResearchScreen':
            if any('research' in t for t in types_set):
                score += 5
            if any('research' in i for i in interests_set):
                score += 3
            if any('research' in g for g in goals_set):
                score += 3

        item['matchScore'] = score
        scored.append(item)

    matching_sponsors = sorted([b for b in scored if b['type'] == 'SponsorBooth' and b['matchScore'] > 0], key=lambda x: (-x['matchScore'], x['id']))
    matching_research = sorted([b for b in scored if b['type'] == 'ResearchScreen' and b['matchScore'] > 0], key=lambda x: (-x['matchScore'], x['id']))

    recommended = []
    if booth_count >= 2 and matching_sponsors and matching_research:
        recommended.append(matching_sponsors[0])
        recommended.append(matching_research[0])
    elif booth_count == 1:
        best = sorted([b for b in scored if b['matchScore'] > 0], key=lambda x: -x['matchScore'])
        if best:
            recommended.append(best[0])

    rec_codes = {r['boothCode'] for r in recommended}
    remaining = sorted([b for b in scored if b['matchScore'] > 0 and b['boothCode'] not in rec_codes],
                       key=lambda x: (-x['matchScore'], 0 if x['type'] == 'ResearchScreen' else 1, x['id']))
    for b in remaining:
        if len(recommended) >= booth_count:
            break
        recommended.append(b)
        rec_codes.add(b['boothCode'])

    if len(recommended) < booth_count:
        fallbacks = sorted([b for b in scored if b['boothCode'] not in rec_codes],
                           key=lambda x: (-x['matchScore'], 0 if x['type'] == 'ResearchScreen' else 1, x['id']))
        for b in fallbacks:
            if len(recommended) >= booth_count:
                break
            recommended.append(b)
            rec_codes.add(b['boothCode'])

    return sorted(recommended, key=lambda x: -x['matchScore'])

import time

def get_map_status(email, is_arabic=False):
    email = (email or '').strip().lower()
    user_roadmap = []
    if email and email in DEV_USERS:
        user_roadmap = DEV_USERS[email].get('surveyRoadmap', [])
    roadmap_set = set(user_roadmap)

    visited_set = set()
    if email:
        if email in USER_VISITS:
            visited_set = USER_VISITS[email]
        elif email in DEV_USERS:
            visited_set = set(DEV_USERS[email].get('visitedBooths', []))

    now_ts = time.time()
    result = []
    for b in ALL_BOOTHS:
        code = b['boothCode']
        last_scanned = BOOTH_COOLDOWNS.get(code, 0)
        elapsed = now_ts - last_scanned
        is_busy = elapsed < 300
        remaining = int(300 - elapsed) if is_busy else 0

        name = b['nameAr'] if is_arabic else b['nameEn']
        org = b['organizationAr'] if is_arabic else b['organizationEn']
        hall = b['hallAr'] if is_arabic else b['hallEn']
        cats = b['categoriesAr'] if is_arabic else b['categoriesEn']

        result.append({
            'boothCode': code,
            'name': name,
            'organization': org,
            'type': b['type'],
            'hall': hall,
            'categories': cats,
            'status': 1 if is_busy else 0,
            'isVisitedByCurrentUser': code in visited_set,
            'isRecommended': code in roadmap_set,
            'remainingBusySeconds': remaining
        })
    return result

def register_scan(booth_code, email=None):
    booth_code = (booth_code or '').strip().upper()
    if not booth_code:
        return
    BOOTH_COOLDOWNS[booth_code] = time.time()
    if email:
        email = email.strip().lower()
        if email not in USER_VISITS:
            USER_VISITS[email] = set()
        USER_VISITS[email].add(booth_code)
        if email in DEV_USERS:
            visited = set(DEV_USERS[email].get('visitedBooths', []))
            visited.add(booth_code)
            DEV_USERS[email]['visitedBooths'] = list(visited)
            save_users()


def hash_password(password):
    salt = secrets.token_bytes(16)
    iterations = 210000
    derived = hashlib.pbkdf2_hmac('sha512', password.encode('utf-8'), salt, iterations, dklen=32)
    salt_b64 = base64.b64encode(salt).decode('ascii')
    hash_b64 = base64.b64encode(derived).decode('ascii')
    return f"PBKDF2-SHA512${iterations}${salt_b64}${hash_b64}"


# Constant dummy hash computed with 210,000 iterations to mitigate timing attacks on invalid emails
DUMMY_HASH = 'PBKDF2-SHA512$210000$wTKpejY4u7uk1muRJZco7Q==$OXiyio664+V/Rih34Golh/RLpGXrJ/a/T8E99/ApaZ4='

def verify_password(password, stored_hash):
    if not password or not stored_hash:
        return False
    parts = stored_hash.split('$')
    if len(parts) != 4 or parts[0] != 'PBKDF2-SHA512':
        return False
    try:
        iterations = int(parts[1])
        if iterations < 1000 or iterations > 1000000:
            return False
        salt = base64.b64decode(parts[2].encode('ascii'))
        expected = base64.b64decode(parts[3].encode('ascii'))
        if len(salt) != 16 or len(expected) != 32:
            return False
        actual = hashlib.pbkdf2_hmac('sha512', password.encode('utf-8'), salt, iterations, dklen=len(expected))
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def is_password_in_history(new_password, history_list, max_history=3):
    if not history_list or not isinstance(history_list, list):
        return False
    for h in history_list[:max_history]:
        if verify_password(new_password, h):
            return True
    return False


# -----------------------------------------------------------------------------
# Enterprise Session Security & HMAC-SHA256 Cookie Signing
# -----------------------------------------------------------------------------
SESSION_COOKIE_NAME = 'sairh_user'
# The key that signs the sign-in cookie is never written in the code (it was public in git). Set SESSION_SECRET to keep people
# signed in across restarts; without it a random key is made each time the server starts (everyone signs in again after a restart).
SESSION_SECRET = os.environ.get('SESSION_SECRET') or secrets.token_hex(32)
if not os.environ.get('SESSION_SECRET'):
    print('[SAIRH] SESSION_SECRET is not set: using a random key for this run (see SECRETS.md).')

def sign_session(email):
    normalized = (email or '').strip().lower()
    data_b64 = base64.urlsafe_b64encode(normalized.encode('utf-8')).decode('ascii').rstrip('=')
    sig = hmac.new(SESSION_SECRET.encode('utf-8'), data_b64.encode('ascii'), hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).decode('ascii').rstrip('=')
    return f"{data_b64}.{sig_b64}"

def verify_session_cookie(cookie_value):
    if not cookie_value or not isinstance(cookie_value, str) or '.' not in cookie_value:
        return None
    parts = cookie_value.split('.')
    if len(parts) != 2:
        return None
    data_b64, sig_b64 = parts
    try:
        expected_sig = hmac.new(SESSION_SECRET.encode('utf-8'), data_b64.encode('ascii'), hashlib.sha256).digest()
        sig_padded = sig_b64 + '=' * (-len(sig_b64) % 4)
        sig = base64.urlsafe_b64decode(sig_padded.encode('ascii'))
        if not hmac.compare_digest(sig, expected_sig):
            return None
        data_padded = data_b64 + '=' * (-len(data_b64) % 4)
        email = base64.urlsafe_b64decode(data_padded.encode('ascii')).decode('utf-8')
        return email.strip().lower()
    except Exception:
        return None

def is_request_https(handler):
    return (
        getattr(handler.server, 'is_ssl', False)
        or isinstance(getattr(handler, 'connection', None), ssl.SSLSocket)
        or handler.headers.get('X-Forwarded-Proto') == 'https'
    )

def build_session_cookie_header(handler, email, remember_me=False):
    token = sign_session(email)
    header = f"{SESSION_COOKIE_NAME}={token}; Path=/; HttpOnly; SameSite=Lax"
    if remember_me:
        header += "; Max-Age=2592000"
    if is_request_https(handler):
        header += "; Secure"
    return header

def build_clear_session_cookie_header(handler):
    header = f"{SESSION_COOKIE_NAME}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax"
    if is_request_https(handler):
        header += "; Secure"
    return header

def get_safe_return_url(return_url, fallback_url):
    if not return_url or not isinstance(return_url, str):
        return fallback_url
    trimmed = return_url.strip()
    if trimmed.startswith('/') and not trimmed.startswith('//') and not trimmed.startswith('/\\') and ':' not in trimmed and '\r' not in trimmed and '\n' not in trimmed:
        return trimmed
    return fallback_url


def has_sequential_run(s, min_length=4):
    if not s or len(s) < min_length:
        return False
    asc_count = 1
    desc_count = 1
    for i in range(1, len(s)):
        prev = ord(s[i - 1])
        curr = ord(s[i])
        def is_alnum(c):
            return (48 <= c <= 57) or (65 <= c <= 90) or (97 <= c <= 122)
        if is_alnum(prev) and is_alnum(curr):
            if curr == prev + 1:
                asc_count += 1
                if asc_count >= min_length:
                    return True
            else:
                asc_count = 1
            if curr == prev - 1:
                desc_count += 1
                if desc_count >= min_length:
                    return True
            else:
                desc_count = 1
        else:
            asc_count = 1
            desc_count = 1
    return False


def validate_password_strength(password, email=None, full_name=None, is_arabic=False):
    errors = []
    if not password:
        errors.append('يرجى إدخال كلمة المرور.' if is_arabic else 'Please enter a password.')
        return errors

    if len(password) < 8:
        errors.append('يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' if is_arabic else 'Password must be at least 8 characters long.')
    if len(password) > 128:
        errors.append('يجب ألا تتجاوز كلمة المرور 128 حرفاً.' if is_arabic else 'Password must be 128 characters or fewer.')
    if not re.search(r'[A-Z]', password):
        errors.append('يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل (A-Z).' if is_arabic else 'Password must contain at least one uppercase letter (A-Z).')
    if not re.search(r'[a-z]', password):
        errors.append('يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل (a-z).' if is_arabic else 'Password must contain at least one lowercase letter (a-z).')
    if not re.search(r'[0-9]', password):
        errors.append('يجب أن تحتوي كلمة المرور على رقم واحد على الأقل (0-9).' if is_arabic else 'Password must contain at least one number (0-9).')
    if not re.search(r'[^A-Za-z0-9]', password):
        errors.append('يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل (!@#$%^&*...).' if is_arabic else 'Password must contain at least one special symbol (!@#$%^&*...).')
    if re.search(r'(.)\1{3,}', password):
        errors.append('يجب ألا تحتوي كلمة المرور على أحرف مكررة متتالية (مثل aaaa أو 1111).' if is_arabic else 'Password must not contain repeated characters (e.g. aaaa or 1111).')
    if has_sequential_run(password, 4):
        errors.append('يجب ألا تحتوي كلمة المرور على تسلسلات متتالية سهلة التخمين (مثل 1234 أو abcd).' if is_arabic else 'Password must not contain predictable sequences (e.g. 1234 or abcd).')

    if password.lower() in COMMON_PASSWORDS:
        errors.append('كلمة المرور هذه شائعة أو سهلة التخمين. يرجى اختيار كلمة مرور أقوى.' if is_arabic else 'This password is too common or easy to guess. Please choose a stronger one.')

    if email:
        local = email.split('@')[0]
        if local and len(local) >= 3 and local.lower() in password.lower():
            errors.append('يجب ألا تحتوي كلمة المرور على اسم بريدك الإلكتروني.' if is_arabic else 'Password must not contain your email username.')

    if full_name:
        parts = re.split(r'[\s\-_]+', full_name)
        for p in parts:
            if len(p) >= 3 and p.lower() in password.lower():
                errors.append('يجب ألا تحتوي كلمة المرور على أجزاء من اسمك.' if is_arabic else 'Password must not contain parts of your name.')
                break

    return errors


def render_error_list(errors):
    if len(errors) == 1:
        return html_lib.escape(errors[0])
    items = ''.join(f'<li>{html_lib.escape(e)}</li>' for e in errors)
    return f'<ul class="auth-alert-list">{items}</ul>'


def _connection_string():
    """The database connection, from the same places as dbSecrets.js (SECRETS.md): the SAIRH_DB_CONNECTION environment variable,
    then this PC's User Secrets file, then Web.config (which only holds a placeholder now). None when nothing usable is set."""
    env = os.environ.get('SAIRH_DB_CONNECTION', '').strip()
    if env:
        return env
    pattern = r'name=["\']AIEConnectionString["\']\s+(?:value|connectionString)=["\']([^"\']+)["\']'
    candidates = []
    try:
        with open(os.path.join(BASE_DIR, 'Web.config'), 'r', encoding='utf-8') as f:
            web = f.read()
        sid = re.search(r'userSecretsId=["\']([^"\']+)["\']', web)
        if sid:
            base = os.environ.get('APPDATA') or os.path.join(os.path.expanduser('~'), 'AppData', 'Roaming')
            if os.name != 'nt':
                base = os.path.join(os.path.expanduser('~'), '.microsoft', 'usersecrets')
                candidates.append(os.path.join(base, sid.group(1), 'secrets.xml'))
            else:
                candidates.append(os.path.join(base, 'Microsoft', 'UserSecrets', sid.group(1), 'secrets.xml'))
        candidates.append(os.path.join(BASE_DIR, 'Web.config'))
    except Exception:
        return None
    for path in candidates:
        try:
            with open(path, 'r', encoding='utf-8-sig') as f:
                m = re.search(pattern, f.read())
            if m and 'set in user secrets' not in m.group(1).lower():
                return html_lib.unescape(m.group(1))
        except Exception:
            continue
    return None


def get_db_connection_params():
    try:
        conn_str = _connection_string()
        if not conn_str:
            return None
        params = {}
        for part in conn_str.split(';'):
            if '=' in part:
                k, v = part.split('=', 1)
                params[k.strip().lower()] = v.strip()
        return params
    except Exception:
        return None


def fetch_speakers_from_database(params):
    host = params.get('server') or params.get('data source') or 'localhost'
    port = 1433
    if ',' in host:
        host, p = host.split(',', 1)
        try: port = int(p.strip())
        except ValueError: pass
    elif ':' in host:
        host, p = host.split(':', 1)
        try: port = int(p.strip())
        except ValueError: pass

    db = params.get('database') or params.get('initial catalog') or 'SAIRH'
    user = params.get('user id') or params.get('uid') or ''
    pwd = params.get('password') or params.get('pwd') or ''

    # 1. Try pymssql
    try:
        import pymssql
        conn = pymssql.connect(server=host, port=port, user=user, password=pwd, database=db, timeout=4)
        cursor = conn.cursor(as_dict=True)
        cursor.execute("""
            IF OBJECT_ID(N'[dbo].[vw_SummitSpeakers]', N'V') IS NOT NULL
                SELECT * FROM [dbo].[vw_SummitSpeakers] ORDER BY [Sorting] ASC, [SpeakerID] ASC
            ELSE
                SELECT * FROM [dbo].[Speakers] WHERE [IsActive] = 1 ORDER BY [Sorting] ASC, [SpeakerID] ASC
        """)
        rows = cursor.fetchall()
        conn.close()
        if rows:
            return rows, f"SQL Server database '{db}' via pymssql", None
        return None, None, f"Query executed successfully, but found 0 active speakers ([IsActive] = 1) in database '{db}'"
    except ImportError:
        pass
    except Exception as e:
        return None, None, f"pymssql connection error to {host}:{port}: {e}"

    # 2. Try pyodbc
    try:
        import pyodbc
        conn_str = f"DRIVER={{ODBC Driver 18 for SQL Server}};SERVER={host},{port};DATABASE={db};UID={user};PWD={pwd};TrustServerCertificate=yes;"
        conn = pyodbc.connect(conn_str, timeout=4)
        cursor = conn.cursor()
        cursor.execute("""
            IF OBJECT_ID(N'[dbo].[vw_SummitSpeakers]', N'V') IS NOT NULL
                SELECT * FROM [dbo].[vw_SummitSpeakers] ORDER BY [Sorting] ASC, [SpeakerID] ASC
            ELSE
                SELECT * FROM [dbo].[Speakers] WHERE [IsActive] = 1 ORDER BY [Sorting] ASC, [SpeakerID] ASC
        """)
        cols = [c[0] for c in cursor.description]
        rows = [dict(zip(cols, r)) for r in cursor.fetchall()]
        conn.close()
        if rows:
            return rows, f"SQL Server database '{db}' via pyodbc", None
        return None, None, f"Query executed successfully, but found 0 active speakers ([IsActive] = 1) in database '{db}'"
    except ImportError:
        pass
    except Exception as e:
        return None, None, f"pyodbc connection error to {host}:{port}: {e}"

    # 3. Try Node.js mssql bridge
    try:
        import subprocess
        node_script = f"""
        const sql = require('./node_modules/mssql');
        const cfg = {{ user: '{user}', password: '{pwd}', server: '{host}', port: {port}, database: '{db}', options: {{ trustServerCertificate: true, encrypt: false, connectTimeout: 4000 }} }};
        new sql.ConnectionPool(cfg).connect().then(p => p.request().query('SELECT * FROM dbo.vw_SummitSpeakers ORDER BY Sorting ASC, SpeakerID ASC')).then(r => {{
            console.log(JSON.stringify(r.recordset));
            process.exit(0);
        }}).catch(e => {{ console.error(e.message); process.exit(1); }});
        """
        proc = subprocess.run(['node', '-e', node_script], cwd=BASE_DIR, capture_output=True, text=True, timeout=5)
        if proc.returncode == 0 and proc.stdout.strip():
            rows = json.loads(proc.stdout)
            if rows:
                return rows, f"SQL Server database '{db}' via Node mssql", None
    except Exception:
        pass

    return None, None, "Neither 'pymssql' nor 'pyodbc' is installed in Python."


def get_speakers_dataset():
    params = get_db_connection_params()
    db_err = None
    if params:
        rows, source, err = fetch_speakers_from_database(params)
        if rows:
            print(f"[SAIRH DB] Loaded {len(rows)} speakers LIVE from {source}")
            return rows, source, None
        db_err = err
    else:
        db_err = "No database connection string configured in Web.config"

    # Fallback to JSON
    json_path = os.path.join(BASE_DIR, 'Content', 'data', 'speakers.json')
    if os.path.exists(json_path):
        try:
            with open(json_path, 'r', encoding='utf-8') as f:
                sp_list = json.load(f)
            print(f"[SAIRH Fallback] Loaded {len(sp_list)} speakers from Content/data/speakers.json (DB reason: {db_err})")
            return sp_list, 'static speakers.json cache', db_err
        except Exception as e:
            return [], 'error', str(e)
    return [], 'error', 'speakers.json not found'


def parse_aspx(aspx_path, relative_url, user=None, error_alert=None, success_alert=None, form_data=None, reset_success_url=None, invalid_token=False, reset_done=False, active_tab=None, password_error_alert=None, password_success_alert=None, profile_error_alert=None, profile_success_alert=None):
    """
    Parses an ASPX page, loads its master page if specified,
    merges Content into ContentPlaceHolders, resolves server tags,
    and returns complete rendered HTML.
    """
    if not os.path.exists(aspx_path):
        return None

    if form_data is None:
        form_data = {}

    with open(aspx_path, 'r', encoding='utf-8', errors='ignore') as f:
        aspx_content = f.read()

    # Remove server-side comments <%-- ... --%>
    aspx_content = re.sub(r'<%--.*?--%>', '', aspx_content, flags=re.DOTALL)

    # Check for MasterPageFile
    master_match = re.search(r'MasterPageFile=["\']([^"\']+)["\']', aspx_content, re.IGNORECASE)
    
    if master_match:
        master_rel = master_match.group(1).replace('~/', '').replace('\\', '/')
        master_path = os.path.normpath(os.path.join(BASE_DIR, master_rel))
        
        if os.path.exists(master_path):
            with open(master_path, 'r', encoding='utf-8', errors='ignore') as mf:
                rendered = mf.read()
        else:
            rendered = aspx_content
    else:
        rendered = aspx_content

    # Remove comments from master page
    rendered = re.sub(r'<%--.*?--%>', '', rendered, flags=re.DOTALL)

    # Extract Content blocks from ASPX
    head_content = ""
    head_match = re.search(r'<asp:Content[^>]*ContentPlaceHolderID=["\']head["\'][^>]*>(.*?)</asp:Content>', aspx_content, flags=re.DOTALL | re.IGNORECASE)
    if head_match:
        head_content = head_match.group(1)

    main_content = ""
    main_match = re.search(r'<asp:Content[^>]*ContentPlaceHolderID=["\']ContentPlaceHolder1["\'][^>]*>(.*?)</asp:Content>', aspx_content, flags=re.DOTALL | re.IGNORECASE)
    if main_match:
        main_content = main_match.group(1)
    elif not master_match:
        main_content = aspx_content

    # Inject Content into Master Placeholders
    rendered = re.sub(r'<asp:ContentPlaceHolder[^>]*ID=["\']head["\'][^>]*>.*?</asp:ContentPlaceHolder>', lambda m: head_content, rendered, flags=re.DOTALL | re.IGNORECASE)
    rendered = re.sub(r'<asp:ContentPlaceHolder[^>]*ID=["\']ContentPlaceHolder1["\'][^>]*>.*?</asp:ContentPlaceHolder>', lambda m: main_content, rendered, flags=re.DOTALL | re.IGNORECASE)

    # Convert <form ... runat="server"> to <form ... method="post" action="">
    rendered = re.sub(r'<form\b([^>]*)runat=["\']server["\']([^>]*)>', r'<form\1method="post" action="" novalidate="novalidate"\2>', rendered, flags=re.IGNORECASE)

    # Replace <%= ResolveUrl("~/path") %> or <%= ResolveUrl("path") %>
    rendered = re.sub(r'<%=\s*ResolveUrl\(["\']~?/([^"\']+)["\']\)\s*%>', r'/\1', rendered)
    rendered = re.sub(r'<%=\s*ResolveUrl\(["\']([^"\']+)["\']\)\s*%>', r'/\1', rendered)
    
    # Replace <%=DateTime... %> expressions
    from datetime import datetime as dt
    now_dt = dt.now()
    year_str = now_dt.strftime("%Y")
    today_iso = now_dt.strftime("%Y-%m-%d")
    rendered = re.sub(r'<%=\s*DateTime\.Now\.Year\.ToString\(\)\s*%>', year_str, rendered)
    rendered = re.sub(r'<%=\s*DateTime\.Today\.ToString\([^\)]*\)\s*%>', today_iso, rendered, flags=re.IGNORECASE)
    rendered = re.sub(r'<%=\s*DateTime\.Now\.ToString\([^\)]*\)\s*%>', today_iso, rendered, flags=re.IGNORECASE)
    rendered = re.sub(r'<%=\s*DateTime\.(?:Today|Now)(?:\.ToString\([^)]*\))?\s*%>', today_iso, rendered, flags=re.IGNORECASE)
    
    # Replace <%= ...ClientID %> expressions
    rendered = re.sub(r'<%=\s*([a-zA-Z0-9_]+)\.ClientID\s*%>', r'\1', rendered)

    # Remove any remaining server tags <% ... %>
    rendered = re.sub(r'<%@[^%]*%>', '', rendered)
    rendered = re.sub(r'<asp:ScriptManager[^>]*></asp:ScriptManager>', '', rendered)
    rendered = re.sub(r'<asp:ScriptManager[^>]*/>', '', rendered)

    # Handle Literal tags
    rendered = re.sub(r'<asp:Literal[^>]*ID=["\']LitUserName["\'][^>]*>.*?</asp:Literal>', lambda m: user['fullName'] if user else 'Attendee', rendered, flags=re.IGNORECASE)

    # Replace <asp:TextBox> with <input> or <textarea>
    def replace_textbox(match):
        attrs = match.group(1)
        css_class = ""
        placeholder = ""
        textmode = ""
        rows = "3"
        name = ""
        extra = ""

        id_m = re.search(r'ID=["\']([^"\']+)["\']', attrs)
        if id_m: name = id_m.group(1)
        cls_m = re.search(r'CssClass=["\']([^"\']+)["\']', attrs)
        if cls_m: css_class = cls_m.group(1)
        ph_m = re.search(r'placeholder=["\']([^"\']+)["\']', attrs)
        if ph_m: placeholder = ph_m.group(1)
        tm_m = re.search(r'TextMode=["\']([^"\']+)["\']', attrs)
        if tm_m: textmode = tm_m.group(1).lower()
        rw_m = re.search(r'Rows=["\']([^"\']+)["\']', attrs)
        if rw_m: rows = rw_m.group(1)
        ac_m = re.search(r'autocomplete=["\']([^"\']+)["\']', attrs)
        if ac_m: extra += f' autocomplete="{ac_m.group(1)}"'
        ml_m = re.search(r'MaxLength=["\']([^"\']+)["\']', attrs, re.IGNORECASE)
        if ml_m: extra += f' maxlength="{ml_m.group(1)}"'
        req_m = re.search(r'required(?:=["\']([^"\']*)["\'])?', attrs)
        if req_m: extra += ' required="required"'

        val = form_data.get(name, '')
        if not val and user:
            if name == 'TxtEditFullName':
                val = user.get('fullName', '')
            elif name == 'TxtEditMobile':
                val = user.get('mobile', '')
            elif name == 'TxtEditOrg':
                val = user.get('organization', '')
            elif name == 'TxtEditJobTitle':
                val = user.get('jobTitle', '')
            elif name == 'TxtEditSpecialty':
                val = user.get('specialty', '')
            elif name == 'TxtEditLinkedIn':
                val = user.get('linkedIn', '') or user.get('linkedInUrl', '')

        val_attr = f' value="{html_lib.escape(val)}"' if val else ''

        if textmode == 'multiline':
            return f'<textarea name="{name}" id="{name}" class="{css_class}" placeholder="{placeholder}" rows="{rows}"{extra}>{html_lib.escape(val)}</textarea>'
        elif textmode == 'password':
            return f'<input type="password" name="{name}" id="{name}" class="{css_class}" placeholder="{placeholder}"{extra} />'
        elif textmode in ['phone', 'tel']:
            return f'<input type="tel" name="{name}" id="{name}" class="{css_class}" placeholder="{placeholder}"{extra}{val_attr} />'
        elif textmode == 'email':
            return f'<input type="email" name="{name}" id="{name}" class="{css_class}" placeholder="{placeholder}"{extra}{val_attr} />'
        else:
            return f'<input type="text" name="{name}" id="{name}" class="{css_class}" placeholder="{placeholder}"{extra}{val_attr} />'

    rendered = re.sub(r'<asp:TextBox([^>]*)(?:/>|>(?:.*?)</asp:TextBox>)', replace_textbox, rendered, flags=re.DOTALL | re.IGNORECASE)

    # Replace <asp:Button> with <button>
    def replace_button(match):
        attrs = match.group(1)
        name = ""
        css_class = ""
        text = ""
        extra = ""

        id_m = re.search(r'ID=["\']([^"\']+)["\']', attrs)
        if id_m: name = id_m.group(1)
        cls_m = re.search(r'CssClass=["\']([^"\']+)["\']', attrs)
        if cls_m: css_class = cls_m.group(1)
        txt_m = re.search(r'Text=["\']([^"\']+)["\']', attrs)
        if txt_m: text = txt_m.group(1)
        ld_m = re.search(r'data-loading-text=["\']([^"\']+)["\']', attrs)
        if ld_m: extra += f' data-loading-text="{ld_m.group(1)}"'
        fnv_m = re.search(r'formnovalidate(?:=["\']([^"\']*)["\'])?', attrs, re.IGNORECASE)
        if fnv_m: extra += ' formnovalidate="formnovalidate"'

        return f'<button type="submit" name="{name}" id="{name}" class="{css_class}"{extra}>{text}</button>'

    rendered = re.sub(r'<asp:Button([^>]*)(?:/>|>(?:.*?)</asp:Button>)', replace_button, rendered, flags=re.DOTALL | re.IGNORECASE)

    # Replace <asp:Label> with <span>
    def replace_label(match):
        attrs = match.group(1)
        body = match.group(2) if match.lastindex and match.lastindex >= 2 and match.group(2) else ""
        name = ""
        css_class = ""
        text = ""
        visible = True

        id_m = re.search(r'ID=["\']([^"\']+)["\']', attrs)
        if id_m: name = id_m.group(1)
        cls_m = re.search(r'CssClass=["\']([^"\']+)["\']', attrs)
        if cls_m: css_class = cls_m.group(1)
        txt_m = re.search(r'Text=["\']([^"\']*)["\']', attrs)
        if txt_m: text = txt_m.group(1)
        vis_m = re.search(r'Visible=["\']false["\']', attrs, re.IGNORECASE)
        if vis_m: visible = False

        if not visible:
            return ""

        if user:
            if name == 'LblName':
                text = user.get('fullName', text)
            elif name == 'TxtEmail':
                text = user.get('email', text)
            elif name == 'TxtMobile':
                text = user.get('mobile', text) or '-'
            elif name == 'LblOrgTitle':
                org = user.get('organization', '')
                job = user.get('jobTitle', '')
                text = ' • '.join([s for s in [job, org] if s])

        content = text if text else body
        cls_attr = f' class="{css_class}"' if css_class else ""
        return f'<span id="{name}"{cls_attr}>{content}</span>'

    rendered = re.sub(r'<asp:Label([^>]*)(?:/>|>(.*?)</asp:Label>)', replace_label, rendered, flags=re.DOTALL | re.IGNORECASE)

    # Replace <asp:LinkButton> with <a>
    def replace_linkbutton(match):
        attrs = match.group(1)
        body = match.group(2)
        css_class = ""
        postback = "#"
        name = ""

        id_m = re.search(r'ID=["\']([^"\']+)["\']', attrs)
        if id_m: name = id_m.group(1)
        cls_m = re.search(r'CssClass=["\']([^"\']+)["\']', attrs)
        if cls_m: css_class = cls_m.group(1)
        pb_m = re.search(r'PostBackUrl=["\']([^"\']+)["\']', attrs)
        if pb_m: 
            postback = pb_m.group(1).replace('~/', '/')

        # Handle language switch links
        is_ar_url = '/ar_sa' in relative_url.lower()
        if name == 'BtnToAr':
            postback = '/Ar_Sa/'
        elif name == 'BtnToEn':
            postback = '/'
        elif name == 'BtnDashboard':
            postback = '/Ar_Sa/Dashboard' if is_ar_url else '/Dashboard'
        elif name == 'BtnProfile':
            postback = '/Ar_Sa/Profile' if is_ar_url else '/Profile'
        elif name == 'BtnSignOut':
            postback = ('/Ar_Sa/Login' if is_ar_url else '/Login') + '?logout=1'

        return f'<a href="{postback}" id="{name}" class="{css_class}">{body}</a>'

    rendered = re.sub(r'<asp:LinkButton([^>]*)>(.*?)</asp:LinkButton>', replace_linkbutton, rendered, flags=re.DOTALL | re.IGNORECASE)

    # Handle Error/Success Alert Banners & Profile Tabs
    is_profile_page = 'profile' in aspx_path.lower()
    tab = active_tab or ('password' if 'tab=password' in relative_url.lower() else 'profile')

    if is_profile_page:
        if tab == 'password':
            rendered = re.sub(r'<div([^>]*\bid=["\']div_editprofile["\'][^>]*)>', r'<div\1 style="display:none;">', rendered, flags=re.IGNORECASE)
            def show_changepass(m):
                attrs = m.group(1)
                clean = re.sub(r'\bvisible=["\']false["\']', '', attrs, flags=re.IGNORECASE)
                return f'<div{clean} style="display:block;">'
            rendered = re.sub(r'<div([^>]*\bid=["\']div_changepasss["\'][^>]*)>', show_changepass, rendered, flags=re.IGNORECASE)
            rendered = re.sub(r'(id=["\']BtnShowChangePass["\'][^>]*class=["\'][^"\']*)', r'\1 active', rendered, flags=re.IGNORECASE)
            rendered = re.sub(r'(id=["\']BtnShowProfile["\'][^>]*class=["\'][^"\']*)\bactive\b', r'\1', rendered, flags=re.IGNORECASE)

            pass_err = password_error_alert or (error_alert if tab == 'password' else None)
            pass_succ = password_success_alert or (success_alert if tab == 'password' else None)
            if pass_err:
                rendered = re.sub(r'<div[^>]*id=["\']divError["\'][^>]*>.*?</div>', f'<div id="divError" class="auth-alert alert alert-danger" style="display:block;" role="alert">{pass_err}</div>', rendered, flags=re.DOTALL | re.IGNORECASE)
            elif pass_succ:
                rendered = re.sub(r'<div[^>]*id=["\']divError["\'][^>]*>.*?</div>', f'<div id="divError" class="auth-alert alert alert-success" style="display:block;" role="alert">{pass_succ}</div>', rendered, flags=re.DOTALL | re.IGNORECASE)
            else:
                rendered = re.sub(r'<div([^>]*id=["\']divError["\'][^>]*)>', r'<div\1 style="display:none;">', rendered, flags=re.IGNORECASE)
            rendered = re.sub(r'<div([^>]*id=["\']divErrorProfile["\'][^>]*)>', r'<div\1 style="display:none;">', rendered, flags=re.IGNORECASE)
        else:
            def show_editprofile(m):
                attrs = m.group(1)
                clean = re.sub(r'\bvisible=["\']false["\']', '', attrs, flags=re.IGNORECASE)
                return f'<div{clean} style="display:block;">'
            rendered = re.sub(r'<div([^>]*\bid=["\']div_editprofile["\'][^>]*)>', show_editprofile, rendered, flags=re.IGNORECASE)
            rendered = re.sub(r'<div([^>]*\bid=["\']div_changepasss["\'][^>]*)>', r'<div\1 style="display:none;">', rendered, flags=re.IGNORECASE)

            prof_err = profile_error_alert or (error_alert if tab != 'password' else None)
            prof_succ = profile_success_alert or (success_alert if tab != 'password' else None)
            if prof_err:
                rendered = re.sub(r'<div[^>]*id=["\']divErrorProfile["\'][^>]*>.*?</div>', f'<div id="divErrorProfile" class="auth-alert alert alert-danger" style="display:block;" role="alert">{prof_err}</div>', rendered, flags=re.DOTALL | re.IGNORECASE)
            elif prof_succ:
                rendered = re.sub(r'<div[^>]*id=["\']divErrorProfile["\'][^>]*>.*?</div>', f'<div id="divErrorProfile" class="auth-alert alert alert-success" style="display:block;" role="alert">{prof_succ}</div>', rendered, flags=re.DOTALL | re.IGNORECASE)
            else:
                rendered = re.sub(r'<div([^>]*id=["\']divErrorProfile["\'][^>]*)>', r'<div\1 style="display:none;">', rendered, flags=re.IGNORECASE)
            rendered = re.sub(r'<div([^>]*id=["\']divError["\'][^>]*)>', r'<div\1 style="display:none;">', rendered, flags=re.IGNORECASE)
    else:
        if error_alert:
            rendered = re.sub(r'<div[^>]*id=["\']divError["\'][^>]*>.*?</div>', f'<div id="divError" class="auth-alert alert alert-danger" style="display:block;" role="alert">{error_alert}</div>', rendered, flags=re.DOTALL | re.IGNORECASE)
        elif success_alert:
            rendered = re.sub(r'<div[^>]*id=["\']divError["\'][^>]*>.*?</div>', f'<div id="divError" class="auth-alert alert alert-success" style="display:block;" role="alert">{success_alert}</div>', rendered, flags=re.DOTALL | re.IGNORECASE)

    # Header user dropdown visibility:
    # Signed-in user: only Account Management and Log Out (hide liLogin)
    # Guest / No user: only Registration and Sign In (hide liProfile)
    if user:
        rendered = re.sub(r'\bid=["\']liLogin["\']', 'id="liLogin" style="display:none;"', rendered)
    else:
        rendered = re.sub(r'\bid=["\']liProfile["\']', 'id="liProfile" style="display:none;"', rendered)
    rendered = re.sub(r'<span[^>]*id=["\']liDashboard["\'][^>]*>.*?</span>', '', rendered, flags=re.DOTALL | re.IGNORECASE)

    # Convert <asp:UpdatePanel> and <ContentTemplate> to simple divs
    rendered = re.sub(r'</?asp:UpdatePanel[^>]*>', '', rendered, flags=re.IGNORECASE)
    rendered = re.sub(r'</?ContentTemplate>', '', rendered, flags=re.IGNORECASE)

    # Render <asp:Repeater ID="rptSpeakers"> dynamically
    if 'rptSpeakers' in rendered:
        is_ar_page = '/ar_sa' in relative_url.lower() or 'ar_sa' in aspx_path.lower()
        sp_list_raw, source, db_err = get_speakers_dataset()
        
        def normalize_speaker(s):
            d = {str(k).lower(): v for k, v in s.items()}
            def g(key, default=''):
                val = d.get(key.lower())
                return val if val is not None else default
            return {
                'SpeakerID': g('SpeakerID', 0),
                'FullNameEn': str(g('FullNameEn', '')),
                'FullNameAr': str(g('FullNameAr', '')),
                'JobTitleEn': str(g('JobTitleEn', '')),
                'JobTitleAr': str(g('JobTitleAr', '')),
                'OrganizationEn': str(g('OrganizationEn', '')),
                'OrganizationAr': str(g('OrganizationAr', '')),
                'LectureTitleEn': str(g('LectureTitleEn', '') or g('BioEn', '')),
                'LectureTitleAr': str(g('LectureTitleAr', '') or g('BioAr', '')),
                'Track': str(g('Track', 'track-a')),
                'TrackNameEn': str(g('TrackNameEn', '')),
                'TrackNameAr': str(g('TrackNameAr', '')),
                'Sector': str(g('Sector', 'clinical')),
                'SectorNameEn': str(g('SectorNameEn', '')),
                'SectorNameAr': str(g('SectorNameAr', '')),
                'Region': str(g('Region', 'national')),
                'RegionNameEn': str(g('RegionNameEn', '')),
                'RegionNameAr': str(g('RegionNameAr', '')),
                'ImagePath': str(g('ImagePath', '/Content/images/speakers/Speaker-Photo.png')),
                'CvPdfPath': str(g('CvPdfPath', '')),
                'Flag': str(g('Flag', '🇸🇦')),
                'Initials': str(g('Initials', '')),
                'Sorting': g('Sorting', 0),
                'IsActive': g('IsActive', True),
                'RoomEn': str(g('RoomEn', '')),
                'RoomAr': str(g('RoomAr', '')),
                'DayNumber': g('DayNumber', 1),
                'StartTime': str(g('StartTime', '')),
                'EndTime': str(g('EndTime', '')),
                'RoleEn': str(g('RoleEn', 'Speaker')),
                'RoleAr': str(g('RoleAr', 'متحدث'))
            }

        sp_list = [normalize_speaker(s) for s in sp_list_raw]
        cards_html = []
        track_icons = {'track-a': 'bi bi-cpu', 'track-b': 'bi bi-activity', 'track-c': 'bi bi-lightbulb'}
        sector_icons = {'clinical': 'bi bi-hospital', 'academic': 'bi bi-mortarboard', 'industry': 'bi bi-building', 'international': 'bi bi-globe'}

        for s in sp_list:
            track = (s.get('Track') or 'track-a').lower().strip()
            sector = (s.get('Sector') or 'clinical').lower().strip()
            region = (s.get('Region') or 'national').lower().strip()

            name = html_lib.escape(s.get('FullNameAr') if is_ar_page and s.get('FullNameAr') else s.get('FullNameEn', ''))
            role = html_lib.escape(s.get('JobTitleAr') if is_ar_page and s.get('JobTitleAr') else s.get('JobTitleEn', ''))
            org = html_lib.escape(s.get('OrganizationAr') if is_ar_page and s.get('OrganizationAr') else s.get('OrganizationEn', ''))
            lecture = html_lib.escape(s.get('LectureTitleAr') if is_ar_page and s.get('LectureTitleAr') else s.get('LectureTitleEn', ''))

            track_name = html_lib.escape(s.get('TrackNameAr') if is_ar_page and s.get('TrackNameAr') else s.get('TrackNameEn', ''))
            sector_name = html_lib.escape(s.get('SectorNameAr') if is_ar_page and s.get('SectorNameAr') else s.get('SectorNameEn', ''))
            region_name = html_lib.escape(s.get('RegionNameAr') if is_ar_page and s.get('RegionNameAr') else s.get('RegionNameEn', ''))

            room_val = s.get('RoomAr') if is_ar_page and s.get('RoomAr') else s.get('RoomEn', '')
            room = html_lib.escape(room_val)
            start_t = s.get('StartTime', '')
            end_t = s.get('EndTime', '')
            time_val = f"{start_t} - {end_t}" if start_t and end_t else start_t
            time_str = html_lib.escape(time_val)
            day = str(s.get('DayNumber', 1))
            session_role = html_lib.escape(s.get('RoleAr') if is_ar_page and s.get('RoleAr') else s.get('RoleEn', 'Speaker'))

            photo = s.get('ImagePath', '')
            if photo.startswith('~'): photo = photo[1:]
            cv = s.get('CvPdfPath', '')
            if cv and cv.startswith('~'): cv = cv[1:]

            flag = s.get('Flag', '🇸🇦')
            initials = html_lib.escape(s.get('Initials') or 'SP')

            t_badge = ('المسار أ' if track == 'track-a' else 'المسار ب' if track == 'track-b' else 'المسار ج') if is_ar_page else ('Track A' if track == 'track-a' else 'Track B' if track == 'track-b' else 'Track C')
            t_icon = track_icons.get(track, 'bi bi-cpu')

            s_badge = ('قطاع سريري' if sector == 'clinical' else 'قطاع أكاديمي' if sector == 'academic' else 'قطاع صناعي' if sector == 'industry' else 'دولي') if is_ar_page else ('Clinical' if sector == 'clinical' else 'Academic' if sector == 'academic' else 'Industry' if sector == 'industry' else 'International')
            s_icon = sector_icons.get(sector, 'bi bi-hospital')

            lec_label = 'عنوان المحاضرة' if is_ar_page else 'Lecture Presentation'
            quick_btn = 'نظرة سريعة' if is_ar_page else 'Quick Overview'


            lec_html = f'''<div class="speaker-lecture-card">
                    <div class="speaker-lecture-label"><i class="bi bi-mic-fill"></i> {lec_label}</div>
                    <p class="speaker-lecture-title">{lecture}</p>
                </div>''' if lecture else ''

            track_filter_title = 'تصفية حسب هذا المسار' if is_ar_page else 'Filter by this track'

            card = f'''<article class="speaker-card {track}"
                     data-photo="{photo}"
                     data-cv="{cv}"
                     data-track="{track}"
                     data-sector="{sector}"
                     data-region="{region}"
                     data-name="{name}"
                     data-role="{role}"
                     data-org="{org}"
                     data-lecture="{lecture}"
                     data-track-name="{track_name}"
                     data-sector-name="{sector_name}"
                     data-region-name="{region_name}"
                     data-flag="{flag}"
                     data-initials="{initials}"
                     data-room="{room}"
                     data-time="{time_str}"
                     data-day="{day}"
                     data-session-role="{session_role}">
                <div class="speaker-card-header">
                    <span class="speaker-track-tag tag-{track}" onclick="filterToTrack('{track}')" style="cursor:pointer;" title="{track_filter_title}">
                        <i class="{t_icon}"></i> {t_badge}
                    </span>
                    <span class="speaker-sector-tag">
                        <i class="{s_icon}"></i> {s_badge}
                    </span>
                </div>
                <div class="speaker-avatar-wrap">
                    <img src="{photo}" alt="{name}" class="speaker-avatar-img" onerror="this.style.display=\'none\'; this.nextElementSibling.style.display=\'flex\';" />
                    <div class="speaker-monogram" style="display:none;">{initials}</div>
                    <span class="speaker-badge-flag" title="{region_name}">{flag}</span>
                </div>
                <div class="speaker-body">
                    <h3 class="speaker-name">{name}</h3>
                    <p class="speaker-title">{role}</p>
                    <p class="speaker-org">
                        <i class="bi bi-bank sairh-organization-icon"></i>
                        <span>{org}</span>
                    </p>
                    {lec_html}
                </div>
                <div class="speaker-card-actions">
                    <button type="button" class="btn-speaker-detail" onclick="openSpeakerModal(this.closest(\'.speaker-card\'))">
                        <i class="bi bi-info-circle"></i> {quick_btn}
                    </button>
                </div>
            </article>'''
            cards_html.append(card)

        rendered = re.sub(r'<asp:Repeater[^>]*ID=["\']rptSpeakers["\'][^>]*>.*?</asp:Repeater>', '\n'.join(cards_html), rendered, flags=re.DOTALL | re.IGNORECASE)

        # Update initial tab counts and totals dynamically in HTML
        total_cnt = len(sp_list)
        track_a_cnt = sum(1 for s in sp_list if (s.get('Track') or '').lower().strip() == 'track-a')
        track_b_cnt = sum(1 for s in sp_list if (s.get('Track') or '').lower().strip() == 'track-b')
        track_c_cnt = sum(1 for s in sp_list if (s.get('Track') or '').lower().strip() == 'track-c')

        rendered = re.sub(r'(data-track="all"[^>]*>.*?<span class="tab-count">)\d+(</span>)', rf'\g<1>{total_cnt}\2', rendered, flags=re.DOTALL)
        rendered = re.sub(r'(data-track="track-a"[^>]*>.*?<span class="tab-count">)\d+(</span>)', rf'\g<1>{track_a_cnt}\2', rendered, flags=re.DOTALL)
        rendered = re.sub(r'(data-track="track-b"[^>]*>.*?<span class="tab-count">)\d+(</span>)', rf'\g<1>{track_b_cnt}\2', rendered, flags=re.DOTALL)
        rendered = re.sub(r'(data-track="track-c"[^>]*>.*?<span class="tab-count">)\d+(</span>)', rf'\g<1>{track_c_cnt}\2', rendered, flags=re.DOTALL)
        rendered = re.sub(r'(id="speakersCount"[^>]*>)\d+(<)', rf'\g<1>{total_cnt}\2', rendered)
        rendered = re.sub(r'(id="speakersTotalCount"[^>]*>)\d+(<)', rf'\g<1>{total_cnt}\2', rendered)

        # Inject developer console telemetry
        escaped_source = html_lib.escape(str(source))
        escaped_note = html_lib.escape(str(db_err or ''))
        if source.startswith('SQL Server'):
            diag_script = f'<script>console.info("[SAIRH Dev Server] Loaded {total_cnt} speakers LIVE from {escaped_source}.");</script>'
        else:
            diag_script = f'<script>console.warn("[SAIRH Dev Server] Loaded {total_cnt} speakers from {escaped_source}. DB note: {escaped_note}");</script>'
        rendered = rendered.replace('</body>', f'{diag_script}\n</body>')

    # Set active navigation state dynamically based on requested URL
    req_lower = relative_url.lower()
    is_ar = '/ar_sa' in req_lower

    if is_ar:
        if 'publication' in req_lower:
            rendered = rendered.replace('id="linkPublicationAr"', 'id="linkPublicationAr" class="active"')
        elif 'schedules' in req_lower:
            rendered = rendered.replace('id="linkSchedulesAr"', 'id="linkSchedulesAr" class="active"')
        elif 'ceremony' in req_lower:
            rendered = rendered.replace('id="linkCeremonyAr"', 'id="linkCeremonyAr" class="active"')
        elif 'judges' in req_lower or 'speaker' in req_lower:
            rendered = rendered.replace('id="linkSpeakersAr"', 'id="linkSpeakersAr" class="active"').replace('id="linkJudgesAr"', 'id="linkJudgesAr" class="active"')
        elif 'sponsors' in req_lower:
            rendered = rendered.replace('id="linkSponsorsAr"', 'id="linkSponsorsAr" class="active"')
        elif 'contactus' in req_lower:
            rendered = rendered.replace('id="linkContactUsAr"', 'id="linkContactUsAr" class="active"')
        else:
            rendered = rendered.replace('id="linkHomeAr"', 'id="linkHomeAr" class="active"')
    else:
        if 'publication' in req_lower:
            rendered = rendered.replace('id="linkPublication"', 'id="linkPublication" class="active"')
        elif 'schedules' in req_lower:
            rendered = rendered.replace('id="linkSchedules"', 'id="linkSchedules" class="active"')
        elif 'ceremony' in req_lower:
            rendered = rendered.replace('id="linkCeremony"', 'id="linkCeremony" class="active"')
        elif 'judges' in req_lower or 'speaker' in req_lower:
            rendered = rendered.replace('id="linkSpeakers"', 'id="linkSpeakers" class="active"').replace('id="linkJudges"', 'id="linkJudges" class="active"')
        elif 'sponsors' in req_lower:
            rendered = rendered.replace('id="linkSponsors"', 'id="linkSponsors" class="active"')
        elif 'contactus' in req_lower:
            rendered = rendered.replace('id="linkContactUs"', 'id="linkContactUs" class="active"')
        else:
            rendered = rendered.replace('id="linkHome"', 'id="linkHome" class="active"')

    rendered = re.sub(r'href=["\']~/Default\.aspx["\']', 'href="/Default.aspx"', rendered, flags=re.IGNORECASE)
    rendered = re.sub(r'href=["\']~/Ar_Sa/Default\.aspx["\']', 'href="/Ar_Sa/Default.aspx"', rendered, flags=re.IGNORECASE)
    rendered = re.sub(r'href=["\']~/Ar_Sa/?["\']', 'href="/Ar_Sa/"', rendered, flags=re.IGNORECASE)
    rendered = re.sub(r'href=["\']~/?["\']', 'href="/"', rendered, flags=re.IGNORECASE)

    # First-time welcome banner for Survey.aspx
    is_first_time = 'first=1' in relative_url
    if is_first_time:
        rendered = re.sub(r'id=["\']pnlFirstTimeBanner["\'][^>]*visible=["\']false["\']', 'id="pnlFirstTimeBanner" style="display:flex;"', rendered, flags=re.IGNORECASE)
    else:
        rendered = re.sub(r'<div[^>]*id=["\']pnlFirstTimeBanner["\'][^>]*>.*?</div>\s*</div>', '', rendered, flags=re.DOTALL | re.IGNORECASE)

    # Schedules.aspx personalized roadmap rendering
    if 'schedules' in aspx_path.lower():
        roadmap = user.get('surveyRoadmap', []) if user else []
        if roadmap:
            rendered = re.sub(r'<div[^>]*\bid=["\']pnlRoadmap["\'][^>]*>', '<div class="expo-roadmap-banner" id="pnlRoadmap" style="display:block;">', rendered, flags=re.IGNORECASE)
            rendered = re.sub(r'id=["\']pnlSurveyCTA["\']', 'id="pnlSurveyCTA" style="display:none;"', rendered, flags=re.IGNORECASE)
            is_ar = '/ar_sa' in relative_url.lower() or 'ar_sa' in aspx_path.lower()
            cards = []
            for code in roadmap:
                booth = next((b for b in ALL_BOOTHS if b['boothCode'] == code), None)
                if booth:
                    hall = booth['hallAr'] if is_ar else booth['hallEn']
                    name = booth['nameAr'] if is_ar else booth['nameEn']
                    org = booth['organizationAr'] if is_ar else booth['organizationEn']
                    cards.append(f'''
                    <div class="recommended-stop-card" onclick="highlightBooth('{code}')" style="cursor:pointer;">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="badge" style="background: rgba(56, 189, 248, 0.18); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.35); font-size: 0.72rem; padding: 4px 8px; border-radius: 6px;">{html_lib.escape(hall)}</span>
                            <strong class="text-white" style="letter-spacing: 0.5px;">{code}</strong>
                        </div>
                        <div class="text-white font-weight-bold mb-1" style="font-size: 0.95rem;">{html_lib.escape(name)}</div>
                        <div class="text-secondary small" style="font-size: 0.82rem;">{html_lib.escape(org)}</div>
                    </div>
                    ''')
            rendered = re.sub(r'<div[^>]*id=["\']recCardsContainer["\'][^>]*>.*?</div>', f'<div class="recommended-cards-grid" id="recCardsContainer">{"".join(cards)}</div>', rendered, flags=re.DOTALL | re.IGNORECASE)
        else:
            rendered = re.sub(r'<div[^>]*\bid=["\']pnlRoadmap["\'][^>]*>', '<div class="expo-roadmap-banner" id="pnlRoadmap" style="display:none;">', rendered, flags=re.IGNORECASE)

    # Profile.aspx exhibition roadmap box rendering & user info
    if 'profile' in aspx_path.lower():
        if user and (user.get('organization') or user.get('jobTitle')):
            rendered = re.sub(r'<p([^>]*\bid=["\']pOrgTitle["\'][^>]*)visible=["\']false["\']([^>]*)>', r'<p\1style="display:block;"\2>', rendered, flags=re.IGNORECASE)
            rendered = re.sub(r'<p([^>]*\bid=["\']pOrgTitle["\'][^>]*)style=["\']display:none;?["\']([^>]*)>', r'<p\1style="display:block;"\2>', rendered, flags=re.IGNORECASE)
        else:
            rendered = re.sub(r'<p([^>]*\bid=["\']pOrgTitle["\'][^>]*)>', r'<p\1 style="display:none;">', rendered, flags=re.IGNORECASE)

        is_ar = '/ar_sa' in relative_url.lower() or 'ar_sa' in aspx_path.lower()
        roadmap = user.get('surveyRoadmap', []) if user else []
        arrow_icon = 'bi-arrow-left' if is_ar else 'bi-arrow-right'
        margin_class = 'ml-2' if is_ar else 'mr-2'

        # Remove any status badge from the Exhibition Roadmap card header
        rendered = re.sub(r'<(?:asp:Label|span)[^>]*id=["\']LblSurveyBadge["\'][^>]*>.*?</(?:asp:Label|span)>', '', rendered, flags=re.IGNORECASE | re.DOTALL)

        if roadmap:
            cnt = len(roadmap)
            desc_text = f"مسارك المخصص نشط ويتضمن {cnt} محطة استكشافية موصى بها تناسب اهتماماتك." if is_ar else f"Your personalized itinerary is active with {cnt} recommended booth and research stops."
            chips = "".join([f'<span class="roadmap-stop-chip {"ml-1" if is_ar else "mr-1"} mb-1">{c}</span>' for c in roadmap])
            
            rendered = re.sub(r'<p[^>]*id=["\']pRoadmapDesc["\'][^>]*>.*?</p>', f'<p class="small mb-3" id="pRoadmapDesc" style="color: #94a3b8; font-size: 0.82rem; line-height: 1.45;">{desc_text}</p>', rendered, flags=re.IGNORECASE | re.DOTALL)
            rendered = re.sub(r'(<div[^>]*\bid=["\']pnlSurveyStops["\'][^>]*style=["\'])display:none;\s*', r'\1display:block; ', rendered, flags=re.IGNORECASE)
            rendered = re.sub(r'<div[^>]*id=["\']pnlStopsChips["\'][^>]*>.*?</div>', f'<div id="pnlStopsChips" class="d-flex flex-wrap" style="gap: 5px;">{chips}</div>', rendered, flags=re.IGNORECASE | re.DOTALL)
            
            primary_title = 'عرض على خريطة المعرض' if is_ar else 'View on Floor Map'
            secondary_title = 'إعادة الاستبيان' if is_ar else 'Retake Survey'
            arrow_icon = 'bi-arrow-left mr-2' if is_ar else 'bi-arrow-right ml-2'
            primary_tile = f'<a href="Schedules" id="lnkFloorMapAction" class="roadmap-highlight-cta"><i class="bi bi-compass {margin_class}"></i><span>{primary_title}</span><i class="bi {arrow_icon} cta-arrow"></i></a>'
            secondary_tile = f'<a href="Survey" id="lnkSurveyAction" class="roadmap-retake-btn"><i class="bi bi-arrow-repeat {margin_class}"></i><span>{secondary_title}</span></a>'
            actions_html = f'<div id="pnlRoadmapActions" class="roadmap-actions-container">\n{primary_tile}\n{secondary_tile}\n</div>'
            rendered = re.sub(r'<div[^>]*id=["\']pnlRoadmapActions["\'][^>]*>.*?</div>', actions_html, rendered, flags=re.IGNORECASE | re.DOTALL)
        else:
            desc_text = "أجب عن 3 أسئلة سريعة للحصول على مسار ذكي ومخصص يوجهك لأجنحة المعرض وشاشات الأبحاث." if is_ar else "Answer 3 quick questions to generate a personalized tour of exhibitor booths and research showcases."
            
            rendered = re.sub(r'<p[^>]*id=["\']pRoadmapDesc["\'][^>]*>.*?</p>', f'<p class="small mb-3" id="pRoadmapDesc" style="color: #94a3b8; font-size: 0.82rem; line-height: 1.45;">{desc_text}</p>', rendered, flags=re.IGNORECASE | re.DOTALL)
            
            primary_title = 'بناء مساري المخصص' if is_ar else 'Build My Roadmap'
            arrow_icon = 'bi-arrow-left mr-2' if is_ar else 'bi-arrow-right ml-2'
            highlight_btn = f'<a href="Survey" id="lnkSurveyAction" class="roadmap-highlight-cta"><i class="bi bi-magic {margin_class}"></i><span>{primary_title}</span><i class="bi {arrow_icon} cta-arrow"></i></a>'
            actions_html = f'<div id="pnlRoadmapActions" class="roadmap-actions-container">\n{highlight_btn}\n</div>'
            rendered = re.sub(r'<div[^>]*id=["\']pnlRoadmapActions["\'][^>]*>.*?</div>', actions_html, rendered, flags=re.IGNORECASE | re.DOTALL)

    # ForgotPassword.aspx state handling
    if reset_success_url:
        rendered = re.sub(r'id=["\']pnlForm["\']', 'id="pnlForm" style="display:none;"', rendered, flags=re.IGNORECASE)
        rendered = re.sub(r'id=["\']pnlSuccess["\'][^>]*visible=["\']false["\']', 'id="pnlSuccess" style="display:block;"', rendered, flags=re.IGNORECASE)
        rendered = re.sub(r'<(?:asp:HyperLink|a)[^>]*id=["\']LnkResetAction["\'][^>]*>.*?</(?:asp:HyperLink|a)>', f'<a href="{reset_success_url}" id="LnkResetAction" class="cyan-glow-btn d-inline-block px-4 py-3 text-white font-weight-bold text-decoration-none"><i class="bi bi-arrow-right-circle mr-1"></i> Proceed to Reset Password</a>', rendered, flags=re.IGNORECASE | re.DOTALL)

    # ResetPassword.aspx state handling
    if invalid_token:
        rendered = re.sub(r'id=["\']pnlForm["\']', 'id="pnlForm" style="display:none;"', rendered, flags=re.IGNORECASE)
        rendered = re.sub(r'id=["\']pnlInvalidToken["\'][^>]*visible=["\']false["\']', 'id="pnlInvalidToken" style="display:block;"', rendered, flags=re.IGNORECASE)
    elif reset_done:
        rendered = re.sub(r'id=["\']pnlForm["\']', 'id="pnlForm" style="display:none;"', rendered, flags=re.IGNORECASE)
        rendered = re.sub(r'id=["\']pnlSuccess["\'][^>]*visible=["\']false["\']', 'id="pnlSuccess" style="display:block;"', rendered, flags=re.IGNORECASE)
    elif 'ResetPassword' in aspx_path:
        t_match = re.search(r'[?&]token=([^&]+)', relative_url)
        if t_match:
            t_val = html_lib.escape(t_match.group(1))
            rendered = re.sub(r'(<div[^>]*id=["\']pnlForm["\'][^>]*>)', rf'\1<input type="hidden" name="token" value="{t_val}" />', rendered, flags=re.IGNORECASE)

    return rendered


class SairhRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def get_current_user(self):
        cookie_header = self.headers.get('Cookie')
        if not cookie_header:
            return None
        cookie = SimpleCookie()
        try:
            cookie.load(cookie_header)
            if SESSION_COOKIE_NAME in cookie:
                cookie_val = cookie[SESSION_COOKIE_NAME].value
                email = verify_session_cookie(cookie_val)
                if email and email in DEV_USERS:
                    return DEV_USERS[email]
        except Exception:
            return None
        return None

    def handle_chat_ask(self, post_body):
        try:
            payload = json.loads(post_body)
        except Exception:
            post_data = parse_qs(post_body)
            payload = {k: v[0] for k, v in post_data.items()}

        message = payload.get('message', '').strip()
        language = 'ar' if payload.get('language') == 'ar' else 'en'

        if not message:
            self.send_response(400)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            res_data = json.dumps({'error': 'Message cannot be empty.'}).encode('utf-8')
            self.send_header('Content-Length', str(len(res_data)))
            self.end_headers()
            self.wfile.write(res_data)
            return

        faqs_path = os.path.join(BASE_DIR, 'Content/data/faqs.json')
        faqs = []
        if os.path.exists(faqs_path):
            try:
                with open(faqs_path, 'r', encoding='utf-8') as f:
                    faqs = json.load(f)
            except Exception:
                faqs = []

        def norm(s):
            return (s or '').strip().rstrip('?؟!.').strip().lower()

        clean_msg = norm(message)
        for cat in faqs:
            for q in cat.get('questions', []):
                if norm(q.get('questionEn')) == clean_msg or norm(q.get('questionAr')) == clean_msg:
                    ans = q.get('answerAr') if language == 'ar' else q.get('answerEn')
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/json; charset=utf-8')
                    res_data = json.dumps({'answer': ans, 'source': 'faq'}, ensure_ascii=False).encode('utf-8')
                    self.send_header('Content-Length', str(len(res_data)))
                    self.end_headers()
                    self.wfile.write(res_data)
                    return

        # Call Gemini
        api_key = os.environ.get("GEMINI_API_KEY", "")
        model = os.environ.get("GEMINI_MODEL", "gemini-1.5-flash")
        if not api_key:
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            msg = "عذراً، خدمة المساعد الذكي غير مهيأة حالياً. يمكنك اختيار أحد الأسئلة المتاحة في القائمة أعلاه." if language == 'ar' else "The AI assistant service is currently not configured. Please choose from the suggested questions above or contact the summit organizers."
            res_data = json.dumps({'answer': msg, 'source': 'info'}, ensure_ascii=False).encode('utf-8')
            self.send_header('Content-Length', str(len(res_data)))
            self.end_headers()
            self.wfile.write(res_data)
            return
        system_prompt = (
            "You are the AI assistant for SAIRH (the Saudi 1st AI Summit in Radiology & Health Innovation, 2027).\n"
            "Answer concisely and professionally. Use ONLY the summit information below.\n"
            "If the answer is not covered by it, say you do not have that information and suggest contacting the summit organizers. Do not invent dates, names, prices or links.\n"
            "Always reply in the same language as the user's question (Arabic or English).\n\nSUMMIT INFORMATION:\n"
        )
        for cat in faqs:
            system_prompt += f"## {cat.get('categoryNameEn', '')}\n"
            for q in cat.get('questions', []):
                system_prompt += f"Q: {q.get('questionEn', '')}\nA: {q.get('answerEn', '')}\nQ (Arabic): {q.get('questionAr', '')}\nA (Arabic): {q.get('answerAr', '')}\n"

        req_payload = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": message}]}],
            "generationConfig": {"temperature": 0.3, "maxOutputTokens": 600}
        }

        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        try:
            import urllib.request
            req = urllib.request.Request(
                endpoint,
                data=json.dumps(req_payload).encode('utf-8'),
                headers={
                    'Content-Type': 'application/json',
                    'x-goog-api-key': api_key
                },
                method='POST'
            )
            with urllib.request.urlopen(req, timeout=25) as response:
                resp_data = json.loads(response.read().decode('utf-8'))
                candidates = resp_data.get('candidates', [])
                if candidates:
                    parts = candidates[0].get('content', {}).get('parts', [])
                    if parts and 'text' in parts[0]:
                        ans = parts[0]['text'].strip()
                        self.send_response(200)
                        self.send_header('Content-Type', 'application/json; charset=utf-8')
                        res_data = json.dumps({'answer': ans, 'source': 'gemini'}, ensure_ascii=False).encode('utf-8')
                        self.send_header('Content-Length', str(len(res_data)))
                        self.end_headers()
                        self.wfile.write(res_data)
                        return
        except Exception as e:
            print(f"Gemini call error: {e}")

        fallback = 'عذراً، لم أتمكن من العثور على إجابة دقيقة. يمكنك تصفح الأسئلة الشائعة أعلاه.' if language == 'ar' else 'Sorry, no exact answer is available. Please check the suggested topics above.'
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        res_data = json.dumps({'answer': fallback, 'source': 'gemini'}, ensure_ascii=False).encode('utf-8')
        self.send_header('Content-Length', str(len(res_data)))
        self.end_headers()
        self.wfile.write(res_data)

    def do_POST(self):
        try:
            self._handle_post()
        except Exception as e:
            import traceback
            traceback.print_exc()
            try:
                self.send_response(500)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                err_html = f"<h3>500 Internal Server Error</h3><pre>{html_lib.escape(traceback.format_exc())}</pre>".encode('utf-8')
                self.send_header('Content-Length', str(len(err_html)))
                self.end_headers()
                self.wfile.write(err_html)
            except Exception:
                pass

    def _auth_removed(self, path):
        """Login / registration / account pages and the auth API were removed from the site."""
        p = path.lower()
        if p.endswith('.aspx'):
            p = p[:-5]
        p = p.strip('/')
        is_ar = p.startswith('ar_sa/')
        slug = p[6:] if is_ar else p
        if slug in ('login', 'register', 'profile', 'forgotpassword', 'resetpassword'):
            self.send_response(302)
            self.send_header('Location', '/Ar_Sa/' if is_ar else '/')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return True
        if p.startswith('api/auth/'):
            body = b'{"success": false, "message": "Not found"}'
            self.send_response(404)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return True
        return False

    def _handle_post(self):
        parsed = urlparse(self.path)
        path = parsed.path.strip('/')
        if self._auth_removed(path):
            return

        # Handle Chatbot ask API
        if path.lower() == 'api/chat/ask':
            content_length = int(self.headers.get('Content-Length', 0))
            post_body = self.rfile.read(content_length).decode('utf-8', errors='ignore')
            self.handle_chat_ask(post_body)
            return

        # Handle NFC / Map Scan API
        if path.lower() == 'api/map/scan':
            query_params = parse_qs(parsed.query)
            booth_code = query_params.get('boothCode', [''])[0].strip().upper()
            content_length = int(self.headers.get('Content-Length', 0))
            if content_length > 0:
                post_body = self.rfile.read(content_length).decode('utf-8', errors='ignore')
                try:
                    payload = json.loads(post_body)
                    booth_code = payload.get('boothCode', booth_code).strip().upper()
                except Exception:
                    pass
            current_user = self.get_current_user()
            if booth_code:
                register_scan(booth_code, current_user['email'] if current_user else None)
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            res_data = json.dumps({'success': True, 'boothCode': booth_code}).encode('utf-8')
            self.send_header('Content-Length', str(len(res_data)))
            self.end_headers()
            self.wfile.write(res_data)
            return

        # Handle Auth Profile API
        if path.lower() == 'api/auth/profile':
            current_user = self.get_current_user()
            if not current_user:
                self.send_response(401)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                res = json.dumps({'error': 'Authentication required.'}).encode('utf-8')
                self.send_header('Content-Length', str(len(res)))
                self.end_headers()
                self.wfile.write(res)
                return

            content_length = int(self.headers.get('Content-Length', 0))
            post_body = self.rfile.read(content_length).decode('utf-8', errors='ignore')
            payload = {}
            try:
                payload = json.loads(post_body)
            except Exception:
                post_data = parse_qs(post_body)
                payload = {k: v[0] for k, v in post_data.items()}

            raw_name = (payload.get('FullName') or payload.get('fullName') or payload.get('TxtEditFullName') or '').strip()
            raw_mobile = (payload.get('MobileNo') or payload.get('mobile') or payload.get('TxtEditMobile') or '').strip()
            raw_org = (payload.get('Organization') or payload.get('organization') or payload.get('TxtEditOrg') or '').strip()
            raw_job_title = (payload.get('JobTitle') or payload.get('jobTitle') or payload.get('TxtEditJobTitle') or '').strip()
            raw_specialty = (payload.get('Specialty') or payload.get('specialty') or payload.get('TxtEditSpecialty') or '').strip()
            raw_linkedin = (payload.get('LinkedInUrl') or payload.get('linkedIn') or payload.get('TxtEditLinkedIn') or '').strip()

            if raw_name:
                if len(raw_name) < 2:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json; charset=utf-8')
                    res = json.dumps({'error': 'Please enter your full name (at least 2 characters).'}).encode('utf-8')
                    self.send_header('Content-Length', str(len(res)))
                    self.end_headers()
                    self.wfile.write(res)
                    return
                if not validate_letters_only(raw_name, 2, 100):
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json; charset=utf-8')
                    res = json.dumps({'error': 'Full name must contain letters only (uppercase and lowercase).'}).encode('utf-8')
                    self.send_header('Content-Length', str(len(res)))
                    self.end_headers()
                    self.wfile.write(res)
                    return
                current_user['fullName'] = sanitize_letters_only(raw_name, 100)

            if raw_org:
                if not validate_letters_only(raw_org, 1, 150):
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json; charset=utf-8')
                    res = json.dumps({'error': 'Organization must contain letters only (uppercase and lowercase).'}).encode('utf-8')
                    self.send_header('Content-Length', str(len(res)))
                    self.end_headers()
                    self.wfile.write(res)
                    return
                current_user['organization'] = sanitize_letters_only(raw_org, 150)
            elif payload.get('Organization') is not None or payload.get('organization') is not None or payload.get('TxtEditOrg') is not None:
                current_user['organization'] = ''

            if raw_job_title:
                if not validate_letters_only(raw_job_title, 1, 100):
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json; charset=utf-8')
                    res = json.dumps({'error': 'Position / Job title must contain letters only (uppercase and lowercase).'}).encode('utf-8')
                    self.send_header('Content-Length', str(len(res)))
                    self.end_headers()
                    self.wfile.write(res)
                    return
                current_user['jobTitle'] = sanitize_letters_only(raw_job_title, 100)
            elif payload.get('JobTitle') is not None or payload.get('jobTitle') is not None or payload.get('TxtEditJobTitle') is not None:
                current_user['jobTitle'] = ''

            if raw_specialty:
                if not validate_letters_only(raw_specialty, 1, 100):
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json; charset=utf-8')
                    res = json.dumps({'error': 'Field / Specialty must contain letters only (uppercase and lowercase).'}).encode('utf-8')
                    self.send_header('Content-Length', str(len(res)))
                    self.end_headers()
                    self.wfile.write(res)
                    return
                current_user['specialty'] = sanitize_letters_only(raw_specialty, 100)
            elif payload.get('Specialty') is not None or payload.get('specialty') is not None or payload.get('TxtEditSpecialty') is not None:
                current_user['specialty'] = ''

            if raw_linkedin:
                is_valid_link, norm_linkedin = validate_linkedin_url(raw_linkedin)
                if not is_valid_link:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json; charset=utf-8')
                    res = json.dumps({'error': 'Please enter a valid LinkedIn URL.'}).encode('utf-8')
                    self.send_header('Content-Length', str(len(res)))
                    self.end_headers()
                    self.wfile.write(res)
                    return
                current_user['linkedIn'] = norm_linkedin
            elif payload.get('LinkedInUrl') is not None or payload.get('linkedIn') is not None or payload.get('TxtEditLinkedIn') is not None:
                current_user['linkedIn'] = ''

            if raw_mobile is not None and (payload.get('MobileNo') is not None or payload.get('mobile') is not None or payload.get('TxtEditMobile') is not None):
                current_user['mobile'] = raw_mobile[:25]

            DEV_USERS[current_user['email'].lower()] = current_user
            DEV_USERS[current_user['email']] = current_user
            save_users()

            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            res = json.dumps({'success': True, 'message': 'Profile saved successfully.', 'user': current_user}, ensure_ascii=False).encode('utf-8')
            self.send_header('Content-Length', str(len(res)))
            self.end_headers()
            self.wfile.write(res)
            return

        is_arabic = path.lower().startswith('ar_sa')
        subpath = path[5:].strip('/') if is_arabic else path
        page = subpath.lower()

        # Read POST body
        content_length = int(self.headers.get('Content-Length', 0))
        post_body = self.rfile.read(content_length).decode('utf-8', errors='ignore')
        post_data = parse_qs(post_body)
        form = {k: v[0] for k, v in post_data.items()}

        current_user = self.get_current_user()

        # Registration POST
        if page in ['register', 'register.aspx']:
            raw_full_name = form.get('TxtFullName', '').strip()
            full_name = sanitize_letters_only(raw_full_name, 100)
            email = form.get('TxtEmail', '').strip().lower()[:100]
            mobile = form.get('TxtMobile', '').strip()[:25]
            raw_org = form.get('TxtOrganization', '').strip()
            organization = sanitize_letters_only(raw_org, 150)
            raw_job_title = form.get('TxtJobTitle', '').strip()
            job_title = sanitize_letters_only(raw_job_title, 100)
            password = form.get('TxtPassword', '')[:128]
            password_again = form.get('TxtPasswordAgain', '')[:128]

            validation_errors = []
            if not raw_full_name or len(raw_full_name) < 2:
                validation_errors.append('يرجى إدخال الاسم الكامل (حرفين على الأقل).' if is_arabic else 'Please enter your full name (at least 2 characters).')
            elif not validate_letters_only(raw_full_name, 2, 100):
                validation_errors.append('يجب أن يحتوي الاسم الكامل على أحرف فقط (كبيرة وصغيرة).' if is_arabic else 'Full name must contain letters only (uppercase and lowercase).')

            if not validate_email_address(email):
                validation_errors.append('يرجى إدخال بريد إلكتروني صالح.' if is_arabic else 'Please enter a valid email address.')

            if raw_org and not validate_letters_only(raw_org, 1, 150):
                validation_errors.append('يجب أن يحتوي اسم جهة العمل / المنظمة على أحرف فقط (كبيرة وصغيرة).' if is_arabic else 'Organization must contain letters only (uppercase and lowercase).')

            if raw_job_title and not validate_letters_only(raw_job_title, 1, 100):
                validation_errors.append('يجب أن يحتوي المسمى الوظيفي / التخصص على أحرف فقط (كبيرة وصغيرة).' if is_arabic else 'Position / Field must contain letters only (uppercase and lowercase).')

            if email in DEV_USERS:
                validation_errors.append('هذا البريد الإلكتروني مسجل بالفعل. يرجى تسجيل الدخول أو استعادة كلمة المرور.' if is_arabic else 'This email is already registered. Please sign in or reset your password.')

            pwd_errors = validate_password_strength(password, email, full_name, is_arabic)
            validation_errors.extend(pwd_errors)

            if password and password != password_again:
                validation_errors.append('كلمتا المرور غير متطابقتين.' if is_arabic else 'Passwords do not match.')

            if validation_errors:
                template = 'Ar_Sa/Register.aspx' if is_arabic else 'Register.aspx'
                html = parse_aspx(os.path.join(BASE_DIR, template), self.path, error_alert=render_error_list(validation_errors), form_data=form)
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                encoded = html.encode('utf-8')
                self.send_header('Content-Length', str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

            # Success: store password as PBKDF2 hash, redirect attendee to Profile
            p_hash = hash_password(password)
            DEV_USERS[email] = {
                'fullName': full_name,
                'email': email,
                'mobile': mobile,
                'organization': organization,
                'jobTitle': job_title,
                'specialty': '',
                'linkedIn': '',
                'role': 'Attendee',
                'passwordHash': p_hash,
                'passwordHistory': [p_hash],
                'failedAttempts': 0,
                'lockoutUntil': None,
                'lastLogin': dt.now(timezone.utc).isoformat(),
                'passwordChangedDate': dt.now(timezone.utc).isoformat(),
                'hasCompletedSurvey': False,
                'surveyRoadmap': []
            }
            save_users()

            redirect_target = '/Ar_Sa/Profile' if is_arabic else '/Profile'
            self.send_response(302)
            self.send_header('Set-Cookie', build_session_cookie_header(self, email, False))
            self.send_header('Location', redirect_target)
            self.end_headers()
            return

        # Survey POST
        if page in ['survey', 'survey.aspx']:
            interests = post_data.get('interests', [])
            booth_types = post_data.get('boothTypes', [])
            goals = post_data.get('goals', [])
            count_str = form.get('boothCount', '5')
            try:
                booth_count = int(count_str)
            except Exception:
                booth_count = 5

            recommended = calculate_recommendations(interests, booth_types, goals, booth_count)
            rec_codes = [b['boothCode'] for b in recommended]

            if current_user:
                current_user['hasCompletedSurvey'] = True
                current_user['surveyRoadmap'] = rec_codes
                DEV_USERS[current_user['email']] = current_user
                save_users()

            redirect_target = '/Ar_Sa/Schedules?survey=completed' if is_arabic else '/Schedules?survey=completed'
            self.send_response(302)
            self.send_header('Location', redirect_target)
            self.end_headers()
            return

        # ForgotPassword POST
        if page in ['forgotpassword', 'forgotpassword.aspx']:
            email = form.get('TxtEmail', '').strip().lower()
            if not email or not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
                err = 'يرجى إدخال بريد إلكتروني صالح.' if is_arabic else 'Please enter a valid email address.'
                template = 'Ar_Sa/ForgotPassword.aspx' if is_arabic else 'ForgotPassword.aspx'
                html = parse_aspx(os.path.join(BASE_DIR, template), self.path, error_alert=err, form_data=form)
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                encoded = html.encode('utf-8')
                self.send_header('Content-Length', str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

            reset_url = None
            if email in DEV_USERS:
                token = secrets.token_urlsafe(32)
                RESET_TOKENS[token] = {
                    'email': email,
                    'expires': dt.now().timestamp() + 3600,
                    'used': False
                }
                reset_url = f'/Ar_Sa/ResetPassword?token={token}' if is_arabic else f'/ResetPassword?token={token}'
            template = 'Ar_Sa/ForgotPassword.aspx' if is_arabic else 'ForgotPassword.aspx'
            html = parse_aspx(os.path.join(BASE_DIR, template), self.path, reset_success_url=reset_url)
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            encoded = html.encode('utf-8')
            self.send_header('Content-Length', str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)
            return

        # ResetPassword POST
        if page in ['resetpassword', 'resetpassword.aspx']:
            query_params = parse_qs(parsed.query)
            token = query_params.get('token', [''])[0] or form.get('token', '')
            token_info = RESET_TOKENS.get(token)

            if not token_info or token_info.get('used') or token_info.get('expires', 0) < dt.now().timestamp():
                template = 'Ar_Sa/ResetPassword.aspx' if is_arabic else 'ResetPassword.aspx'
                html = parse_aspx(os.path.join(BASE_DIR, template), self.path, invalid_token=True)
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                encoded = html.encode('utf-8')
                self.send_header('Content-Length', str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

            target_email = token_info['email']
            if target_email not in DEV_USERS:
                template = 'Ar_Sa/ResetPassword.aspx' if is_arabic else 'ResetPassword.aspx'
                html = parse_aspx(os.path.join(BASE_DIR, template), self.path, invalid_token=True)
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                encoded = html.encode('utf-8')
                self.send_header('Content-Length', str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

            pwd = form.get('TxtPassword', '')
            pwd_again = form.get('TxtPasswordAgain', '')
            user_obj = DEV_USERS[target_email]

            val_errors = validate_password_strength(pwd, target_email, user_obj.get('fullName', ''), is_arabic)
            if pwd and pwd != pwd_again:
                val_errors.append('كلمتا المرور غير متطابقتين.' if is_arabic else 'Passwords do not match.')

            if is_password_in_history(pwd, user_obj.get('passwordHistory', [])):
                val_errors.append('لا يمكن إعادة استخدام أي من كلمات المرور الـ 3 الأخيرة الخاصة بك.' if is_arabic else 'You cannot reuse any of your last 3 passwords.')

            if val_errors:
                template = 'Ar_Sa/ResetPassword.aspx' if is_arabic else 'ResetPassword.aspx'
                html = parse_aspx(os.path.join(BASE_DIR, template), self.path, error_alert=render_error_list(val_errors), form_data=form)
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                encoded = html.encode('utf-8')
                self.send_header('Content-Length', str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

            # Success
            token_info['used'] = True
            new_hash = hash_password(pwd)
            user_obj['passwordHash'] = new_hash
            if 'passwordHistory' not in user_obj or not isinstance(user_obj['passwordHistory'], list):
                user_obj['passwordHistory'] = []
            user_obj['passwordHistory'].insert(0, new_hash)
            user_obj['passwordHistory'] = user_obj['passwordHistory'][:5]
            user_obj['passwordChangedDate'] = dt.now().isoformat()
            user_obj['failedAttempts'] = 0
            user_obj['lockoutUntil'] = None
            save_users()

            template = 'Ar_Sa/ResetPassword.aspx' if is_arabic else 'ResetPassword.aspx'
            html = parse_aspx(os.path.join(BASE_DIR, template), self.path, reset_done=True)
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            encoded = html.encode('utf-8')
            self.send_header('Content-Length', str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)
            return

        # Login POST
        if page in ['login', 'login.aspx']:
            email = form.get('TxtEmail', '').strip().lower()
            password = form.get('TxtPassword', '')
            remember_me = form.get('ChkRememberMe') in ['true', 'on']

            error = None
            if not email or not password:
                error = 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' if is_arabic else 'Please enter both your email address and password.'
            elif not validate_email_address(email):
                error = 'يرجى إدخال بريد إلكتروني صالح.' if is_arabic else 'Please enter a valid email address.'
            elif any(c in password for c in '\0') or len(password) > 256:
                error = 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' if is_arabic else 'Incorrect email or password.'
            else:
                user = DEV_USERS.get(email)
                if user and user.get('passwordHash'):
                    lockout_until = user.get('lockoutUntil')
                    now_ts = int(dt.now().timestamp() * 1000)
                    if lockout_until and now_ts < lockout_until:
                        rem = int((lockout_until - now_ts) / 60000) + 1
                        error = f'الحساب مغلق مؤقتاً لحمايته بسبب تكرار المحاولات الخاطئة. يرجى الانتظار لمدة {rem} دقيقة.' if is_arabic else f'Account is temporarily locked due to multiple failed login attempts. Please try again in {rem} minute(s).'
                    elif not verify_password(password, user['passwordHash']):
                        failed = user.get('failedAttempts', 0) + 1
                        user['failedAttempts'] = failed
                        if failed >= 5:
                            user['lockoutUntil'] = now_ts + 15 * 60 * 1000
                            error = 'تم قفل الحساب لمدة 15 دقيقة بعد 5 محاولات تسجيل دخول غير صحيحة.' if is_arabic else 'Account locked for 15 minutes due to 5 consecutive failed login attempts.'
                        else:
                            left = 5 - failed
                            error = f'البريد الإلكتروني أو كلمة المرور غير صحيحة. يتبقى لديك {left} محاولات قبل قفل الحساب.' if is_arabic else f'Incorrect email or password. You have {left} attempt(s) remaining before account lockout.'
                        save_users()
                    else:
                        user['failedAttempts'] = 0
                        user['lockoutUntil'] = None
                        user['lastLogin'] = dt.now().isoformat()
                        save_users()
                else:
                    verify_password(password, DUMMY_HASH)
                    error = 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' if is_arabic else 'Incorrect email or password.'

            if error:
                template = 'Ar_Sa/Login.aspx' if is_arabic else 'Login.aspx'
                html = parse_aspx(os.path.join(BASE_DIR, template), self.path, error_alert=error, form_data=form)
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                encoded = html.encode('utf-8')
                self.send_header('Content-Length', str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

            query_params = parse_qs(parsed.query)
            ret_url = query_params.get('ReturnUrl', [''])[0] or query_params.get('returnUrl', [''])[0] or form.get('ReturnUrl', '') or form.get('returnUrl', '')
            default_target = '/Ar_Sa/Profile' if is_arabic else '/Profile'
            redirect_target = get_safe_return_url(ret_url, default_target)

            self.send_response(302)
            self.send_header('Set-Cookie', build_session_cookie_header(self, email, remember_me))
            self.send_header('Location', redirect_target)
            self.end_headers()
            return

        # Profile POST
        if page in ['profile', 'profile.aspx']:
            if not current_user:
                self.send_response(302)
                self.send_header('Location', '/Ar_Sa/Login' if is_arabic else '/Login')
                self.end_headers()
                return

            template = 'Ar_Sa/Profile.aspx' if is_arabic else 'Profile.aspx'

            if 'BtnPudateProfile' in form or 'TxtEditFullName' in form or 'TxtEditOrg' in form:
                is_ajax = self.headers.get('X-Requested-With') == 'XMLHttpRequest' or 'application/json' in self.headers.get('Accept', '')

                raw_name = form.get('TxtEditFullName', '').strip()
                raw_mobile = form.get('TxtEditMobile', '').strip()
                raw_org = form.get('TxtEditOrg', '').strip()
                raw_job = form.get('TxtEditJobTitle', '').strip()
                raw_specialty = form.get('TxtEditSpecialty', '').strip()
                raw_linkedin = form.get('TxtEditLinkedIn', '').strip()

                if not raw_name or len(raw_name) < 2:
                    err_msg = 'يرجى إدخال اسم كامل صحيح (حرفين على الأقل).' if is_arabic else 'Please enter a valid full name (at least 2 characters).'
                    if is_ajax:
                        self.send_response(400)
                        self.send_header('Content-Type', 'application/json; charset=utf-8')
                        res_bytes = json.dumps({'success': False, 'error': err_msg}).encode('utf-8')
                        self.send_header('Content-Length', str(len(res_bytes)))
                        self.end_headers()
                        self.wfile.write(res_bytes)
                        return
                    html = parse_aspx(os.path.join(BASE_DIR, template), self.path, user=current_user, active_tab='profile', profile_error_alert=err_msg, form_data=form)
                    self.send_response(200)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    encoded = html.encode('utf-8')
                    self.send_header('Content-Length', str(len(encoded)))
                    self.end_headers()
                    self.wfile.write(encoded)
                    return

                if not validate_letters_only(raw_name, 2, 100):
                    err_msg = 'يجب أن يحتوي الاسم الكامل على أحرف فقط (كبيرة وصغيرة).' if is_arabic else 'Full name must contain letters only (uppercase and lowercase).'
                    if is_ajax:
                        self.send_response(400)
                        self.send_header('Content-Type', 'application/json; charset=utf-8')
                        res_bytes = json.dumps({'success': False, 'error': err_msg}).encode('utf-8')
                        self.send_header('Content-Length', str(len(res_bytes)))
                        self.end_headers()
                        self.wfile.write(res_bytes)
                        return
                    html = parse_aspx(os.path.join(BASE_DIR, template), self.path, user=current_user, active_tab='profile', profile_error_alert=err_msg, form_data=form)
                    self.send_response(200)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    encoded = html.encode('utf-8')
                    self.send_header('Content-Length', str(len(encoded)))
                    self.end_headers()
                    self.wfile.write(encoded)
                    return

                if raw_org and not validate_letters_only(raw_org, 1, 150):
                    err_msg = 'يجب أن يحتوي اسم جهة العمل / المنظمة على أحرف فقط (كبيرة وصغيرة).' if is_arabic else 'Organization must contain letters only (uppercase and lowercase).'
                    if is_ajax:
                        self.send_response(400)
                        self.send_header('Content-Type', 'application/json; charset=utf-8')
                        res_bytes = json.dumps({'success': False, 'error': err_msg}).encode('utf-8')
                        self.send_header('Content-Length', str(len(res_bytes)))
                        self.end_headers()
                        self.wfile.write(res_bytes)
                        return
                    html = parse_aspx(os.path.join(BASE_DIR, template), self.path, user=current_user, active_tab='profile', profile_error_alert=err_msg, form_data=form)
                    self.send_response(200)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    encoded = html.encode('utf-8')
                    self.send_header('Content-Length', str(len(encoded)))
                    self.end_headers()
                    self.wfile.write(encoded)
                    return

                if raw_job and not validate_letters_only(raw_job, 1, 100):
                    err_msg = 'يجب أن يحتوي المسمى الوظيفي على أحرف فقط (كبيرة وصغيرة).' if is_arabic else 'Position must contain letters only (uppercase and lowercase).'
                    if is_ajax:
                        self.send_response(400)
                        self.send_header('Content-Type', 'application/json; charset=utf-8')
                        res_bytes = json.dumps({'success': False, 'error': err_msg}).encode('utf-8')
                        self.send_header('Content-Length', str(len(res_bytes)))
                        self.end_headers()
                        self.wfile.write(res_bytes)
                        return
                    html = parse_aspx(os.path.join(BASE_DIR, template), self.path, user=current_user, active_tab='profile', profile_error_alert=err_msg, form_data=form)
                    self.send_response(200)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    encoded = html.encode('utf-8')
                    self.send_header('Content-Length', str(len(encoded)))
                    self.end_headers()
                    self.wfile.write(encoded)
                    return

                if raw_specialty and not validate_letters_only(raw_specialty, 1, 100):
                    err_msg = 'يجب أن يحتوي مجال التخصص على أحرف فقط (كبيرة وصغيرة).' if is_arabic else 'Field must contain letters only (uppercase and lowercase).'
                    if is_ajax:
                        self.send_response(400)
                        self.send_header('Content-Type', 'application/json; charset=utf-8')
                        res_bytes = json.dumps({'success': False, 'error': err_msg}).encode('utf-8')
                        self.send_header('Content-Length', str(len(res_bytes)))
                        self.end_headers()
                        self.wfile.write(res_bytes)
                        return
                    html = parse_aspx(os.path.join(BASE_DIR, template), self.path, user=current_user, active_tab='profile', profile_error_alert=err_msg, form_data=form)
                    self.send_response(200)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    encoded = html.encode('utf-8')
                    self.send_header('Content-Length', str(len(encoded)))
                    self.end_headers()
                    self.wfile.write(encoded)
                    return

                is_valid_link, norm_linkedin = validate_linkedin_url(raw_linkedin)
                if not is_valid_link:
                    err_msg = 'يرجى إدخال رابط لينكد إن صالح (مثال: https://linkedin.com/in/username).' if is_arabic else 'Please enter a valid LinkedIn URL (e.g. https://linkedin.com/in/username).'
                    if is_ajax:
                        self.send_response(400)
                        self.send_header('Content-Type', 'application/json; charset=utf-8')
                        res_bytes = json.dumps({'success': False, 'error': err_msg}).encode('utf-8')
                        self.send_header('Content-Length', str(len(res_bytes)))
                        self.end_headers()
                        self.wfile.write(res_bytes)
                        return
                    html = parse_aspx(os.path.join(BASE_DIR, template), self.path, user=current_user, active_tab='profile', profile_error_alert=err_msg, form_data=form)
                    self.send_response(200)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    encoded = html.encode('utf-8')
                    self.send_header('Content-Length', str(len(encoded)))
                    self.end_headers()
                    self.wfile.write(encoded)
                    return

                # Normalize Arabic Indic digits in mobile
                mobile = raw_mobile[:25]
                if mobile:
                    clean_mobile = ""
                    for ch in mobile:
                        if '\u0660' <= ch <= '\u0669':
                            clean_mobile += str(ord(ch) - ord('\u0660'))
                        elif '\u06F0' <= ch <= '\u06F9':
                            clean_mobile += str(ord(ch) - ord('\u06F0'))
                        elif ch in '0123456789+ -()':
                            clean_mobile += ch
                    mobile = clean_mobile.strip()

                name = sanitize_letters_only(raw_name, 100)
                org = sanitize_letters_only(raw_org, 150)
                job_title = sanitize_letters_only(raw_job, 100)
                specialty = sanitize_letters_only(raw_specialty, 100)
                linkedin = norm_linkedin

                current_user['fullName'] = name
                current_user['mobile'] = mobile
                current_user['organization'] = org
                current_user['jobTitle'] = job_title
                current_user['specialty'] = specialty
                current_user['linkedIn'] = linkedin
                DEV_USERS[current_user['email'].lower()] = current_user
                DEV_USERS[current_user['email']] = current_user
                save_users()

                msg = 'تم حفظ التعديلات بنجاح!' if is_arabic else 'Your profile changes have been saved successfully!'
                if is_ajax:
                    self.send_response(200)
                    self.send_header('Content-Type', 'application/json; charset=utf-8')
                    res_bytes = json.dumps({'success': True, 'message': msg, 'user': current_user}).encode('utf-8')
                    self.send_header('Content-Length', str(len(res_bytes)))
                    self.end_headers()
                    self.wfile.write(res_bytes)
                    return

                html = parse_aspx(os.path.join(BASE_DIR, template), self.path, user=current_user, active_tab='profile', profile_success_alert=msg)
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                encoded = html.encode('utf-8')
                self.send_header('Content-Length', str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

            if 'BtnUpdate' in form or 'TxtPass' in form:
                cur_pass = form.get('TxtPassCurrent', '')
                new_pass = form.get('TxtPass', '')
                new_pass_re = form.get('TxtPassRe', '')

                errors = []
                if not cur_pass:
                    errors.append('يرجى إدخال كلمة المرور الحالية.' if is_arabic else 'Please enter your current password.')
                elif current_user.get('passwordHash') and not verify_password(cur_pass, current_user['passwordHash']):
                    errors.append('كلمة المرور الحالية غير صحيحة.' if is_arabic else 'Your current password is incorrect.')

                if is_password_in_history(new_pass, current_user.get('passwordHistory', [])):
                    errors.append('لا يمكن إعادة استخدام أي من كلمات المرور الـ 3 الأخيرة الخاصة بك.' if is_arabic else 'You cannot reuse any of your last 3 passwords.')

                str_errors = validate_password_strength(new_pass, current_user.get('email'), current_user.get('fullName'), is_arabic)
                errors.extend(str_errors)

                if new_pass and new_pass != new_pass_re:
                    errors.append('كلمتا المرور غير متطابقتين.' if is_arabic else 'The passwords do not match.')

                if errors:
                    html = parse_aspx(os.path.join(BASE_DIR, template), self.path, user=current_user, active_tab='password', password_error_alert=render_error_list(errors))
                    self.send_response(200)
                    self.send_header('Content-Type', 'text/html; charset=utf-8')
                    encoded = html.encode('utf-8')
                    self.send_header('Content-Length', str(len(encoded)))
                    self.end_headers()
                    self.wfile.write(encoded)
                    return

                # Update password hash and history
                new_hash = hash_password(new_pass)
                current_user['passwordHash'] = new_hash
                if 'passwordHistory' not in current_user or not isinstance(current_user['passwordHistory'], list):
                    current_user['passwordHistory'] = []
                current_user['passwordHistory'].insert(0, new_hash)
                current_user['passwordHistory'] = current_user['passwordHistory'][:5]
                current_user['passwordChangedDate'] = dt.now().isoformat()
                DEV_USERS[current_user['email']] = current_user
                save_users()

                msg = 'تم تغيير كلمة المرور بنجاح!' if is_arabic else 'Your password has been changed successfully!'
                html = parse_aspx(os.path.join(BASE_DIR, template), self.path, user=current_user, active_tab='password', password_success_alert=msg)
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                encoded = html.encode('utf-8')
                self.send_header('Content-Length', str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

        # Fallback to GET
        self.do_GET()

    def do_GET(self):
        try:
            self._handle_get()
        except Exception as e:
            import traceback
            traceback.print_exc()
            try:
                self.send_response(500)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                err_html = f"<h3>500 Internal Server Error</h3><pre>{html_lib.escape(traceback.format_exc())}</pre>".encode('utf-8')
                self.send_header('Content-Length', str(len(err_html)))
                self.end_headers()
                self.wfile.write(err_html)
            except Exception:
                pass

    def _handle_get(self):
        parsed = urlparse(self.path)
        path = parsed.path.strip('/')
        if self._auth_removed(path):
            return

        # Handle Chatbot FAQ API
        if path.lower() == 'api/chat/faqs':
            faqs_path = os.path.join(BASE_DIR, 'Content/data/faqs.json')
            if os.path.exists(faqs_path):
                with open(faqs_path, 'r', encoding='utf-8') as f:
                    content = f.read().encode('utf-8')
            else:
                content = b'[]'
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(content)))
            self.end_headers()
            self.wfile.write(content)
            return

        # Handle Interactive Map Status API (Sponsor & Research Booths)
        if path.lower() == 'api/map/status':
            query_params = parse_qs(parsed.query)
            is_ar = query_params.get('lang', [''])[0].lower() == 'ar' or '/ar_sa' in self.path.lower()
            current_user = self.get_current_user()
            user_email = current_user['email'] if current_user else ''
            status_list = get_map_status(user_email, is_arabic=is_ar)
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            res_data = json.dumps(status_list, ensure_ascii=False).encode('utf-8')
            self.send_header('Content-Length', str(len(res_data)))
            self.end_headers()
            self.wfile.write(res_data)
            return

        # Handle Logout
        if 'logout=1' in parsed.query:
            is_arabic = path.lower().startswith('ar_sa')
            self.send_response(302)
            self.send_header('Set-Cookie', build_clear_session_cookie_header(self))
            self.send_header('Location', '/Ar_Sa/Login' if is_arabic else '/Login')
            self.end_headers()
            return

        # Normalize paths
        is_arabic = path.lower().startswith('ar_sa')
        subpath = path[5:].strip('/') if is_arabic else path

        # Check if requesting static assets (including relative to Ar_Sa)
        static_path = path
        if static_path.lower().startswith('ar_sa/content/'):
            static_path = static_path[6:]
        elif static_path.lower().startswith('ar_sa/scripts/'):
            static_path = static_path[6:]

        if static_path.startswith('Content/') or static_path.startswith('Scripts/') or any(static_path.lower().endswith(ext) for ext in ['.css', '.js', '.png', '.jpg', '.jpeg', '.svg', '.woff', '.woff2', '.ttf', '.ico', '.mp4', '.pdf']):
            self.path = '/' + static_path
            return super().do_GET()

        current_user = self.get_current_user()

        # Route matching to ASPX files
        if is_arabic:
            if not subpath or subpath.lower() in ['default', 'default.aspx', 'home', '~', '~/']:
                aspx_file = 'Ar_Sa/Default.aspx'
            elif subpath.lower() in ['publication', 'publication.aspx']:
                aspx_file = 'Ar_Sa/Publication.aspx'
            elif subpath.lower() in ['schedules', 'schedules.aspx']:
                aspx_file = 'Ar_Sa/Schedules.aspx'
            elif subpath.lower() in ['ceremony', 'ceremony.aspx']:
                aspx_file = 'Ar_Sa/Ceremony.aspx'
            elif subpath.lower() in ['judges', 'judges.aspx', 'speakers', 'speakers.aspx']:
                aspx_file = 'Ar_Sa/Speakers.aspx'
            elif subpath.lower() in ['sponsors', 'sponsors.aspx']:
                aspx_file = 'Ar_Sa/Sponsors.aspx'
            elif subpath.lower() in ['contactus', 'contactus.aspx']:
                aspx_file = 'Ar_Sa/ContactUs.aspx'
            elif subpath.lower() in ['login', 'login.aspx']:
                if current_user:
                    self.send_response(302)
                    self.send_header('Location', '/Ar_Sa/Profile')
                    self.end_headers()
                    return
                aspx_file = 'Ar_Sa/Login.aspx'
            elif subpath.lower() in ['register', 'register.aspx']:
                if current_user:
                    self.send_response(302)
                    self.send_header('Location', '/Ar_Sa/Profile')
                    self.end_headers()
                    return
                aspx_file = 'Ar_Sa/Register.aspx'
            elif subpath.lower() in ['profile', 'profile.aspx']:
                if not current_user:
                    self.send_response(302)
                    self.send_header('Location', '/Ar_Sa/Login')
                    self.end_headers()
                    return
                aspx_file = 'Ar_Sa/Profile.aspx'
            elif subpath.lower() in ['dashboard', 'dashboard.aspx']:
                aspx_file = 'Ar_Sa/Dashboard.aspx'
            else:
                target = os.path.join(BASE_DIR, 'Ar_Sa', subpath + '.aspx')
                aspx_file = f'Ar_Sa/{subpath}.aspx' if os.path.exists(target) else None
        else:
            if not path or path.lower() in ['default', 'default.aspx', 'home', '~', '~/']:
                aspx_file = 'Default.aspx'
            elif path.lower() in ['publication', 'publication.aspx']:
                aspx_file = 'Publication.aspx'
            elif path.lower() in ['schedules', 'schedules.aspx']:
                aspx_file = 'Schedules.aspx'
            elif path.lower() in ['ceremony', 'ceremony.aspx']:
                aspx_file = 'Ceremony.aspx'
            elif path.lower() in ['judges', 'judges.aspx', 'speakers', 'speakers.aspx']:
                aspx_file = 'Speakers.aspx'
            elif path.lower() in ['sponsors', 'sponsors.aspx']:
                aspx_file = 'Sponsors.aspx'
            elif path.lower() in ['contactus', 'contactus.aspx']:
                aspx_file = 'ContactUs.aspx'
            elif path.lower() in ['login', 'login.aspx']:
                if current_user:
                    self.send_response(302)
                    self.send_header('Location', '/Profile')
                    self.end_headers()
                    return
                aspx_file = 'Login.aspx'
            elif path.lower() in ['register', 'register.aspx']:
                if current_user:
                    self.send_response(302)
                    self.send_header('Location', '/Profile')
                    self.end_headers()
                    return
                aspx_file = 'Register.aspx'
            elif path.lower() in ['profile', 'profile.aspx']:
                if not current_user:
                    self.send_response(302)
                    self.send_header('Location', '/Login')
                    self.end_headers()
                    return
                aspx_file = 'Profile.aspx'
            elif path.lower() in ['dashboard', 'dashboard.aspx']:
                aspx_file = 'Dashboard.aspx'
            else:
                target = os.path.join(BASE_DIR, path + '.aspx')
                aspx_file = f'{path}.aspx' if os.path.exists(target) else None

        if aspx_file:
            full_path = os.path.join(BASE_DIR, aspx_file)
            inv_tok = False
            if 'resetpassword' in aspx_file.lower():
                query_params = parse_qs(parsed.query)
                tok = query_params.get('token', [''])[0]
                token_info = RESET_TOKENS.get(tok)
                if not token_info or token_info.get('used') or token_info.get('expires', 0) < dt.now().timestamp():
                    inv_tok = True

            html = parse_aspx(full_path, parsed.path, user=current_user, invalid_token=inv_tok)
            if html:
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                encoded = html.encode('utf-8')
                self.send_header('Content-Length', str(len(encoded)))
                self.end_headers()
                self.wfile.write(encoded)
                return

        # Fallback to standard file handler
        return super().do_GET()

    def end_headers(self):
        # Enable CORS and caching headers for local testing
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()


def https_files():
    """This PC's own development certificate, if it has one. It is never in git (see SECRETS.md)."""
    cert_file = os.path.join(BASE_DIR, '.certs', 'cert.pem')
    key_file = os.path.join(BASE_DIR, '.certs', 'key.pem')
    return (cert_file, key_file) if os.path.exists(cert_file) and os.path.exists(key_file) else None


def run_https(port=7198):
    cert_file, key_file = https_files()
    
    server_address = ('0.0.0.0', port)
    httpd = HTTPServer(server_address, SairhRequestHandler)
    httpd.is_ssl = True
    
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(certfile=cert_file, keyfile=key_file)
    httpd.socket = context.wrap_socket(httpd.socket, server_side=True)
    
    print(f"[*] SAIRH HTTPS Server active on https://localhost:{port}")
    httpd.serve_forever()


def run_http(port=52541):
    server_address = ('0.0.0.0', port)
    httpd = HTTPServer(server_address, SairhRequestHandler)
    print(f"[*] SAIRH HTTP Server active on http://localhost:{port}")
    httpd.serve_forever()


if __name__ == '__main__':
    https_port = 7198
    http_port = 52541

    print("==========================================================")
    print("  SAIRH - Saudi AI in Radiology Platform Local Server    ")
    print(f"  HTTPS: https://localhost:{https_port}")
    print(f"  HTTP:  http://localhost:{http_port}")
    print("==========================================================")

    if https_files():
        # Start HTTP server in a background thread
        http_thread = threading.Thread(target=run_http, args=(http_port,), daemon=True)
        http_thread.start()

        # Start HTTPS server on main thread
        run_https(https_port)
    else:
        print("[*] No .certs/cert.pem and key.pem on this PC, so HTTPS is off (see SECRETS.md to make your own). HTTP only.")
        run_http(http_port)
