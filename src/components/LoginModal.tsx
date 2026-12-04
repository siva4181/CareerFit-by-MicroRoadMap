import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { UserSession, PersonaMode } from '../types/careerfit';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (session: UserSession) => void;
  persona: PersonaMode;
  title?: string;
  subtitle?: string;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  persona,
  title = 'Sign in to MicroRoadMap CareerFit',
  subtitle = 'Access AI Magic bullet generation, ATS audits, and tailored resume optimization instantly.',
}) => {
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleGoogleLogin = () => {
    setLoading(true);
    setTimeout(() => {
      const session: UserSession = {
        id: `user-${Date.now()}`,
        name: persona === 'fresher' ? 'Ananya Verma' : 'Rohan Kulkarni',
        email: persona === 'fresher' ? 'ananya.verma@example.edu' : 'rohan.kulkarni@example.com',
        method: 'google',
        signedInAt: new Date().toISOString(),
      };
      setLoading(false);
      onSuccess(session);
      onClose();
    }, 600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 sm:p-8 shadow-2xl text-[#111827] space-y-6 border border-[#E5E7EB]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#2563EB] flex items-center justify-center text-white shrink-0 shadow-md">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect width="24" height="24" rx="6" fill="#2563EB" />
                <path
                  d="M7.5 12.2L10.4 15.1L16.8 8.7"
                  stroke="#FFFFFF"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <h3 id="login-modal-title" className="font-display text-lg font-bold text-[#111827] leading-snug">
                {title}
              </h3>
              <p className="text-xs text-[#2563EB] font-bold">MicroRoadMap CareerFit</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
          {subtitle}
        </p>

        <div className="space-y-3 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full min-h-[48px] px-5 py-3 bg-white hover:bg-[#F9FAFB] border border-[#D1D5DB] rounded-xl font-display font-bold text-sm text-[#374151] shadow-sm inline-flex items-center justify-center gap-3 transition-transform hover:-translate-y-0.5 disabled:opacity-70 cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.18v3.15C3.17 21.32 7.23 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.18C.43 8.13 0 9.87 0 12s.43 3.87 1.18 5.39l4.09-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.76 0 3.34.6 4.58 1.78l3.43-3.43C17.95 1.19 15.24 0 12 0 7.23 0 3.17 2.68 1.18 6.61l4.09 3.15c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            {loading ? 'Signing in...' : 'Continue with Google / Gmail'}
          </button>
        </div>

        <div className="pt-3 border-t border-[#F3F4F6] flex items-center justify-center gap-1.5 text-[11px] text-[#6B7280]">
          <ShieldCheck className="w-4 h-4 text-[#059669]" />
          <span>Secure 1-tap sign in · We never post to your account</span>
        </div>
      </div>
    </div>
  );
};
