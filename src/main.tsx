// First: the deployment's settings are read and checked before the modules that use them run.
import './bootRuntimeConfig';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installPersianValidationMessages } from './utils/persianValidation';
import { refreshBranding } from './utils/branding';
import { BRAND_IFA } from './config/brand';

installPersianValidationMessages();
// The commercial look is a class on the page: its colours are in styles/brand-ifa.css.
document.documentElement.classList.toggle('brand-ifa', BRAND_IFA);
// The system's name, logo and tab icon as the administrator set them (also before sign-in).
refreshBranding();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
