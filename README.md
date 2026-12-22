<div align="center">

# Aqari · عقاري

**A bilingual real-estate marketplace and broker CRM for Saudi Arabia and the UAE: map search, REGA-licence checks and WhatsApp-first leads.**

منصة عقارية للبيع والإيجار في السعودية والإمارات: بحث على الخريطة، وتحقق من رخص الهيئة العامة للعقار، وإدارة طلبات العملاء للوسطاء.

[![CI](https://github.com/AnasAbuNahel/Aqari/actions/workflows/ci.yml/badge.svg)](https://github.com/AnasAbuNahel/Aqari/actions/workflows/ci.yml)
![Django](https://img.shields.io/badge/Django-5.1-1b2340) ![React](https://img.shields.io/badge/React-18-1b2340) ![TypeScript](https://img.shields.io/badge/TypeScript-5.6-1b2340) ![Leaflet](https://img.shields.io/badge/Leaflet-1.9-1b2340) ![Tests](https://img.shields.io/badge/tests-27-c8553d)

<img src="docs/screenshots/home-ar.webp" alt="Aqari home page in Arabic" width="860" />

</div>

## Why this project

Property portals are some of the busiest products in the Gulf, and in Saudi Arabia they are regulated: every ad needs a REGA advertising licence and every broker a FAL licence. Buyers expect Arabic first, prices per m², a map, and a WhatsApp button rather than a contact form. Aqari covers the whole flow: a broker lists a property, staff review it, buyers search and send inquiries, and the broker works each lead through a pipeline.

## Features

| | |
|---|---|
| **Map and list search** | Filter by purpose, city, district, type, price, bedrooms, area, amenities and furnished. The map shows price pins and re-queries by bounding box as you pan. Results paginate and the URL keeps every filter, so searches can be shared. |
| **Listing pages that convert** | Photo gallery, key facts, amenities, location map, price per m², a mortgage calculator (Saudi 10% minimum down payment), one-tap **Call** and **WhatsApp** with a prefilled message, and similar listings. |
| **Compliance built in** | Brokers must give a 10-digit FAL licence. Saudi listings can't be submitted without a REGA ad licence number, and both licences show on the listing. Only staff can grant the *verified broker* badge. |
| **Moderation workflow** | Draft → in review → live → sold/rented. Staff approve or reject with a reason. Editing a live listing sends it back for review, so content can't be swapped after approval. |
| **Broker CRM** | Inquiries land in a six-stage pipeline (new → won/lost) with notes, a WhatsApp reply button and a dashboard of views, new leads this week, win rate and top listings. |
| **Safe photo uploads** | JPEG/PNG/WebP only, checked by decoding the image rather than trusting the extension, with a decompression-bomb guard, re-encoding to WebP at most 2000 px, and **EXIF/GPS metadata removed** so photos don't leak a home's location. 12 photos per listing, uploads serialised with a row lock. |
| **Spam-resistant inquiries** | Rate-limited per visitor (5/min), with a honeypot field and server-side phone validation. Behind nginx only the proxy's own `X-Forwarded-For` is trusted, so a forged header can't dodge the limit (tested). |
| **Market index** | Average asking price per m² by city from live listings, with land excluded. |
| **Arabic & English, light & dark** | Full RTL/LTR switch with the Readex Pro font, bilingual titles and descriptions, SAR and AED formatting. |

## Screenshots

| Map search | Listing page |
|---|---|
| <img src="docs/screenshots/search-map-ar.webp" alt="Map search with price pins" /> | <img src="docs/screenshots/listing-ar.webp" alt="Listing page in Arabic" /> |
| **Broker dashboard (English, dark)** | **Listing editor with photo upload** |
| <img src="docs/screenshots/broker-dashboard-en-dark.webp" alt="Broker dashboard" /> | <img src="docs/screenshots/listing-editor-en-dark.webp" alt="Listing editor" /> |
| **Moderation queue** | **Mobile** |
| <img src="docs/screenshots/moderation-en-dark.webp" alt="Moderation queue" /> | <img src="docs/screenshots/mobile-ar.webp" alt="Mobile screens" /> |

Demo photos are illustrations drawn by the seed script (`artwork.py`), so the repository holds no third-party images.

## Architecture

```
frontend/  React 18 + TypeScript + Vite + Tailwind 4 + React Query + Leaflet (OpenStreetMap)
backend/   Django 5.1 + DRF + django-filter, JWT in httpOnly cookies, PostgreSQL, Pillow
  apps/listings/
    models.py    City, District, AgentProfile, Listing, ListingImage, Favorite, Inquiry, LeadNote
    filters.py   price/area/beds ranges, multi-type, amenity, bounding box
    images.py    upload validation, EXIF stripping, WebP re-encode
    views.py     public search, favourites, inquiries, broker area, moderation, market index
docker-compose   Postgres + gunicorn + nginx (SPA, /api proxy, /media served from a shared volume)
```

**Security:** httpOnly JWT cookies with CSRF double-submit; brokers only ever see their own listings and leads (tested: another broker gets 404); lead contact details are read-only; staff-only moderation; uploads validated by decoding; `?next=` redirects limited to same-site paths; strict CSP that allows only OpenStreetMap tiles and Google Fonts; `nosniff`, `X-Frame-Options: DENY`; non-root containers. View counts are de-duplicated with a hash of the visitor, so raw IPs are never stored.

## Run it

```bash
docker compose up --build
```

Open http://localhost:8080. The sign-in page has one-click demo accounts, all with the password `DemoPass123!`:

| Account | Email | What to try |
|---|---|---|
| Buyer | `buyer@aqari.dev` | Search, save favourites, send inquiries |
| Broker | `agent@aqari.dev` | Dashboard, leads pipeline, create a listing and upload photos |
| Moderator | `admin@aqari.dev` | Approve or reject listings in review |

The seed creates 6 cities and 21 districts across Saudi Arabia and the UAE, 3 brokers, 54 listings with photos and a set of leads. Set `SEED_DEMO=0` to start empty.

<details>
<summary>Local development</summary>

```bash
cd backend && python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env            # then point DATABASE_URL at your Postgres or sqlite:///db.sqlite3
python manage.py migrate && python manage.py seed_demo
python manage.py runserver

cd ../frontend && npm ci && npm run dev   # http://localhost:5181
```

API docs: http://localhost:8000/api/docs/
</details>

## Tests

```bash
cd backend && pytest          # 21 tests: search filters, visibility, moderation, ownership, uploads, throttling
cd frontend && npm test       # price formatting, map-pin prices, mortgage maths, Arabic/English key parity
```

CI runs lint, a migrations check, the backend suite on PostgreSQL 16, the frontend build and the Docker build on every push.

## Scope note

Aqari checks the *format* of FAL and REGA ad licence numbers and shows them to buyers. Checking them against REGA's registry needs an official integration and credentials, so moderators confirm licences by hand. Map tiles come from the public OpenStreetMap servers, which are fine for a demo; production traffic should use a tile provider or a self-hosted tile server. Aqari is a portfolio project.

---

<div dir="rtl">

## بالعربية

**عقاري** منصة عقارية متكاملة للسوق السعودي والإماراتي:

- بحث بالفلاتر وعلى الخريطة (السعر، الحي، النوع، الغرف، المساحة، المزايا) مع روابط بحث قابلة للمشاركة.
- صفحة عقار فيها معرض صور، وسعر المتر، وحاسبة تمويل عقاري، وأزرار اتصال وواتساب برسالة جاهزة.
- رخصة فال للوسيط ورخصة الإعلان العقاري إلزاميتان للعقارات داخل السعودية، وتظهران في الإعلان.
- مراجعة الإعلانات قبل النشر، وأي تعديل على إعلان منشور يعيده للمراجعة.
- لوحة للوسيط فيها العملاء المحتملون بمراحلهم، والملاحظات، والمشاهدات، ونسبة الإغلاق.
- رفع صور آمن يحذف بيانات الموقع (GPS) من الصور ويحوّلها إلى WebP.
- حماية طلبات التواصل من الرسائل المزعجة، وواجهة عربية وإنجليزية مع الوضعين الليلي والنهاري.

</div>

---

Built by **Anas Abu Nahel**, Full-Stack Developer (React · Django · Flask) · [Portfolio](https://anasabunahel.github.io/portfolio/) · [LinkedIn](https://www.linkedin.com/in/anas-abu-nahel-000188216) · [WhatsApp](https://wa.me/972566838121)
