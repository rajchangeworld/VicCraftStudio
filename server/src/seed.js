/**
 * VicCraft Studio — database seed.
 * Creates: admin account, categories (with filters), 14 services, default settings,
 * 18 SAMPLE projects and 6 SAMPLE video entries.
 *
 *   npm run seed         -> fills empty collections only (safe to re-run)
 *   npm run seed:once    -> does nothing if an admin already exists (used on deploy)
 *   npm run seed:reset   -> deletes sample projects/videos and re-creates them
 *
 * Every sample item has isSample: true and shows a "Sample" badge on the website.
 * Sample photos are free-to-use Unsplash images (https://unsplash.com/license) used as
 * placeholders — they are not VicCraft Studio's work. Replace them from the dashboard.
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { Admin, Category, Service, Project, Video, getSettings } from './models/index.js';
import { slugify } from './utils/helpers.js';

const reset = process.argv.includes('--reset');
const once = process.argv.includes('--once');
const U = (id, w = 2000) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

/* ---------- Image pool ---------- */
const I = {
  living1: U('1600210492486-724fe5c67fb0'),
  living2: U('1618221195710-dd6b41faaea6'),
  living3: U('1600607687939-ce8a6c25118c'),
  living4: U('1586023492125-27b2c045efd7'),
  living5: U('1600566753190-17f0baa2a6c3'),
  living6: U('1583847268964-b28dc8f51f92'),
  living7: U('1615529182904-14819c35db37'),
  living8: U('1616486338812-3dadae4b4ace'),
  lounge: U('1600573472550-8090b5e0745e'),
  dining: U('1600607688969-a5bfcd646154'),
  bed1: U('1616594039964-ae9021a400a0'),
  bed2: U('1505693416388-ac5ce068fe85'),
  bed3: U('1522771739844-6a9f6d5f14af'),
  bed4: U('1631679706909-1844bbd07221'),
  kitchen1: U('1600607687644-c7171b42498b'),
  kitchen2: U('1556912173-3bb406ef7e77'),
  kitchen3: U('1556909114-f6e7ad7d3136'),
  kitchen4: U('1556911220-bff31c812dba'),
  kitchen5: U('1565538810643-b5bdb714032a'),
  bath1: U('1552321554-5fefe8c9ef14'),
  bath2: U('1584622650111-993a426fbf0a'),
  apt1: U('1560185007-cde436f6a4d0'),
  apt2: U('1617806118233-18e1de247200'),
  office1: U('1497366216548-37526070297c'),
  office2: U('1497366811353-6870744d04b2'),
  office3: U('1524758631624-e2822e304c36'),
  cafe: U('1554118811-1e0d58224f24'),
  restaurant: U('1517248135467-4c7edcad34c4'),
  restaurant2: U('1414235077428-338989a2e8c0'),
  store: U('1441986300917-64674bd600d8'),
  ext1: U('1600596542815-ffad4c1539a9'),
  ext2: U('1613490493576-7fde63acd811'),
  ext3: U('1600585154526-990dced4db0d'),
  plan: U('1503387762-592deb58ef4e'),
};

/* ---------- Categories: name -> project filters it appears under ---------- */
const CATEGORIES = [
  ['Luxury Living Room Interiors', ['living-room', 'residential']],
  ['Modern Bedroom Interiors', ['bedroom', 'residential']],
  ['Modular Kitchen Designs', ['kitchen', 'residential']],
  ['Luxury Apartment Interiors', ['residential']],
  ['Office Interior Design', ['office', 'commercial']],
  ['Commercial Interiors', ['commercial']],
  ['Exterior Architecture', ['exterior']],
  ['3D Architectural Visualization', ['3d-visualization']],
];

/* ---------- Services (interior first) ---------- */
const SERVICES = [
  ['Luxury Interior Design', 'interior', 'Complete high-end interiors with bespoke furniture, curated materials and layered lighting, managed from concept to styling.', ['Concept & mood boards', 'Bespoke furniture design', 'Material & lighting plan', 'Styling & handover'], I.living4],
  ['Residential Interior Design', 'interior', 'Homes planned around the way your family lives — storage, comfort and character in every room.', ['Space planning', 'Room-by-room design', '3D views', 'Execution drawings'], I.living5],
  ['Living Room Design', 'interior', 'Living spaces with balanced layouts, statement pieces and warm, flexible lighting for every hour of the day.', ['Furniture layout', 'Feature wall design', 'Lighting scheme'], I.living2],
  ['Bedroom Interior Design', 'interior', 'Calm, restful bedrooms with tailored wardrobes, upholstered headboards and soft, indirect light.', ['Wardrobe design', 'Headboard & bed design', 'Lighting & fabric selection'], I.bed1],
  ['Modular Kitchen Design', 'interior', 'Efficient, beautiful kitchens with smart storage, durable finishes and ergonomic work zones.', ['Kitchen layout', 'Cabinet & hardware specification', 'Countertop & finish selection'], I.kitchen1],
  ['Bathroom Interior Design', 'interior', 'Spa-like bathrooms with natural stone, concealed storage and careful waterproofing details.', ['Layout & fixture plan', 'Tile & stone selection', 'Vanity design'], I.bath1],
  ['Office Interior Design', 'interior', 'Workspaces that support focus and collaboration, with strong brand presence and good acoustics.', ['Workstation planning', 'Meeting & breakout zones', 'Brand integration'], I.office1],
  ['Commercial Interior Design', 'interior', 'Retail, hospitality and café interiors designed for experience, footfall and durability.', ['Customer journey planning', 'Fixture & counter design', 'Signage integration'], I.restaurant],
  ['Space Planning', 'interior', 'Clear, practical layouts that make the most of every square foot before any design is applied.', ['Zoning studies', 'Furniture layouts', 'Circulation plans'], I.plan],
  ['Furniture & Material Selection', 'interior', 'Guided selection of furniture, fabrics, stone, wood and finishes that fit your style and budget.', ['Material boards', 'Furniture schedule', 'Vendor coordination'], I.lounge],
  ['3D Interior Visualization', 'interior', 'Photorealistic renders and walkthroughs so you can see your space before work begins.', ['Photoreal renders', '3D walkthrough video', 'Revision rounds'], I.living3],
  ['Exterior Design', 'architecture', 'Facades and outdoor spaces designed to match the character of the interiors.', ['Facade design', 'Material palette', 'Exterior 3D views'], I.ext1],
  ['2D Floor Plans', 'architecture', 'Accurate, dimensioned floor plans for planning, approvals and execution.', ['Measured plans', 'Furniture plans', 'PDF / DWG files'], I.plan],
  ['Architectural Drawings', 'architecture', 'Sections, elevations and working drawings coordinated with the interior design.', ['Elevations', 'Sections', 'Working drawings'], I.ext3],
];

/* ---------- Sample projects ---------- */
const P = (o) => ({
  location: 'Sample location',
  overview: 'Sample project — replace this text with the real project story from your dashboard.',
  ...o,
});
function sampleProjects(c) {
  return [
    // Living rooms (4)
    P({ title: 'The Marble Lounge Residence', category: c['Luxury Living Room Interiors'], year: 2025, area: '2,800 sq.ft', featured: true, order: 1,
      shortDescription: 'A double-height living room in honed marble, walnut and soft brass light.',
      concept: 'Quiet luxury: a restrained palette where texture, not colour, creates richness.',
      requirements: 'Formal living for entertaining, a separate family lounge, display for an art collection.',
      approach: 'Layered the room with a stone base, timber middle and fabric top so the eye moves upward to the double-height ceiling.',
      materials: 'Honed Calacatta marble, smoked walnut veneer, brushed brass trims, bouclé and linen upholstery.',
      furniture: 'Custom low-slung sectional, travertine coffee table, sculptural lounge chairs.',
      palette: [{ name: 'Ivory stone', hex: '#E9E4DA' }, { name: 'Walnut', hex: '#5A3E2B' }, { name: 'Brass', hex: '#B08D57' }, { name: 'Charcoal', hex: '#2B2B2B' }],
      coverImage: { url: I.living4 },
      images: [{ url: I.living4, caption: 'Main living' }, { url: I.lounge, caption: 'Family lounge' }, { url: I.dining, caption: 'Dining' }, { url: I.living6, caption: 'Reading corner' }] }),
    P({ title: 'Warm Minimal Family Living', category: c['Luxury Living Room Interiors'], year: 2025, area: '1,900 sq.ft', featured: true, order: 2,
      shortDescription: 'Oak, lime-wash and linen for a calm family living room full of daylight.',
      concept: 'Fewer materials, more light.', approach: 'Merged living and dining into one long room with hidden storage walls.',
      materials: 'Oak flooring, lime-wash plaster, linen curtains, warm 2700K lighting.', furniture: 'Deep linen sofa, oak media unit, rattan accent chairs.',
      palette: [{ name: 'Lime white', hex: '#EEE9E0' }, { name: 'Oak', hex: '#B8916A' }, { name: 'Sage', hex: '#8C9A84' }],
      coverImage: { url: I.living2 }, images: [{ url: I.living2 }, { url: I.living5 }, { url: I.living1 }] }),
    P({ title: 'Penthouse Sky Lounge', category: c['Luxury Living Room Interiors'], year: 2024, area: '3,400 sq.ft', featured: true, order: 3,
      shortDescription: 'An evening lounge with city views, dark timber and statement lighting.',
      concept: 'A lounge designed for night: deep tones that let the skyline glow.', materials: 'Fluted dark oak, smoked glass, velvet, stone.',
      palette: [{ name: 'Ink', hex: '#1E1E1E' }, { name: 'Smoked oak', hex: '#4A3B30' }, { name: 'Velvet green', hex: '#2F4A3F' }],
      coverImage: { url: I.living1 }, images: [{ url: I.living1 }, { url: I.living7 }, { url: I.lounge }] }),
    P({ title: 'Courtyard Living Pavilion', category: c['Luxury Living Room Interiors'], year: 2024, area: '2,200 sq.ft', featured: true, order: 7,
      shortDescription: 'A living room that opens fully to a planted courtyard.',
      concept: 'Blur the line between inside and garden.', materials: 'Terrazzo, teak, cane, natural cotton.',
      coverImage: { url: I.living3 }, images: [{ url: I.living3 }, { url: I.living8 }, { url: I.dining }] }),
    // Bedrooms (3)
    P({ title: 'Serene Master Suite', category: c['Modern Bedroom Interiors'], year: 2025, area: '520 sq.ft', featured: true, order: 4,
      shortDescription: 'A hotel-like master suite with an upholstered wall and walk-in wardrobe.',
      concept: 'A bedroom that slows you down.', materials: 'Upholstered wall panels, oak veneer, wool carpet, linen.',
      furniture: 'Custom king bed, floating side tables, lounge chair by the window.',
      palette: [{ name: 'Mushroom', hex: '#A89A8B' }, { name: 'Cream', hex: '#EFE8DC' }, { name: 'Bronze', hex: '#8A6A47' }],
      coverImage: { url: I.bed1 }, images: [{ url: I.bed1 }, { url: I.bed4 }, { url: I.bath1, caption: 'En-suite' }] }),
    P({ title: 'Soft Neutral Guest Bedroom', category: c['Modern Bedroom Interiors'], year: 2024, featured: true, order: 10,
      shortDescription: 'A compact guest room with clever storage and layered textiles.',
      coverImage: { url: I.bed2 }, images: [{ url: I.bed2 }, { url: I.bed3 }] }),
    P({ title: 'Contemporary Kids Bedroom', category: c['Modern Bedroom Interiors'], year: 2024, order: 16,
      shortDescription: 'A playful, grow-with-me bedroom with study and storage built in.',
      coverImage: { url: I.bed3 }, images: [{ url: I.bed3 }, { url: I.bed2 }] }),
    // Kitchens (3)
    P({ title: 'Handleless Island Kitchen', category: c['Modular Kitchen Designs'], year: 2025, area: '320 sq.ft', featured: true, order: 5,
      shortDescription: 'A matte, handleless kitchen around a quartz waterfall island.',
      concept: 'Cook, gather and work around one generous island.', materials: 'Matte lacquer shutters, quartz, fluted glass, brushed steel.',
      palette: [{ name: 'Graphite', hex: '#3A3A3A' }, { name: 'Quartz white', hex: '#F1F0EC' }, { name: 'Oak', hex: '#B8916A' }],
      coverImage: { url: I.kitchen1 }, images: [{ url: I.kitchen1 }, { url: I.kitchen4 }, { url: I.kitchen5 }] }),
    P({ title: 'Classic White Family Kitchen', category: c['Modular Kitchen Designs'], year: 2024, featured: true, order: 11,
      shortDescription: 'Shaker-style cabinets, warm brass and plenty of storage for a busy family.',
      coverImage: { url: I.kitchen2 }, images: [{ url: I.kitchen2 }, { url: I.kitchen3 }],
      }),
    P({ title: 'Compact Parallel Kitchen', category: c['Modular Kitchen Designs'], year: 2024, order: 17,
      shortDescription: 'A small parallel kitchen that feels twice its size.',
      coverImage: { url: I.kitchen3 }, images: [{ url: I.kitchen3 }, { url: I.kitchen5 }] }),
    // Apartments (2)
    P({ title: 'Sea-View Apartment Makeover', category: c['Luxury Apartment Interiors'], year: 2025, area: '2,100 sq.ft', featured: true, order: 6,
      shortDescription: 'A full apartment renovation with a light, coastal palette.',
      concept: 'Bring the sea inside: pale woods, soft blues and open sightlines.',
      approach: 'Removed two partition walls to open the living, dining and kitchen to the view.',
      coverImage: { url: I.apt1 },
      images: [
        { url: I.apt1 }, { url: I.living5 }, { url: I.bath2, caption: 'Bathroom' },
        { url: I.apt2, type: 'before', caption: 'Before (sample image)' },
        { url: I.living5, type: 'after', caption: 'After (sample image)' },
      ] }),
    P({ title: 'Urban Loft Apartment', category: c['Luxury Apartment Interiors'], year: 2024, featured: true, order: 12,
      shortDescription: 'Industrial textures softened with warm wood and greenery.',
      coverImage: { url: I.apt2 }, images: [{ url: I.apt2 }, { url: I.living6 }] }),
    // Offices (2)
    P({ title: 'Collaborative Studio Office', category: c['Office Interior Design'], year: 2025, area: '6,500 sq.ft', featured: true, order: 8,
      shortDescription: 'An open-plan office with focus pods, a library wall and a café.',
      materials: 'Acoustic felt, oak, polished concrete, planted dividers.',
      coverImage: { url: I.office1 }, images: [{ url: I.office1 }, { url: I.office2 }, { url: I.office3 }] }),
    P({ title: 'Executive Cabin Suite', category: c['Office Interior Design'], year: 2024, order: 14,
      shortDescription: 'Private cabins and a boardroom in walnut and leather.',
      coverImage: { url: I.office3 }, images: [{ url: I.office3 }, { url: I.office2 }] }),
    // Commercial (2)
    P({ title: 'Artisan Café & Bakery', category: c['Commercial Interiors'], year: 2025, featured: true, order: 9,
      shortDescription: 'A neighbourhood café with a terrazzo counter and warm timber seating.',
      coverImage: { url: I.cafe }, images: [{ url: I.cafe }, { url: I.restaurant2 }] }),
    P({ title: 'Fine Dining Restaurant', category: c['Commercial Interiors'], year: 2024, featured: true, order: 13,
      shortDescription: 'Low light, rich textures and intimate booths for an evening restaurant.',
      coverImage: { url: I.restaurant }, images: [{ url: I.restaurant }, { url: I.restaurant2 }, { url: I.store }] }),
    // Exterior (1)
    P({ title: 'Modern Villa Exterior', category: c['Exterior Architecture'], year: 2024, order: 15,
      shortDescription: 'A clean-lined villa facade with stone, timber louvres and a pool deck.',
      coverImage: { url: I.ext2 }, images: [{ url: I.ext2 }, { url: I.ext1 }] }),
    // 3D Viz (1)
    P({ title: 'Residence Walkthrough Renders', category: c['3D Architectural Visualization'], year: 2025, featured: true, order: 18,
      shortDescription: 'A photoreal render set for a client presentation, day and dusk.',
      coverImage: { url: I.ext3 }, images: [{ url: I.ext3, type: 'render' }, { url: I.living3, type: 'render' }, { url: I.plan, type: 'floorplan' }] }),
  ];
}

const SAMPLE_VIDEOS = [
  ['The Marble Lounge — Walkthrough', 'Interior Walkthroughs', I.living4, 'A slow walk through the living and dining spaces.'],
  ['Master Suite 3D Visualization', '3D Interior Visualizations', I.bed1, 'Photoreal 3D walkthrough of a master bedroom suite.'],
  ['Penthouse Home Tour', 'Luxury Home Tours', I.living1, 'An evening tour of a penthouse lounge and terrace.'],
  ['Apartment Makeover — Before & After', 'Design Transformations', I.apt1, 'How an apartment was opened up and renewed.'],
  ['Island Kitchen Showcase', 'Project Showcases', I.kitchen1, 'Details of a handleless kitchen and its storage.'],
  ['Café Interior Showcase', 'Project Showcases', I.cafe, 'Materials and lighting in a neighbourhood café.'],
];

const DEFAULT_SETTINGS = {
  studioName: 'VicCraft Studio',
  tagline: 'Premium Interior Design & Creative Spaces Studio',
  footerTagline: 'Thoughtfully Designed. Beautifully Crafted.',
  hero: {
    headline: 'Designing Spaces. Creating Experiences.',
    subtext: 'Transforming ideas into extraordinary interiors through thoughtful design, creativity, and timeless craftsmanship.',
    image: I.living4,
  },
  experience: { years: '20', label: 'Years of Design Excellence' },
  about: {
    headline: 'Creating Beautiful Spaces for Over 20 Years.',
    intro: 'VicCraft Studio is an interior design studio creating homes, workplaces and commercial spaces that feel personal, calm and built to last. (Edit this introduction from Dashboard → Settings → About.)',
    philosophy: 'Good interiors start with how people live and work. We design around daily rituals first, then bring in materials, light and craft to make those moments feel special.',
    approach: 'Every project begins with listening. We translate your brief into mood boards and layouts, then refine the design in 3D until every detail feels right.',
    expertise: 'Two decades of designing residential and commercial interiors — from single rooms to complete turnkey homes. (Replace with your own description.)',
    methodology: 'Consultation → Concept & mood boards → Space planning → 3D visualization → Material selection → Execution drawings → Site coordination & styling.',
    capabilities: ['Luxury residential interiors', 'Modular kitchens & wardrobes', 'Office & commercial fit-outs', 'Bespoke furniture design', '3D visualization & walkthroughs', 'Material & lighting design'],
    image: I.living2,
    image2: I.kitchen1,
  },
  team: [],
  contact: { phone: '', whatsapp: '', email: '', location: '', hours: '' },
  social: {},
  testimonials: [],
  pricing: {
    currency: 'INR',
    headline: 'Every Space Is Unique. So Is Its Pricing.',
    intro: "Let's discuss your requirements and create a customized quotation that works for your project.",
    note: 'Final pricing is confirmed after a project discussion and site understanding.',
    showPrices: false,
    budgetRanges: ['Under ₹5 Lakh', '₹5 – 10 Lakh', '₹10 – 25 Lakh', '₹25 – 50 Lakh', 'Above ₹50 Lakh', 'Not Decided Yet'],
    items: [
      { service: 'Complete Home Interiors', unit: 'per sq.ft', status: 'Custom Pricing' },
      { service: 'Living Room Design', unit: 'per room', status: 'Negotiable' },
      { service: 'Bedroom Interior Design', unit: 'per room', status: 'Negotiable' },
      { service: 'Modular Kitchen Design', unit: 'per kitchen', status: 'Request a Quote' },
      { service: 'Office Interior Design', unit: 'per sq.ft', status: 'Custom Pricing' },
      { service: 'Commercial Interior Design', unit: 'per sq.ft', status: 'Custom Pricing' },
      { service: '3D Interior Visualization', unit: 'per view', status: 'Request a Quote' },
      { service: '2D Floor Plans', unit: 'per sq.ft', status: 'Request a Quote' },
    ],
    factors: [
      { title: 'Project size', text: 'Total area and the number of spaces being designed.' },
      { title: 'Design complexity', text: 'Custom joinery, ceilings, lighting and detailing.' },
      { title: 'Number of rooms', text: 'Each room needs its own layout, elevations and selections.' },
      { title: 'Material selection', text: 'Stone, veneers, fabrics and fittings vary widely in cost.' },
      { title: 'Scope of work', text: 'Design only, design with 3D, or complete turnkey execution.' },
      { title: 'Client requirements', text: 'Timelines, revisions and any special requests.' },
    ],
  },
  seo: {
    title: 'VicCraft Studio — Premium Interior Design',
    description: 'Luxury residential and commercial interior design, modular kitchens, 3D visualization and turnkey interiors.',
    ogImage: I.living4,
  },
};

async function run() {
  await connectDB();

  if (once && (await Admin.exists({}))) {
    console.log('Database already set up, skipping seed.');
    await mongoose.disconnect();
    return;
  }

  const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (!(await Admin.findOne({ email }))) {
      await Admin.create({ name: process.env.ADMIN_NAME || 'Admin', email, passwordHash: await bcrypt.hash(password, 12) });
      console.log(`✔ Admin created: ${email}`);
    } else console.log(`• Admin already exists: ${email}`);
  } else console.warn('! ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin created.');

  const cat = {};
  for (const [i, [name, filters]] of CATEGORIES.entries()) {
    const doc = await Category.findOneAndUpdate(
      { slug: slugify(name) },
      { $setOnInsert: { name, slug: slugify(name), filters, order: i } },
      { upsert: true, new: true }
    );
    cat[name] = doc._id;
  }
  console.log('✔ Categories ready');

  if (!(await Service.countDocuments())) {
    await Service.insertMany(
      SERVICES.map(([title, group, description, deliverables, image], i) => ({ title, slug: slugify(title), group, description, deliverables, image, order: i }))
    );
    console.log(`✔ ${SERVICES.length} services created`);
  }

  const s = await getSettings();
  if (!s.hero?.subtext) {
    s.set(DEFAULT_SETTINGS);
    await s.save();
    console.log('✔ Default settings created');
  }

  if (reset) {
    await Project.deleteMany({ isSample: true });
    await Video.deleteMany({ isSample: true });
  }
  if (!(await Project.countDocuments())) {
    const docs = sampleProjects(cat).map((p) => ({ ...p, slug: slugify(p.title), isSample: true, published: true }));
    await Project.insertMany(docs);
    console.log(`✔ ${docs.length} sample projects created`);
  }
  if (!(await Video.countDocuments())) {
    const projects = await Project.find().select('title').lean();
    const byTitle = (t) => projects.find((p) => t.startsWith(p.title.split(' ').slice(0, 2).join(' ')))?._id;
    await Video.insertMany(
      SAMPLE_VIDEOS.map(([title, category, thumbnail, description], i) => ({
        title, slug: slugify(title), category, thumbnail, description, url: '', kind: 'file',
        project: byTitle(title), featured: i < 3, order: i, isSample: true, published: true,
      }))
    );
    console.log(`✔ ${SAMPLE_VIDEOS.length} sample video entries created (add the real video files from the dashboard)`);
  }

  await mongoose.disconnect();
  console.log('Done.');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
