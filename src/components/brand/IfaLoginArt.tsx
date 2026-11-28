import React from 'react';

/** Soft organic shapes behind the sign-in page (desktop): big yellow ones in two corners, cream ones flowing between. */
export const IfaPageBlobs: React.FC = () => (
  <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden bg-[#faf8f3] lg:bg-white dark:bg-slate-950">
    <div className="hidden lg:block">
    <div className="absolute -top-72 -left-56 w-[46rem] h-[42rem] bg-[#fff3d6] dark:bg-amber-950/30" style={{ borderRadius: '42% 58% 63% 37% / 46% 41% 59% 54%' }} />
    <div className="absolute -top-44 -left-44 w-[30rem] h-[28rem]" style={{ background: 'var(--ifa-yellow)', borderRadius: '48% 52% 62% 38% / 52% 44% 56% 48%' }} />
    <div className="absolute -bottom-72 -left-40 w-[48rem] h-[34rem] bg-[#fff6e3] dark:bg-amber-950/20" style={{ borderRadius: '58% 42% 50% 50% / 60% 52% 48% 40%' }} />
    <div className="absolute -bottom-60 -right-32 w-[38rem] h-[30rem] bg-[#fff3d6] dark:bg-amber-950/30" style={{ borderRadius: '55% 45% 40% 60% / 50% 60% 40% 50%' }} />
    <div className="absolute -bottom-52 -right-28 w-[24rem] h-[22rem]" style={{ background: 'var(--ifa-yellow)', borderRadius: '60% 40% 45% 55% / 55% 45% 55% 45%' }} />
    </div>
  </div>
);

/** The same shapes, smaller, in the corners of the sign-in card on a phone. */
export const IfaCardBlobs: React.FC = () => (
  <div aria-hidden="true" className="lg:hidden absolute inset-0 -z-10 overflow-hidden pointer-events-none">
    <div className="absolute -top-24 -left-20 w-64 h-56 bg-[#fff0cc] dark:bg-amber-950/30" style={{ borderRadius: '45% 55% 60% 40% / 50% 42% 58% 50%' }} />
    <div className="absolute -bottom-24 -right-20 w-64 h-56" style={{ background: 'var(--ifa-yellow)', borderRadius: '58% 42% 46% 54% / 56% 46% 54% 44%' }} />
  </div>
);
