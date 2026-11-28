import React from 'react';

/**
 * The start-up screen of the commercial look: the logo on a clean page, a slim bar that slides while the
 * data loads. Always light (the logo is drawn on white), whatever theme the user picked.
 */
export const IfaSplash: React.FC = () => (
  <div
    className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-slate-800 font-sans select-none overflow-hidden"
    role="status"
    aria-live="polite"
  >
    {/* A soft yellow glow that breathes behind the logo. */}
    <div className="absolute pointer-events-none w-[28rem] h-[28rem] rounded-full ifa-breathe" style={{ background: 'radial-gradient(circle, rgba(253,185,19,0.22), rgba(253,185,19,0) 68%)' }} />

    <div className="relative flex flex-col items-center ifa-rise">
      {/* multiply: the picture's white vanishes over the glow, only the letters and the yellow stay */}
      <img src="/brand/ifa-logo.png" alt="ایفا" className="w-64 sm:w-80 h-auto" style={{ mixBlendMode: 'multiply' }} draggable={false} />

      <div className="mt-10 w-44 h-1 rounded-full bg-slate-200 overflow-hidden" aria-hidden="true">
        <div className="h-full w-1/3 rounded-full ifa-slide" style={{ background: 'var(--ifa-yellow)' }} />
      </div>
      <p className="mt-4 text-xs sm:text-sm font-medium text-slate-500">در حال آماده‌سازی…</p>
    </div>
  </div>
);
