import React, { useState } from 'react';
import { CheckCircle2, Download, Laptop, Monitor, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from './usePWAInstall';

export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [simulatedStandalone, setSimulatedStandalone] = useState(false);

  if (isInstalled || simulatedStandalone) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowModal(true);
      }
    } else {
      setShowModal(true);
    }
  };

  return (
    <>
      {!dismissed && !showModal && (
        <div className="no-print fixed bottom-5 left-5 z-40 inline-flex items-center">
          <div className="relative">
            <button
              type="button"
              onClick={handleInstallClick}
              title="Install App"
              aria-label="Install App"
              className="w-11 h-11 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-lg border border-white/20 flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
            >
              <Download className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              title="Close"
              aria-label="Close install button"
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827] border border-[#E5E7EB] shadow-sm flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Comprehensive PWA Install Popup Modal */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-[#111827] space-y-5 border border-[#E5E7EB]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shrink-0 shadow-md">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M7.5 12.2L10.4 15.1L16.8 8.7"
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div>
                  <h3 id="pwa-install-title" className="font-display text-lg font-bold text-[#111827]">
                    Install MicroRoadMap
                  </h3>
                  <p className="text-xs text-[#2563EB] font-bold">CareerFit Progressive Web App</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close dialog"
                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs text-[#374151]">
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-3.5 space-y-1.5">
                <p className="font-bold text-[#1E3A8A] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2563EB]" />
                  Why Install MicroRoadMap CareerFit?
                </p>
                <ul className="text-[11px] text-[#1E40AF] space-y-1 pl-5 list-disc">
                  <li>Instant desktop &amp; mobile home screen access with zero app store download.</li>
                  <li>Full offline support for resume editing, draft saving &amp; ATS audits.</li>
                  <li>Native window frame with no browser tabs cluttering your workspace.</li>
                </ul>
              </div>

              {/* Browser-specific 1-tap instructions */}
              <div className="space-y-2 pt-1">
                <p className="font-bold text-[#111827] text-xs">How to install on your device:</p>

                {isIOS ? (
                  <div className="p-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-[#111827]">
                      <Smartphone className="w-4 h-4 text-[#2563EB]" />
                      iOS Safari (iPhone / iPad)
                    </div>
                    <ol className="list-decimal pl-5 text-[11px] text-[#4B5563] space-y-1">
                      <li>Tap the <strong>Share</strong> button <span className="inline-block px-1.5 py-0.5 bg-[#E5E7EB] rounded font-mono text-[10px]">⎋</span> at the bottom of Safari.</li>
                      <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                      <li>Tap <strong>Add</strong> in the top-right corner.</li>
                    </ol>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="p-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl space-y-1.5">
                      <div className="flex items-center gap-2 font-semibold text-[#111827]">
                        <Laptop className="w-4 h-4 text-[#2563EB]" />
                        Chrome / Edge / Brave (Desktop)
                      </div>
                      <p className="text-[11px] text-[#4B5563]">
                        Click the <strong>Install</strong> icon <span className="inline-block px-1.5 py-0.2 bg-[#E5E7EB] rounded font-mono text-[10px]">⊕</span> in your browser's address bar, or click Menu <strong>(⋮) → Install CareerFit</strong>.
                      </p>
                    </div>

                    <div className="p-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl space-y-1.5">
                      <div className="flex items-center gap-2 font-semibold text-[#111827]">
                        <Smartphone className="w-4 h-4 text-[#059669]" />
                        Android (Chrome / Firefox)
                      </div>
                      <p className="text-[11px] text-[#4B5563]">
                        Tap the three dots <strong>(⋮)</strong> in the browser toolbar, then tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.
                      </p>
                    </div>
                  </div>
                )}

                <div className="p-2.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg text-[11px] text-[#1E40AF] flex items-center justify-between gap-2">
                  <span>In preview or embedded frames?</span>
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold underline text-[#2563EB] hover:text-[#1D4ED8]"
                  >
                    Open Full Window ↗
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 pt-2 border-t border-[#F3F4F6]">
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    await install();
                    setShowModal(false);
                  }}
                  className="w-full sm:flex-1 min-h-[42px] rounded-xl bg-[#2563EB] text-white font-bold text-xs sm:text-sm hover:bg-[#1D4ED8] transition-colors shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Install Now
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSimulatedStandalone(true);
                  setShowModal(false);
                }}
                className="w-full sm:flex-1 min-h-[42px] rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Monitor className="w-3.5 h-3.5" />
                Done / Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
