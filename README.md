# VicCraft Studio — Premium Interior Design Website

Full-stack website for **VicCraft Studio**, an interior design brand. It includes the public site, a client inquiry and quotation system, a video showcase and an admin dashboard.

**Frontend:** React 18 (Vite), Tailwind CSS, React Router, Framer Motion
**Backend:** Node.js, Express, MongoDB (Mongoose)
**Media:** Cloudinary for images and videos, or local disk as a fallback
**Email:** any SMTP provider

---

## Design system

| Token | Value | Use |
|---|---|---|
| Primary black | `#080808` | page background |
| Secondary black | `#111111` | alternate sections, panels |
| Card | `#181818` | image placeholders, cards |
| Brand blue | `#006994` | CTAs, active nav, selected filters, the logo mark |
| Light blue | `#087FAF` | hover, small labels, icons |
| Text | `#FFFFFF` / `#B5B5B5` | primary / secondary |
| Border | `#292929` | lines and dividers |

Typography: **Manrope** for headings (700–800) and **Inter** for body text (400–450). Sizes scale fluidly. The hero is 40→80px, section headings 31→52px, project titles 21→30px and body text 16→19px. All sizes live in `client/tailwind.config.js` (`text-hero`, `text-h2`, `text-h3`, `text-sub`, `text-body`) and in the type roles in `client/src/index.css` (`.t-hero`, `.t-h2`, `.t-h3`…).

## Structure

```
viccraft/
├── server/src
│   ├── index.js              Express app, security, routes
│   ├── seed.js               admin, categories + filters, 14 services, settings, 18 SAMPLE projects, 6 SAMPLE video entries
│   ├── models/index.js       Admin, Category, Project, Video, Service, Inquiry, Quotation, ContactMessage, Settings
│   ├── middleware/           JWT auth, image/PDF/video upload checks, rate limits, spam check, errors
│   ├── routes/               auth, projects, videos, catalog (categories, services), inquiries, quotations,
│   │                         misc (contact, settings, uploads, stats)
│   └── utils/                sanitising, IDs, Cloudinary/local storage, mailer
└── client/src
    ├── components/           Layout (nav, footer, WhatsApp), ui, ProjectCard + ProjectMosaic,
    │                         ServiceCard, Media (video player, YouTube, VideoCard, BeforeAfter), Lightbox
    ├── pages/                Home, Projects, ProjectDetail, Videos (list + detail), InfoPages (Services, About, Pricing),
    │                         StartProject (7-step inquiry), Contact, QuoteView
    └── admin/                Login + layout, Overview, Projects, Videos, Inquiries, Quotations, Settings (+ messages)
```

## Run locally

```bash
cd server
cp .env.example .env     # set MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run seed             # sample content, safe to re-run
npm run dev              # API on http://localhost:5000

cd ../client
npm install
npm run dev              # site on http://localhost:5173, dashboard at /admin
```

## What's included

- **Homepage:** full-screen hero, studio intro and featured projects in a magazine layout. The layout mixes one large card with two medium ones, full-width editorial features, two-column pairs and three-column grids. It has 9 filters, a "View All Projects" button, the top interior services, a video section, testimonials (only real ones are shown) and a closing CTA.
- **Projects:** a filter bar that stays on screen while scrolling, plus the same mosaic layout. Filters come from categories, and one category can appear under several filters (for example, Living Room also appears under Residential). You set this in Settings → Categories.
- **Project page:** cover image, location, category, year and area. It also covers overview, concept, client requirements, approach, materials, furniture, colour-palette swatches, a gallery, a before/after slider, videos (uploaded MP4 files or YouTube), plans and 3D views, related projects, previous/next links and full-screen viewing.
- **Videos:** 5 categories, a video page for each video and a custom MP4 player (play, seek, mute, full screen). It loads nothing until the visitor presses play. YouTube uses a privacy-enhanced embed that only loads after a click.
- **Services:** 14 services. Interior services come first as large alternating rows. Exterior, plans and drawings come after as cards. Each service has an image, a description, key deliverables and a Request a Quote button.
- **About:** headline, the 20-year experience figure, introduction, philosophy, approach, expertise, methodology and capabilities. The team section only appears once you add team members.
- **Pricing:** "Every Space Is Unique. So Is Its Pricing." Each service has a status: Custom Pricing, Negotiable or Request a Quote. Starting prices and ranges are optional and stay hidden unless you choose to show them. The page also explains what affects the price.
- **Inquiry form:** 7 steps covering contact details, the project (type, property type, size, location, rooms, style), services, budget ("Not Decided Yet" included), timeline, file uploads and a description. On submit it creates an inquiry ID like `INQ-20261219-7F3K2`, saves the inquiry, emails the admin and the client, and shows a success screen with WhatsApp and call buttons.
- **Quotations:** built from an inquiry, with line items, discount, tax, a negotiable flag, timeline and terms. They are emailed to the client, who accepts or declines through a private link.
- **Admin:** stats (projects, featured, videos, inquiries, pending, quotes sent, accepted) and project management (images, MP4 or YouTube videos, palette, featured, published, order). It also covers the video library, inquiries (files, status, notes, WhatsApp and email buttons), quotations, messages, services, categories, team, testimonials, pricing, contact details, social links, logo and experience.
- **Security:** bcrypt password hashes, httpOnly JWT cookie, protected routes, helmet, rate limits, honeypot spam check, sanitised input and file signature checks. Clients' uploaded files are kept private.

## Sample content and launch checklist

- The 18 projects and 6 video entries are **samples** and show a "Sample" badge. Their photos are free Unsplash placeholders and are **not VicCraft Studio's work**. Replace them with real projects, or delete them, before launch.
- The sample video entries have no video attached. Open each one in Dashboard → Videos and upload an MP4 or paste a YouTube link.
- Fill in Settings → Contact (phone, WhatsApp in `919876543210` format, email, location and social links). WhatsApp buttons stay hidden until a number is set.
- Rewrite the About text in your own words. No awards, certifications, client names or statistics are included, so add only real ones.
- Use Cloudinary in production. Local disk storage is usually wiped on redeploy.

## Deploy

### Render + MongoDB Atlas

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/rajchangeworld/VicCraftStudio)

1. Create a free cluster on MongoDB Atlas, add a database user, and allow access from `0.0.0.0/0` under Network Access.
2. Click the button and enter `MONGODB_URI` (include the database name, e.g. `...mongodb.net/viccraft`), `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD`.
3. The first deploy adds the admin account and sample content. Later deploys leave the database alone.

Render's free disk is wiped on restart, so add the `CLOUDINARY_*` variables before uploading photos. Add the `SMTP_*` variables to send emails.

### Static preview on GitHub Pages

GitHub Pages cannot run the API, so this shows the public pages from a data snapshot. Forms and the dashboard are turned off. With the API running:

```bash
cd client && API_URL=http://localhost:5000 npm run build:pages
```

Publish the contents of `client/dist-pages` to the `gh-pages` branch. Rebuild and publish again after changing content.

### Your own server

On a single server:

```bash
cd client && npm run build
cd ../server && NODE_ENV=production npm start
```

You can also host the frontend on Vercel or Netlify (set `VITE_API_URL` and add a SPA rewrite) and the API on Render or Railway.
