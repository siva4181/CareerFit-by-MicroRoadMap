import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  FileSearch,
  FolderOpen,
  GripVertical,
  Loader2,
  Plus,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  FileText,
} from 'lucide-react';
import type { AtsAuditResult, PersonaMode, ResumeData, WorkspaceTab } from '../types/careerfit';
import { resumeToPlainText } from '../lib/atsEngine';
import {
  analyzeResumeTextForAts,
  extractResumeTextFromFile,
  SAMPLE_SCAN_RESUME_TEXT,
  type BrowserAtsReport,
} from '../lib/atsFileScanner';
import { apiAtsScore } from '../lib/apiClient';
import { sanitizePlainText } from '../lib/sanitize';
import { ResumeMagnifierIcon } from './ResumeMagnifierIcon';

interface WorkspaceAtsCheckerProps {
  activeResume: ResumeData;
  persona: PersonaMode;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

interface CustomBoxBlock {
  id: string;
  kind: 'text' | 'space';
  content: string;
  heightPx: number;
}

interface BlueBoxConfig {
  minHeight: number;
  maxWidth: number;
  offsetX: number;
  offsetY: number;
  chooseFileLabel: string;
  dropHintText: string;
  pastePlaceholder: string;
  scoreButtonLabel: string;
  blocks: CustomBoxBlock[];
}

const BLUE_BOX_STORAGE_KEY = 'careerfit_ats_bluebox_config_v3';

const DEFAULT_BLUE_BOX_CONFIG: BlueBoxConfig = {
  minHeight: 300,
  maxWidth: 1060,
  offsetX: 0,
  offsetY: 0,
  chooseFileLabel: 'CHOOSE FILES',
  dropHintText: 'or drop files here',
  pastePlaceholder: 'Paste or type your resume text here... (supports extra spaces & line breaks)',
  scoreButtonLabel: 'Check ATS Score',
  blocks: [],
};

function loadBlueBoxConfig(): BlueBoxConfig {
  try {
    const raw = localStorage.getItem(BLUE_BOX_STORAGE_KEY);
    if (!raw) return DEFAULT_BLUE_BOX_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BlueBoxConfig>;
    return {
      ...DEFAULT_BLUE_BOX_CONFIG,
      ...parsed,
      blocks: Array.isArray(parsed.blocks) ? parsed.blocks : [],
    };
  } catch {
    return DEFAULT_BLUE_BOX_CONFIG;
  }
}

export const WorkspaceAtsChecker: React.FC<WorkspaceAtsCheckerProps> = ({
  activeResume,
  persona,
  onNavigateTab,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputMode, setInputMode] = useState<'upload' | 'text'>('upload');
  const [resumeText, setResumeText] = useState<string>(() => resumeToPlainText(activeResume));
  const [sourceLabel, setSourceLabel] = useState<string>(activeResume.title);
  const [jobDescription, setJobDescription] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);

  const [report, setReport] = useState<BrowserAtsReport>(() =>
    analyzeResumeTextForAts(resumeText, '')
  );
  const [aiAudit, setAiAudit] = useState<AtsAuditResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Developer / Layout full-edit mode for blue box
  const [devEditMode, setDevEditMode] = useState(false);
  const [boxConfig, setBoxConfig] = useState<BlueBoxConfig>(() => loadBlueBoxConfig());
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const skipFirstBoxSaveRef = useRef(true);

  useEffect(() => {
    if (skipFirstBoxSaveRef.current) {
      skipFirstBoxSaveRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(BLUE_BOX_STORAGE_KEY, JSON.stringify(boxConfig));
      } catch {
        // ignore storage quota errors
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [boxConfig]);

  const runScoreCalculation = (textToScore: string, label: string) => {
    if (textToScore.trim().length < 20) {
      setError('Please provide at least 20 characters of resume content to calculate ATS Score.');
      return;
    }
    setError('');
    setSourceLabel(label);
    setReport(analyzeResumeTextForAts(textToScore, jobDescription));
    setAiAudit(null);
  };

  const handleFile = async (file: File) => {
    setError('');
    try {
      const { text, warning } = await extractResumeTextFromFile(file);
      if (warning) {
        setError(warning);
        return;
      }
      setResumeText(text);
      runScoreCalculation(text, file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read uploaded file.');
    }
  };

  const handleDropFile = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleLoadBuilderResume = () => {
    const nextText = resumeToPlainText(activeResume);
    setResumeText(nextText);
    runScoreCalculation(nextText, activeResume.title);
  };

  const handleLoadSample = () => {
    setResumeText(SAMPLE_SCAN_RESUME_TEXT);
    runScoreCalculation(SAMPLE_SCAN_RESUME_TEXT, 'Sample_Software_Engineer_Resume.pdf');
  };

  const handleRunAtsScoreButton = () => {
    runScoreCalculation(resumeText, inputMode === 'text' ? 'Pasted Resume Text' : sourceLabel);
  };

  const handleRunAiAudit = async () => {
    if (resumeText.trim().length < 30) {
      setError('Please upload or paste at least 30 characters of resume text to run an AI ATS audit.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiAtsScore({
        resumeText: sanitizePlainText(resumeText),
        jobDescription: sanitizePlainText(jobDescription),
        persona,
      });
      setAiAudit(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run AI ATS score check right now.');
    } finally {
      setLoading(false);
    }
  };

  // Developer Drag-to-Move blue box position or Drag-to-Resize dimensions
  const startBoxMoveDrag = (e: React.MouseEvent) => {
    if (!devEditMode) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = boxConfig.offsetX;
    const origY = boxConfig.offsetY;

    const onMove = (ev: MouseEvent) => {
      setBoxConfig((prev) => ({
        ...prev,
        offsetX: Math.max(-180, Math.min(180, origX + (ev.clientX - startX))),
        offsetY: Math.max(-80, Math.min(160, origY + (ev.clientY - startY))),
      }));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startBoxResizeDrag = (e: React.MouseEvent, axis: 'height' | 'width' | 'both') => {
    if (!devEditMode) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = boxConfig.maxWidth;
    const origH = boxConfig.minHeight;

    const onMove = (ev: MouseEvent) => {
      setBoxConfig((prev) => ({
        ...prev,
        maxWidth:
          axis === 'width' || axis === 'both'
            ? Math.max(480, Math.min(1260, origW + (ev.clientX - startX) * 2))
            : prev.maxWidth,
        minHeight:
          axis === 'height' || axis === 'both'
            ? Math.max(180, Math.min(620, origH + (ev.clientY - startY)))
            : prev.minHeight,
      }));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const addCustomBlock = (kind: 'text' | 'space') => {
    const newBlock: CustomBoxBlock = {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      content: kind === 'text' ? 'Custom note or extra text inside blue box...' : '',
      heightPx: kind === 'space' ? 28 : 0,
    };
    setBoxConfig((prev) => ({ ...prev, blocks: [...prev.blocks, newBlock] }));
  };

  const updateCustomBlock = (id: string, patch: Partial<CustomBoxBlock>) => {
    setBoxConfig((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const removeCustomBlock = (id: string) => {
    setBoxConfig((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== id),
    }));
  };

  const handleReorderBlock = (targetId: string) => {
    if (!draggedBlockId || draggedBlockId === targetId) return;
    setBoxConfig((prev) => {
      const next = [...prev.blocks];
      const fromIdx = next.findIndex((b) => b.id === draggedBlockId);
      const toIdx = next.findIndex((b) => b.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, blocks: next };
    });
    setDraggedBlockId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar (Centered Smallpdf style) */}
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827]">
          Free ATS Resume Score Checker
        </h1>
        <p className="text-sm sm:text-base text-[#4B5563] mt-2">
          Upload a PDF, DOCX, or TXT resume or switch to Text mode for an instant ATS score and keyword gap audit.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleLoadBuilderResume}
            className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sync From Builder
          </button>
          <button
            type="button"
            onClick={() => setDevEditMode((prev) => !prev)}
            className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 transition-colors ${
              devEditMode
                ? 'bg-[#111827] text-white border-[#111827]'
                : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:bg-[#F9FAFB]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {devEditMode ? 'Done Editing' : 'Adjust Size'}
          </button>
        </div>
      </div>

      {/* Developer Controls Bar (visible when Dev Mode is active) */}
      {devEditMode && (
        <div className="w-full max-w-5xl mx-auto bg-white border border-[#DBEAFE] rounded-xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#111827]">Full Developer Box Controls:</span>
              <button
                type="button"
                onClick={() => addCustomBlock('space')}
                className="px-3 py-1.5 text-xs font-medium bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] rounded-lg inline-flex items-center gap-1 hover:bg-[#DBEAFE]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Extra Space
              </button>
              <button
                type="button"
                onClick={() => addCustomBlock('text')}
                className="px-3 py-1.5 text-xs font-medium bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] rounded-lg inline-flex items-center gap-1 hover:bg-[#DBEAFE]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Text Block
              </button>
            </div>

            <button
              type="button"
              onClick={() => setBoxConfig(DEFAULT_BLUE_BOX_CONFIG)}
              className="px-3 py-1.5 text-xs font-medium text-[#6B7280] hover:text-[#111827] border border-[#E5E7EB] rounded-lg inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Box Layout
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="block">
              <span className="text-[#4B5563] font-medium">Width ({boxConfig.maxWidth}px)</span>
              <input
                type="range"
                min={480}
                max={1260}
                value={boxConfig.maxWidth}
                onChange={(e) =>
                  setBoxConfig((prev) => ({ ...prev, maxWidth: Number(e.target.value) }))
                }
                className="w-full mt-1 accent-[#2563EB]"
              />
            </label>
            <label className="block">
              <span className="text-[#4B5563] font-medium">Height ({boxConfig.minHeight}px)</span>
              <input
                type="range"
                min={180}
                max={620}
                value={boxConfig.minHeight}
                onChange={(e) =>
                  setBoxConfig((prev) => ({ ...prev, minHeight: Number(e.target.value) }))
                }
                className="w-full mt-1 accent-[#2563EB]"
              />
            </label>
            <label className="block">
              <span className="text-[#4B5563] font-medium">Choose File Label</span>
              <input
                type="text"
                value={boxConfig.chooseFileLabel}
                onChange={(e) =>
                  setBoxConfig((prev) => ({ ...prev, chooseFileLabel: e.target.value }))
                }
                className="w-full mt-1 px-2.5 py-1 border border-[#E5E7EB] rounded-md"
              />
            </label>
            <label className="block">
              <span className="text-[#4B5563] font-medium">ATS Score Button Label</span>
              <input
                type="text"
                value={boxConfig.scoreButtonLabel}
                onChange={(e) =>
                  setBoxConfig((prev) => ({ ...prev, scoreButtonLabel: e.target.value }))
                }
                className="w-full mt-1 px-2.5 py-1 border border-[#E5E7EB] rounded-md"
              />
            </label>
          </div>
          <p className="text-[11px] text-[#6B7280]">
            Tip: Drag the blue box header handle to reposition, drag the bottom-right corner handle
            to resize, click text directly to edit, or insert extra spaces and type inside them.
          </p>
        </div>
      )}

      {/* Emerald Green Box + Deep Forest Big Circle touching edges */}
      <div
        style={{
          maxWidth: `${boxConfig.maxWidth}px`,
          transform: `translate(${boxConfig.offsetX}px, ${boxConfig.offsetY}px)`,
        }}
        className="w-full mx-auto relative bg-[#2BC48A] rounded-xl text-white transition-shadow shadow-sm overflow-hidden"
      >
        {/* Drag-to-move bar in Dev Mode */}
        {devEditMode && (
          <div
            onMouseDown={startBoxMoveDrag}
            className="m-2 px-3 py-1 bg-black/20 rounded-lg flex items-center justify-between text-[11px] font-medium cursor-move select-none"
          >
            <span className="inline-flex items-center gap-1.5">
              <GripVertical className="w-3.5 h-3.5" />
              Drag here to move box ({boxConfig.offsetX}px, {boxConfig.offsetY}px)
            </span>
            <span>{boxConfig.maxWidth} × {boxConfig.minHeight}px</span>
          </div>
        )}

        <div
          style={{ minHeight: `${boxConfig.minHeight}px` }}
          onDragEnter={(e) => {
            if (inputMode === 'upload') {
              e.preventDefault();
              setDragActive(true);
            }
          }}
          onDragOver={(e) => {
            if (inputMode === 'upload') {
              e.preventDefault();
              setDragActive(true);
            }
          }}
          onDragLeave={(e) => {
            if (inputMode === 'upload') {
              e.preventDefault();
              setDragActive(false);
            }
          }}
          onDrop={(e) => {
            if (inputMode === 'upload') {
              handleDropFile(e);
            }
          }}
          className={`relative rounded-xl px-4 py-0 flex flex-col items-center justify-center text-center transition-colors ${
            dragActive && inputMode === 'upload'
              ? 'bg-[#1EB47C] ring-4 ring-white/50'
              : 'bg-transparent'
          }`}
        >
          {/* Top-Right Upload / Text Swipe Switch */}
          <div
            role="tablist"
            aria-label="Resume input mode"
            className="absolute top-3.5 right-3.5 inline-flex items-center p-1 rounded-lg bg-black/20 backdrop-blur-xs z-20"
          >
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'upload'}
              onClick={() => setInputMode('upload')}
              className={`min-h-[30px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                inputMode === 'upload'
                  ? 'bg-white text-[#0F523D] shadow-xs'
                  : 'text-white/95 hover:text-white hover:bg-white/10'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'text'}
              onClick={() => setInputMode('text')}
              className={`min-h-[30px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                inputMode === 'text'
                  ? 'bg-white text-[#0F523D] shadow-xs'
                  : 'text-white/95 hover:text-white hover:bg-white/10'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Text
            </button>
          </div>

          {inputMode === 'upload' ? (
            <div
              onClick={() => {
                if (!loading) fileInputRef.current?.click();
              }}
              style={{ width: `${boxConfig.minHeight}px`, height: `${boxConfig.minHeight}px` }}
              className="group relative mx-auto rounded-full shrink-0 bg-[#0F523D] hover:bg-[#0B4533] px-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 hover:scale-[1.018] hover:shadow-[0_0_0_6px_rgba(255,255,255,0.22)] shadow-xl"
            >
              {loading && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border-[4px] border-white/20 border-t-white border-r-white/75 animate-spin"
                />
              )}

              <div
                aria-hidden="true"
                className="mb-4 inline-flex items-center justify-center rounded-full p-2.5 bg-white/15 ring-2 ring-white/35 group-hover:ring-4 group-hover:ring-white/60 group-hover:bg-white/25 transition-all duration-200 group-hover:scale-105 shadow-lg"
              >
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white group-hover:bg-[#F8FAFC] shadow-md flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                  {loading ? (
                    <Loader2 className="w-12 h-12 text-[#059669] animate-spin" />
                  ) : (
                    <ResumeMagnifierIcon className="w-14 h-14 sm:w-16 sm:h-16 text-[#059669]" />
                  )}
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.pdf,.docx,.md"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />

              {devEditMode ? (
                <input
                  type="text"
                  value={boxConfig.dropHintText}
                  onChange={(e) =>
                    setBoxConfig((prev) => ({ ...prev, dropHintText: e.target.value }))
                  }
                  className="mt-3.5 px-2.5 py-1 text-xs text-center bg-white/20 border border-white/40 rounded-md text-white placeholder-white/70 focus:outline-none w-full max-w-[280px]"
                />
              ) : (
                <p className="mt-3.5 text-sm font-medium text-white/90">
                  {boxConfig.dropHintText || 'or drop files here'}
                </p>
              )}
            </div>
          ) : (
            /* TEXT ACTIVE MODE: Paste / Edit Resume Text Area + ATS Score Button */
            <div className="w-full max-w-4xl mx-auto text-left space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="bluebox-resume-textarea" className="text-xs font-semibold text-white">
                  Paste or Edit Resume Text (all spaces &amp; line breaks preserved)
                </label>
                <span className="text-[11px] text-white/85 tabular-nums">
                  {resumeText.length} chars
                </span>
              </div>

              <textarea
                id="bluebox-resume-textarea"
                rows={8}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder={boxConfig.pastePlaceholder}
                className="w-full p-3.5 text-xs sm:text-sm text-[#111827] bg-white rounded-xl border border-white/40 focus:outline-none focus:ring-2 focus:ring-white leading-relaxed font-sans"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setResumeText('')}
                  className="px-3 py-1.5 text-xs font-medium text-white/90 hover:text-white bg-white/15 hover:bg-white/25 rounded-lg"
                >
                  Clear Text
                </button>
                <button
                  type="button"
                  onClick={handleRunAtsScoreButton}
                  className="min-h-[44px] px-6 py-2 bg-white hover:bg-[#F9FAFB] text-[#1D4ED8] font-display font-bold text-sm rounded-lg shadow-sm inline-flex items-center gap-2 transition-transform hover:-translate-y-0.5"
                >
                  <FileSearch className="w-4 h-4" />
                  {boxConfig.scoreButtonLabel}
                </button>
              </div>
            </div>
          )}

          {/* Extra Customizable Spaces & Editable Text Blocks inside the Blue Box */}
          {boxConfig.blocks.length > 0 && (
            <div className="w-full max-w-4xl mx-auto mt-4 space-y-2.5 text-left">
              {boxConfig.blocks.map((blk) => (
                <div
                  key={blk.id}
                  draggable={devEditMode}
                  onDragStart={() => setDraggedBlockId(blk.id)}
                  onDragOver={(e) => {
                    if (devEditMode) e.preventDefault();
                  }}
                  onDrop={() => {
                    if (devEditMode) handleReorderBlock(blk.id);
                  }}
                  className={`rounded-lg transition-colors ${
                    devEditMode
                      ? 'border border-white/45 bg-white/15 p-2.5'
                      : blk.content.trim()
                        ? 'bg-white/10 px-3 py-2'
                        : ''
                  }`}
                >
                  {devEditMode && (
                    <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px] text-white/90">
                      <span className="inline-flex items-center gap-1 cursor-grab">
                        <GripVertical className="w-3.5 h-3.5" />
                        {blk.kind === 'space' ? 'Extra Space (type text inside if needed)' : 'Text Block'}
                      </span>
                      <div className="flex items-center gap-2">
                        {blk.kind === 'space' && (
                          <input
                            type="range"
                            min={12}
                            max={140}
                            value={blk.heightPx}
                            onChange={(e) =>
                              updateCustomBlock(blk.id, { heightPx: Number(e.target.value) })
                            }
                            aria-label="Space height"
                            className="w-20 accent-white"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => removeCustomBlock(blk.id)}
                          aria-label="Delete block"
                          className="p-1 hover:text-[#FECACA]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {blk.kind === 'space' ? (
                    <div style={{ minHeight: `${blk.heightPx}px` }} className="flex items-center">
                      {devEditMode ? (
                        <input
                          type="text"
                          value={blk.content}
                          onChange={(e) => updateCustomBlock(blk.id, { content: e.target.value })}
                          placeholder="Optional text inside this space..."
                          className="w-full px-2.5 py-1 text-xs bg-white/90 text-[#111827] rounded border-0 focus:outline-none"
                        />
                      ) : blk.content ? (
                        <p className="text-xs text-white/95 whitespace-pre-wrap">{blk.content}</p>
                      ) : null}
                    </div>
                  ) : devEditMode ? (
                    <textarea
                      rows={2}
                      value={blk.content}
                      onChange={(e) => updateCustomBlock(blk.id, { content: e.target.value })}
                      placeholder="Write any custom text (spaces & newlines preserved)..."
                      className="w-full p-2 text-xs bg-white/95 text-[#111827] rounded border-0 focus:outline-none"
                    />
                  ) : (
                    <p className="text-xs text-white/95 whitespace-pre-wrap">{blk.content}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom-right resize drag handle in Dev Mode */}
        {devEditMode && (
          <button
            type="button"
            onMouseDown={(e) => startBoxResizeDrag(e, 'both')}
            aria-label="Drag to resize blue box"
            title="Drag to resize blue box width and height"
            className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded bg-white text-[#1D4ED8] flex items-center justify-center cursor-nwse-resize shadow-sm text-[11px] font-bold"
          >
            ↘
          </button>
        )}
      </div>

      {/* Trust and feature indicators below box (Smallpdf pattern) */}
      <div className="w-full max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm text-[#4B5563] pt-1">
        <div className="flex items-center justify-center sm:justify-start gap-2">
          <Check className="w-4 h-4 text-[#059669] shrink-0" />
          <span>Trusted by candidates &amp; engineers</span>
        </div>
        <div className="flex items-center justify-center sm:justify-center gap-2">
          <Check className="w-4 h-4 text-[#059669] shrink-0" />
          <span>Instant ATS readability &amp; keyword audit</span>
        </div>
        <div className="flex items-center justify-center sm:justify-end gap-2">
          <Check className="w-4 h-4 text-[#059669] shrink-0" />
          <span>Private – parsed locally in browser</span>
        </div>
      </div>

      {error && (
        <div className="w-full max-w-5xl mx-auto bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Instant Browser Score Result Card Centered Below */}
      <div className="w-full max-w-5xl mx-auto bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div
            className={`w-32 h-32 rounded-full border-[10px] flex flex-col items-center justify-center shrink-0 mx-auto sm:mx-0 ${
              report.score >= 80
                ? 'border-[#059669] bg-[#ECFDF5]'
                : 'border-[#2563EB] bg-[#EFF6FF]'
            }`}
          >
            <span
              className={`font-mono text-3xl font-extrabold tabular-nums leading-none ${
                report.score >= 80 ? 'text-[#059669]' : 'text-[#2563EB]'
              }`}
            >
              {report.score}
            </span>
            <span className="text-[10px] font-semibold text-[#4B5563] mt-1">
              ATS SCORE / 100
            </span>
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#111827]">
                {report.verdict} · <span className="text-[#4B5563] font-medium">{sourceLabel}</span>
              </h2>
              <span className="text-xs text-[#6B7280] tabular-nums">
                {report.wordCount} words · {report.foundSections.length}/5 sections
              </span>
            </div>
            <p className="text-sm text-[#4B5563] leading-relaxed">{report.summary}</p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('builder')}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg inline-flex items-center gap-1.5"
              >
                Fix Issues in Builder
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRunAtsScoreButton}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-lg inline-flex items-center gap-1.5"
              >
                <FileSearch className="w-3.5 h-3.5" />
                Refresh ATS Score
              </button>
              <button
                type="button"
                onClick={handleLoadBuilderResume}
                className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#374151] bg-[#F9FAFB] hover:bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to Builder
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-[#E5E7EB]">
          {report.checks.map((chk) => (
            <div
              key={chk.label}
              className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs"
            >
              <div className="flex items-start gap-2">
                {chk.pass ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
                )}
                <span className="font-medium text-[#111827]">{chk.label}</span>
              </div>
              <span
                className={`font-semibold whitespace-nowrap ${
                  chk.pass ? 'text-[#059669]' : 'text-[#B45309]'
                }`}
              >
                {chk.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Full-Edit Resume Text & Optional Target JD */}
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="ats-resume-input" className="text-xs font-semibold text-[#111827]">
              Full Resume Text Editor (add/edit text &amp; extra spaces)
            </label>
            <button
              type="button"
              onClick={handleRunAtsScoreButton}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Run ATS Score →
            </button>
          </div>
          <textarea
            id="ats-resume-input"
            rows={9}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste or edit your resume text here..."
            className="w-full p-3 text-xs sm:text-sm bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#2563EB] leading-relaxed"
          />
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 shadow-xs">
          <label htmlFor="ats-jd-input" className="block text-xs font-semibold text-[#111827] mb-2">
            Optional Job Description (Keyword Gap Check)
          </label>
          <textarea
            id="ats-jd-input"
            rows={9}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste a target job description to measure exact keyword alignment..."
            className="w-full p-3 text-xs sm:text-sm bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#2563EB] leading-relaxed"
          />
        </div>
      </div>

      {report.missingKeywords.length > 0 && (
        <div className="w-full max-w-5xl mx-auto bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 text-xs">
          <p className="font-semibold text-[#92400E] mb-2">
            Missing Job Description Keywords ({report.missingKeywords.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {report.missingKeywords.map((kw) => (
              <span
                key={kw}
                className="px-2.5 py-1 bg-white border border-[#FCD34D] rounded-md text-[#78350F] font-medium"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="w-full max-w-5xl mx-auto flex justify-end">
        <button
          type="button"
          disabled={loading}
          onClick={handleRunAiAudit}
          className="min-h-[46px] px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg inline-flex items-center gap-2 transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Running Deep AI ATS Audit...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Run Deep AI ATS Audit
            </>
          )}
        </button>
      </div>

      {aiAudit && (
        <div className="w-full max-w-5xl mx-auto bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#2563EB]" />
              <h2 className="font-display text-base font-bold text-[#111827]">
                Deep AI ATS Audit
              </h2>
            </div>
            <span className="font-mono text-2xl font-bold text-[#059669] tabular-nums">
              {aiAudit.overallScore}/100
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#F9FAFB] rounded-lg p-3">
              <p className="text-[11px] text-[#6B7280]">Completeness</p>
              <p className="font-mono text-lg font-bold text-[#111827] tabular-nums">
                {aiAudit.sectionCompleteness}%
              </p>
            </div>
            <div className="bg-[#F9FAFB] rounded-lg p-3">
              <p className="text-[11px] text-[#6B7280]">Readability</p>
              <p className="font-mono text-lg font-bold text-[#111827] tabular-nums">
                {aiAudit.readabilityScore}%
              </p>
            </div>
            <div className="bg-[#F9FAFB] rounded-lg p-3">
              <p className="text-[11px] text-[#6B7280]">Format Safety</p>
              <p className="font-mono text-lg font-bold text-[#059669] tabular-nums">
                {aiAudit.formattingSafetyScore}%
              </p>
            </div>
          </div>

          {aiAudit.layoutTraps.length > 0 && (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 text-xs text-[#92400E]">
              <strong>Layout traps flagged:</strong> {aiAudit.layoutTraps.join(' · ')}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#111827]">Top Recommendations</p>
            {aiAudit.recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-3 text-xs"
              >
                <span className="font-semibold text-[#2563EB]">
                  [{rec.priority}] {rec.section}:
                </span>{' '}
                <span className="text-[#374151]">{rec.tip}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
