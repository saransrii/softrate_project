# Softrate Technology Blog (MERN Stack)

A full-stack corporate technology blog platform inspired by Zoho Blog, built with **MongoDB, Express.js, React.js, and Node.js**, featuring JWT authentication, scheduled post publishing, an editorial CMS dashboard, and technical SEO tooling.

## Project Structure

```text
softrate/
├── client/          # React + Vite SPA (Public Blog + Admin CMS)
├── server/          # Node.js + Express REST API + Mongoose + Cron Scheduler
└── package.json     # Root convenience scripts
```

## Features Implemented

- **Homepage:** Corporate header with logo & categories dropdown, Hero Featured Articles split layout, Category filter strip, Latest Articles grid, Trending Articles ranked sidebar, inline Search, and corporate Footer.
- **Blog Listing & Category Pages:** Published article grid, category filtering, tag filtering, debounced keyword search, sorting (`Latest` / `Most Popular`), and numbered pagination.
- **Blog Detail Page:** Reading progress bar, auto-generated sticky Table of Contents (H2/H3 scroll-spy), estimated reading time, featured image, social sharing (LinkedIn, X, Facebook, Copy Link), author bio box, Previous/Next article navigation, and Related Articles.
- **Admin Dashboard (`/admin`):** Secure JWT authentication (`HttpOnly` refresh cookie + Bearer access token), create/edit/delete posts, save drafts, publish immediately, schedule future posts (auto-published via `node-cron`), featured article toggle, image upload (`/api/v1/admin/media/upload`), category/tag/author CRUD, and SEO title/meta description with live SERP preview.
- **7 Pre-Seeded Categories:** Software Development, Artificial Intelligence & Machine Learning, Web and Mobile App Development, Technology & Innovation, Cybersecurity, Cloud Computing, and Industry Insights.
- **SEO & Analytics:** SEO-friendly slugs, dynamic `/sitemap.xml`, `/robots.txt`, Open Graph tags (with server-side HTML injection on `/blog/:slug`), `BlogPosting` JSON-LD schema markup, and Google Analytics 4 SPA route tracking (`VITE_GA_MEASUREMENT_ID`).

## Quick Start

1. **Ensure MongoDB is running** on `mongodb://127.0.0.1:27017` (or set `MONGODB_URI` in `server/.env`).
2. **Install dependencies:**
   - Backend: `cd server && npm install`
   - Frontend: `cd client && npm install`
3. **Seed initial admin, 7 categories, authors, tags, and sample posts:**
   ```bash
   npm run seed
   ```
4. **Run in development (two terminals):**
   - Backend API (`:5000`): `cd server && npm run dev`
   - Frontend Vite (`:5173`): `cd client && npm run dev`
5. **Or build & serve unified production app from Express (`:5000`):**
   ```bash
   npm run build
   npm start
   ```

## Default Admin Credentials (from `server/.env`)

- **URL:** `/admin/login`
- **Email:** `admin@softrate.dev`
- **Password:** `Admin@12345`

## Running Tests

With MongoDB running locally on `127.0.0.1:27017`:
```bash
npm test
```
