import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import App from './App';
import { AuthProvider, SiteProvider } from './context/AppContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <MotionConfig reducedMotion="user">
          <SiteProvider>
            <AuthProvider>
              <App />
              <Toaster
                position="bottom-center"
                toastOptions={{
                  style: { background: '#181818', color: '#fff', border: '1px solid #292929', borderRadius: 12, fontSize: 15 },
                  success: { iconTheme: { primary: '#087FAF', secondary: '#fff' } },
                }}
              />
            </AuthProvider>
          </SiteProvider>
        </MotionConfig>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
);
