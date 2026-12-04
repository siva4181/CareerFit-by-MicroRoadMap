import React from 'react';
import type { PublicRoute } from '../types/careerfit';

interface PublicFooterProps {
  onNavigate: (route: PublicRoute) => void;
  onEnterWorkspace: () => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ onNavigate, onEnterWorkspace }) => {
  const companies = [
    'Amazon',
    'SAP',
    'ORACLE',
    'Deloitte',
    'Salesforce',
    'Infosys',
    'Microsoft',
    'Google',
  ];

  return (
    <footer className="no-print border-t border-[#E5E7EB] bg-white">
      {/* Subtle company roles strip */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-8 border-b border-[#E5E7EB]">
        <p className="text-center text-xs text-[#6B7280] mb-5">
          Our users optimize resumes for roles at
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-8 sm:gap-x-12 gap-y-3">
          {companies.map((name) => (
            <span
              key={name}
              className="font-display text-base sm:text-lg font-bold tracking-tight text-[#9CA3AF] select-none"
            >
              {name}
            </span>
          ))}
        </div>
      </div>

      {/* Multi-column footer */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 text-xs">
        <div className="col-span-2 sm:col-span-3 lg:col-span-1 space-y-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-left"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect width="24" height="24" rx="6" fill="#5B46F6" />
              <path
                d="M7.5 12.2L10.4 15.1L16.8 8.7"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-display font-bold text-base text-[#111827]">CareerFit</span>
          </button>
          <p className="text-[#6B7280] leading-relaxed max-w-[210px]">
            AI resume optimization for people who&apos;d rather be interviewing than reformatting.
          </p>
          <a
            href="https://microroadmap.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-[#5B46F6] font-medium hover:underline"
          >
            ← Back to MicroRoadMap
          </a>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-[#111827] tracking-wide">Product</p>
          <ul className="space-y-2 text-[#6B7280]">
            <li>
              <button type="button" onClick={() => onNavigate('/builder')} className="hover:text-[#111827]">
                AI Builder
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/ats-checker')} className="hover:text-[#111827]">
                AI ATS Score
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/templates')} className="hover:text-[#111827]">
                Resume templates
              </button>
            </li>
            <li>
              <button type="button" onClick={onEnterWorkspace} className="hover:text-[#111827]">
                AI Optimizer
              </button>
            </li>
            <li>
              <button type="button" onClick={onEnterWorkspace} className="hover:text-[#111827]">
                AI Job Fit
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-[#111827] tracking-wide">By Stage</p>
          <ul className="space-y-2 text-[#6B7280]">
            <li>
              <button type="button" onClick={() => onNavigate('/templates')} className="hover:text-[#111827]">
                1-Page Campus PDF
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/templates')} className="hover:text-[#111827]">
                Classic Professional
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/templates')} className="hover:text-[#111827]">
                Modern Tech
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/features')} className="hover:text-[#111827]">
                STAR bullet rewriter
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-[#111827] tracking-wide">Resources</p>
          <ul className="space-y-2 text-[#6B7280]">
            <li>
              <button type="button" onClick={() => onNavigate('/resources')} className="hover:text-[#111827]">
                Beat ATS screening
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/resources')} className="hover:text-[#111827]">
                What is an ATS score?
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/resources')} className="hover:text-[#111827]">
                Fresher resume format
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/resources')} className="hover:text-[#111827]">
                SWE resume guide
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-[#111827] tracking-wide">Workspace &amp; Trust</p>
          <ul className="space-y-2 text-[#6B7280]">
            <li>
              <button type="button" onClick={onEnterWorkspace} className="hover:text-[#111827]">
                Open AI Builder
              </button>
            </li>
            <li>
              <button type="button" onClick={onEnterWorkspace} className="hover:text-[#111827]">
                Privacy &amp; data delete
              </button>
            </li>
            <li>
              <a
                href="https://microroadmap.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#111827]"
              >
                MicroRoadMap.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E5E7EB] py-5 text-center text-xs text-[#9CA3AF]">
        © {new Date().getFullYear()} CareerFit by MicroRoadMap · Made for people who deserve the callback.
      </div>
    </footer>
  );
};
