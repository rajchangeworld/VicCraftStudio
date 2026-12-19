import mongoose from 'mongoose';

const { Schema, model } = mongoose;

export const STATUSES = ['Pending', 'Under Review', 'Quotation Sent', 'Accepted', 'Rejected', 'Completed'];
export const IMAGE_TYPES = ['gallery', 'before', 'after', 'floorplan', 'render'];
export const VIDEO_CATEGORIES = [
  'Interior Walkthroughs',
  '3D Interior Visualizations',
  'Luxury Home Tours',
  'Design Transformations',
  'Project Showcases',
];
// Filters shown on the Projects page (key -> label)
export const PROJECT_FILTERS = {
  'living-room': 'Living Room',
  bedroom: 'Bedroom',
  kitchen: 'Kitchen',
  residential: 'Residential',
  commercial: 'Commercial',
  office: 'Office',
  exterior: 'Exterior',
  '3d-visualization': '3D Visualization',
};
export const PRICE_STATUSES = ['Custom Pricing', 'Negotiable', 'Request a Quote'];

const fileSchema = new Schema({
  url: { type: String, required: true },
  publicId: String,
  storage: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
  name: String,
  mime: String,
  size: Number,
});

/* ---------------- Admin ---------------- */
const adminSchema = new Schema(
  {
    name: { type: String, default: 'Admin' },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    lastLoginAt: Date,
  },
  { timestamps: true }
);
export const Admin = model('Admin', adminSchema);

/* ---------------- Category ---------------- */
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, required: true, unique: true },
    filters: [{ type: String }], // which PROJECT_FILTERS this category appears under
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);
export const Category = model('Category', categorySchema);

/* ---------------- Embedded video (projects + video library) ---------------- */
const mediaVideoSchema = new Schema({
  title: { type: String, default: '' },
  kind: { type: String, enum: ['youtube', 'file'], default: 'youtube' },
  url: { type: String, default: '' }, // YouTube URL or uploaded MP4 URL
  publicId: String,
  storage: String,
  poster: { type: String, default: '' },
  label: { type: String, default: 'Walkthrough' }, // Walkthrough, 3D walkthrough, Before/After…
});

/* ---------------- Project ---------------- */
const projectImageSchema = new Schema({
  url: { type: String, required: true },
  publicId: String,
  storage: { type: String, default: 'external' },
  type: { type: String, enum: IMAGE_TYPES, default: 'gallery' },
  caption: { type: String, default: '' },
});

const projectSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category' },
    location: { type: String, default: '' },
    year: { type: Number },
    area: { type: String, default: '' },
    shortDescription: { type: String, default: '' },
    overview: { type: String, default: '' },
    concept: { type: String, default: '' },
    requirements: { type: String, default: '' },
    approach: { type: String, default: '' },
    materials: { type: String, default: '' },
    furniture: { type: String, default: '' },
    palette: [{ name: String, hex: String }],
    coverImage: { url: String, publicId: String, storage: String },
    images: [projectImageSchema],
    videos: [mediaVideoSchema],
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const Project = model('Project', projectSchema);

/* ---------------- Video library ---------------- */
const videoSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    category: { type: String, enum: VIDEO_CATEGORIES, default: 'Project Showcases' },
    description: { type: String, default: '' },
    kind: { type: String, enum: ['youtube', 'file'], default: 'youtube' },
    url: { type: String, default: '' },
    publicId: String,
    storage: String,
    thumbnail: { type: String, default: '' },
    duration: { type: String, default: '' },
    project: { type: Schema.Types.ObjectId, ref: 'Project' },
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const Video = model('Video', videoSchema);

/* ---------------- Service ---------------- */
const serviceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    group: { type: String, enum: ['interior', 'architecture'], default: 'interior' },
    description: { type: String, default: '' },
    deliverables: [String],
    image: { type: String, default: '' },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export const Service = model('Service', serviceSchema);

/* ---------------- Inquiry ---------------- */
const inquirySchema = new Schema(
  {
    inquiryId: { type: String, required: true, unique: true, index: true },
    kind: { type: String, enum: ['project', 'quote'], default: 'project' },
    client: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      phone: String,
      whatsapp: String,
      city: String,
      country: String,
    },
    project: {
      type: { type: String },
      propertyType: String,
      propertySize: String,
      location: String,
      rooms: String,
      style: String,
    },
    services: [String],
    servicesOther: String,
    budget: String,
    timeline: String,
    details: String,
    files: [fileSchema],
    status: { type: String, enum: STATUSES, default: 'Pending', index: true },
    notes: [{ text: String, createdAt: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);
export const Inquiry = model('Inquiry', inquirySchema);

/* ---------------- Quotation ---------------- */
const quotationSchema = new Schema(
  {
    quoteNumber: { type: String, required: true, unique: true },
    inquiry: { type: Schema.Types.ObjectId, ref: 'Inquiry' },
    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    clientPhone: String,
    title: { type: String, required: true },
    description: String,
    items: [
      {
        service: String,
        description: String,
        quantity: { type: Number, default: 1 },
        unitPrice: { type: Number, default: 0 },
      },
    ],
    currency: { type: String, default: 'INR' },
    discount: { type: Number, default: 0 },
    taxPercent: { type: Number, default: 0 },
    subtotal: Number,
    total: Number,
    negotiable: { type: Boolean, default: true },
    deliveryTimeline: String,
    validUntil: Date,
    terms: String,
    status: { type: String, enum: STATUSES, default: 'Pending' },
    token: { type: String, required: true, unique: true, index: true },
    sentAt: Date,
    respondedAt: Date,
    clientResponseNote: String,
  },
  { timestamps: true }
);
quotationSchema.pre('save', function computeTotals(next) {
  const subtotal = (this.items || []).reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );
  const afterDiscount = Math.max(0, subtotal - (Number(this.discount) || 0));
  const tax = (afterDiscount * (Number(this.taxPercent) || 0)) / 100;
  this.subtotal = Math.round(subtotal * 100) / 100;
  this.total = Math.round((afterDiscount + tax) * 100) / 100;
  next();
});
export const Quotation = model('Quotation', quotationSchema);

/* ---------------- Contact message ---------------- */
const contactSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    subject: String,
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const ContactMessage = model('ContactMessage', contactSchema);

/* ---------------- Settings (single document) ---------------- */
const settingsSchema = new Schema(
  {
    key: { type: String, default: 'site', unique: true },
    studioName: { type: String, default: 'VicCraft Studio' },
    tagline: { type: String, default: 'Premium Interior Design & Creative Spaces Studio' },
    footerTagline: { type: String, default: 'Thoughtfully Designed. Beautifully Crafted.' },
    logo: { type: String, default: '' }, // optional image logo; text logo used when empty
    hero: {
      headline: { type: String, default: 'Designing Spaces. Creating Experiences.' },
      subtext: { type: String, default: '' },
      image: { type: String, default: '' },
    },
    experience: {
      years: { type: String, default: '20' },
      label: { type: String, default: 'Years of Design Excellence' },
    },
    about: {
      headline: { type: String, default: 'Creating Beautiful Spaces for Over 20 Years.' },
      intro: String,
      philosophy: String,
      approach: String,
      expertise: String,
      methodology: String,
      capabilities: [String],
      image: String,
      image2: String,
    },
    team: [{ name: String, role: String, photo: String, bio: String }],
    contact: {
      phone: String,
      whatsapp: String,
      email: String,
      location: String,
      mapUrl: String,
      hours: String,
    },
    social: { instagram: String, facebook: String, pinterest: String, youtube: String, linkedin: String },
    whatsappMessage: {
      type: String,
      default: 'Hello VicCraft Studio, I visited your website and would like to discuss an interior design project.',
    },
    testimonials: [
      {
        name: String,
        projectType: String,
        text: String,
        photo: String,
        published: { type: Boolean, default: true },
      },
    ],
    pricing: {
      currency: { type: String, default: 'INR' },
      headline: { type: String, default: 'Every Space Is Unique. So Is Its Pricing.' },
      intro: {
        type: String,
        default: "Let's discuss your requirements and create a customized quotation that works for your project.",
      },
      note: {
        type: String,
        default: 'Final pricing is confirmed after a project discussion and site understanding.',
      },
      showPrices: { type: Boolean, default: false },
      budgetRanges: [String],
      items: [
        {
          service: String,
          unit: { type: String, default: 'per project' }, // per sq.ft, per room, per project…
          startingPrice: { type: Number, default: null },
          maxPrice: { type: Number, default: null },
          status: { type: String, enum: PRICE_STATUSES, default: 'Request a Quote' },
          note: String,
        },
      ],
      factors: [{ title: String, text: String }],
    },
    seo: { title: String, description: String, ogImage: String },
  },
  { timestamps: true }
);
export const Settings = model('Settings', settingsSchema);

export async function getSettings() {
  let s = await Settings.findOne({ key: 'site' });
  if (!s) s = await Settings.create({ key: 'site' });
  return s;
}
