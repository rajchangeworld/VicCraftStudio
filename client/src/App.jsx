import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import SiteLayout from './components/Layout';
import { PageLoader, Seo } from './components/ui';
import Home from './pages/Home';

// Code-split everything except the homepage
const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const StartProject = lazy(() => import('./pages/StartProject'));
const Contact = lazy(() => import('./pages/Contact'));
const QuoteView = lazy(() => import('./pages/QuoteView'));
const VideosPage = lazy(() => import('./pages/Videos').then((m) => ({ default: m.VideosPage })));
const VideoDetail = lazy(() => import('./pages/Videos').then((m) => ({ default: m.VideoDetail })));
const VideosAdmin = lazy(() => import('./admin/VideosAdmin'));
const ServicesPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ServicesPage })));
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })));
const PricingPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PricingPage })));

const shell = () => import('./admin/AdminShell');
const AdminLogin = lazy(() => shell().then((m) => ({ default: m.AdminLogin })));
const AdminLayout = lazy(() => shell().then((m) => ({ default: m.AdminLayout })));
const Overview = lazy(() => import('./admin/Overview'));
const ProjectsList = lazy(() => import('./admin/ProjectsAdmin').then((m) => ({ default: m.ProjectsList })));
const ProjectForm = lazy(() => import('./admin/ProjectsAdmin').then((m) => ({ default: m.ProjectForm })));
const InquiriesList = lazy(() => import('./admin/InquiriesAdmin').then((m) => ({ default: m.InquiriesList })));
const InquiryDetail = lazy(() => import('./admin/InquiriesAdmin').then((m) => ({ default: m.InquiryDetail })));
const QuotationsList = lazy(() => import('./admin/QuotationsAdmin').then((m) => ({ default: m.QuotationsList })));
const QuotationForm = lazy(() => import('./admin/QuotationsAdmin').then((m) => ({ default: m.QuotationForm })));
const MessagesAdmin = lazy(() => import('./admin/SettingsAdmin').then((m) => ({ default: m.MessagesAdmin })));
const SettingsAdmin = lazy(() => import('./admin/SettingsAdmin').then((m) => ({ default: m.SettingsAdmin })));

function NotFound() {
  return (
    <section className="wrap grid min-h-[70vh] place-items-center pt-24 text-center">
      <Seo title="Page not found" />
      <div>
        <p className="font-display text-7xl font-extrabold text-brand-light">404</p>
        <h1 className="t-h3 mt-4">This page doesn&apos;t exist</h1>
        <p className="mt-3 text-mute">The link may be old or mistyped.</p>
        <Link to="/" className="btn-primary mt-8">Back to homepage</Link>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<Home />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:slug" element={<ProjectDetail />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="videos" element={<VideosPage />} />
          <Route path="videos/:slug" element={<VideoDetail />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="contact" element={<Contact />} />
          <Route path="start-project" element={<StartProject />} />
          <Route path="quote/:token" element={<QuoteView />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="admin/login" element={<AdminLogin />} />
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="projects" element={<ProjectsList />} />
          <Route path="projects/new" element={<ProjectForm />} />
          <Route path="projects/:id" element={<ProjectForm />} />
          <Route path="videos" element={<VideosAdmin />} />
          <Route path="inquiries" element={<InquiriesList />} />
          <Route path="inquiries/:id" element={<InquiryDetail />} />
          <Route path="quotations" element={<QuotationsList />} />
          <Route path="quotations/new" element={<QuotationForm />} />
          <Route path="quotations/:id" element={<QuotationForm />} />
          <Route path="messages" element={<MessagesAdmin />} />
          <Route path="settings" element={<SettingsAdmin />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
