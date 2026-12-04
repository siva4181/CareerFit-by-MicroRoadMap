import React from 'react';
import { ArrowRight, FileSearch, FileText, Sparkles, Target, type LucideIcon } from 'lucide-react';
import type { WorkspaceTab } from '../types/careerfit';

export type ToolSectionId = 'builder' | 'optimizer' | 'ats-checker' | 'jd-match';

interface ToolQuickLink {
  id: ToolSectionId;
  label: string;
  desc: string;
  icon: LucideIcon;
  iconBg: string;
  iconText: string;
  hoverBorder: string;
}

const ALL_TOOL_LINKS: ToolQuickLink[] = [
  {
    id: 'builder',
    label: 'AI Builder',
    desc: 'Build & export single-column ATS PDF',
    icon: FileText,
    iconBg: 'bg-[#EFF6FF]',
    iconText: 'text-[#2563EB]',
    hoverBorder: 'hover:border-[#4B8BF5]',
  },
  {
    id: 'optimizer',
    label: 'AI Optimizer',
    desc: 'Rewrite bullets with honest STAR structure',
    icon: Sparkles,
    iconBg: 'bg-[#F5F3FF]',
    iconText: 'text-[#7C3AED]',
    hoverBorder: 'hover:border-[#9B72F8]',
  },
  {
    id: 'ats-checker',
    label: 'AI ATS Score',
    desc: 'Scan resume for 0–100 ATS readability',
    icon: FileSearch,
    iconBg: 'bg-[#ECFDF5]',
    iconText: 'text-[#059669]',
    hoverBorder: 'hover:border-[#2BC48A]',
  },
  {
    id: 'jd-match',
    label: 'AI Job Fit',
    desc: 'Compare resume against target job posting',
    icon: Target,
    iconBg: 'bg-[#FFF7ED]',
    iconText: 'text-[#EA580C]',
    hoverBorder: 'hover:border-[#F98B3B]',
  },
];

interface ToolQuickSwitcherProps {
  currentTool: ToolSectionId;
  onSelectTool?: (tab: WorkspaceTab) => void;
}

export const ToolQuickSwitcher: React.FC<ToolQuickSwitcherProps> = ({
  currentTool,
  onSelectTool,
}) => {
  if (!onSelectTool) return null;

  const otherTools = ALL_TOOL_LINKS.filter((item) => item.id !== currentTool);

  return (
    <nav
      aria-label="Switch CareerFit AI tool"
      className="no-print w-full max-w-[1060px] mx-auto pt-1"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {otherTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              className={`group bg-white border border-[#E5E7EB] ${tool.hoverBorder} rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${tool.iconBg} ${tool.iconText}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-[#111827] truncate">
                    {tool.label}
                  </p>
                  <p className="text-[11px] text-[#6B7280] truncate">{tool.desc}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-[#111827] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          );
        })}
      </div>
    </nav>
  );
};
