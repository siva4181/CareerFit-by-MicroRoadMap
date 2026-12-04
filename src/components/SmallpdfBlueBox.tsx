import React, { useRef, useState } from 'react';
import { AlertCircle, FileText, Loader2, Upload, X } from 'lucide-react';
import { ResumeMagnifierIcon } from './ResumeMagnifierIcon';
import { ACCEPTED_RESUME_EXTENSIONS } from '../lib/atsFileScanner';

export type ToolBoxTheme = 'royal-blue' | 'violet' | 'emerald' | 'orange';
export type ToolBoxIconVariant = 'upload-plus' | 'resume-search';

const THEME_STYLES: Record<
  ToolBoxTheme,
  {
    boxBg: string;
    boxDragBg: string;
    circleBg: string;
    circleHover: string;
    toggleActiveText: string;
    buttonAccent: string;
  }
> = {
  'royal-blue': {
    boxBg: 'bg-[#4B8BF5]',
    boxDragBg: 'bg-[#3A7BE8] ring-4 ring-white/50',
    circleBg: 'bg-[#243B6B]',
    circleHover: 'hover:bg-[#1E335E]',
    toggleActiveText: 'text-[#243B6B]',
    buttonAccent: 'text-[#2563EB]',
  },
  violet: {
    boxBg: 'bg-[#9B72F8]',
    boxDragBg: 'bg-[#8B5CF6] ring-4 ring-white/50',
    circleBg: 'bg-[#4A267E]',
    circleHover: 'hover:bg-[#3F1F6E]',
    toggleActiveText: 'text-[#4A267E]',
    buttonAccent: 'text-[#7C3AED]',
  },
  emerald: {
    boxBg: 'bg-[#2BC48A]',
    boxDragBg: 'bg-[#1EB47C] ring-4 ring-white/50',
    circleBg: 'bg-[#0F523D]',
    circleHover: 'hover:bg-[#0B4533]',
    toggleActiveText: 'text-[#0F523D]',
    buttonAccent: 'text-[#059669]',
  },
  orange: {
    boxBg: 'bg-[#F98B3B]',
    boxDragBg: 'bg-[#F27A24] ring-4 ring-white/50',
    circleBg: 'bg-[#6B2D13]',
    circleHover: 'hover:bg-[#5B250F]',
    toggleActiveText: 'text-[#6B2D13]',
    buttonAccent: 'text-[#EA580C]',
  },
};

interface SmallpdfBlueBoxProps {
  theme?: ToolBoxTheme;
  iconVariant?: ToolBoxIconVariant;
  inputMode: 'upload' | 'text';
  onInputModeChange: (mode: 'upload' | 'text') => void;
  onFileSelect: (file: File) => void | Promise<void>;
  loading?: boolean;
  loadingLabel?: string;
  chooseLabel?: string;
  dropHint?: string;
  formatHint?: string;
  statusLine?: string;
  onStatusClick?: () => void;
  textValue: string;
  onTextChange: (value: string) => void;
  textId: string;
  textLabel: string;
  textPlaceholder: string;
  textActionLabel?: string;
  onTextAction?: () => void;
  onClearText?: () => void;
  errorMessage?: string;
  onClearError?: () => void;
  ariaLabel?: string;
  accept?: string;
  compact?: boolean;
  hideModeToggle?: boolean;
}

export const SmallpdfBlueBox: React.FC<SmallpdfBlueBoxProps> = ({
  theme = 'emerald',
  inputMode,
  onInputModeChange,
  onFileSelect,
  loading = false,
  loadingLabel = 'PROCESSING...',
  dropHint = 'Drop resumes here',
  formatHint = 'PDF, Word & Image · 1 resume at a time',
  statusLine,
  onStatusClick,
  textValue,
  onTextChange,
  textId,
  textLabel,
  textPlaceholder,
  textActionLabel,
  onTextAction,
  onClearText,
  errorMessage,
  onClearError,
  ariaLabel = 'Resume input mode',
  accept = ACCEPTED_RESUME_EXTENSIONS,
  compact = false,
  hideModeToggle = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState('');

  const palette = THEME_STYLES[theme];
  const visibleError = errorMessage || localError;

  const dismissErrors = () => {
    setLocalError('');
    onClearError?.();
  };

  const processSelectedFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (loading) {
      setLocalError('A resume scan is already in progress. Please wait for it to finish.');
      return;
    }
    if (fileList.length > 1) {
      setLocalError('Please upload only one resume at a time.');
      return;
    }
    dismissErrors();
    void onFileSelect(fileList[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (inputMode !== 'upload') return;
    e.preventDefault();
    setDragActive(false);
    processSelectedFiles(e.dataTransfer.files);
  };

  return (
    <div className={compact ? 'w-full flex flex-col' : 'w-full max-w-[1060px] mx-auto'}>
      <div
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
        onDrop={handleDrop}
        className={`relative w-full rounded-xl text-white transition-colors shadow-sm overflow-hidden ${
          dragActive && inputMode === 'upload' ? palette.boxDragBg : palette.boxBg
        } ${
          compact
            ? inputMode === 'upload'
              ? 'h-[300px] sm:h-[312px] px-4 py-0 flex items-center justify-center text-center'
              : `h-[300px] sm:h-[312px] px-5 ${
                  hideModeToggle ? 'pt-4' : 'pt-14'
                } pb-4 flex flex-col`
            : inputMode === 'upload'
            ? 'h-[300px] sm:h-[312px] px-4 py-0 flex items-center justify-center text-center'
            : 'min-h-[300px] sm:min-h-[312px] px-5 sm:px-8 pt-14 pb-6 flex flex-col justify-center'
        }`}
      >
        {/* Top-Right Upload / Text Toggle */}
        {!hideModeToggle && (
          <div
            role="tablist"
            aria-label={ariaLabel}
            className="absolute top-3.5 right-3.5 inline-flex items-center p-1 rounded-lg bg-black/20 backdrop-blur-xs z-20"
          >
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'upload'}
            onClick={() => {
              dismissErrors();
              onInputModeChange('upload');
            }}
            className={`min-h-[30px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              inputMode === 'upload'
                ? `theme-preserve bg-white ${palette.toggleActiveText} shadow-xs`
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
            onClick={() => {
              dismissErrors();
              onInputModeChange('text');
            }}
            className={`min-h-[30px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              inputMode === 'text'
                ? `theme-preserve bg-white ${palette.toggleActiveText} shadow-xs`
                : 'text-white/95 hover:text-white hover:bg-white/10'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Text
          </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          multiple={false}
          accept={accept}
          className="hidden"
          onChange={(e) => {
            processSelectedFiles(e.target.files);
            e.target.value = '';
          }}
        />

        {inputMode === 'upload' ? (
          /* Big Circle touching top & bottom edges of box, with hover response and rotating ring when busy */
          <div
            role="button"
            tabIndex={0}
            aria-label={loading ? loadingLabel : dropHint}
            onClick={() => {
              if (!loading) fileInputRef.current?.click();
            }}
            onKeyDown={(e) => {
              if (!loading && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`group relative w-[300px] h-[300px] sm:w-[312px] sm:h-[312px] mx-auto rounded-full shrink-0 ${palette.circleBg} ${palette.circleHover} px-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 hover:scale-[1.018] hover:shadow-[0_0_0_6px_rgba(255,255,255,0.22)] shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white`}
          >
            {/* Rotating circular ring when actions take time */}
            {loading && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border-[4px] border-white/20 border-t-white border-r-white/75 animate-spin"
              />
            )}

            {/* Enlarged & Enhanced Resume with Magnifying Glass Circle Button */}
            <div
              aria-hidden="true"
              className="mb-3 inline-flex items-center justify-center rounded-full p-2 bg-white/15 ring-2 ring-white/35 group-hover:ring-4 group-hover:ring-white/60 group-hover:bg-white/25 transition-all duration-200 group-hover:scale-105 shadow-lg"
            >
              <div
                className={`theme-preserve ${
                  compact ? 'w-20 h-20 sm:w-24 sm:h-24' : 'w-24 h-24 sm:w-28 sm:h-28'
                } rounded-full bg-white group-hover:bg-[#F8FAFC] shadow-md flex items-center justify-center transition-transform duration-200 group-hover:scale-105`}
              >
                {loading ? (
                  <Loader2 className={`w-11 h-11 sm:w-12 sm:h-12 ${palette.buttonAccent} animate-spin`} />
                ) : (
                  <ResumeMagnifierIcon
                    className={`${
                      compact ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-14 h-14 sm:w-16 sm:h-16'
                    } ${palette.buttonAccent}`}
                  />
                )}
              </div>
            </div>

            <p className="text-sm font-bold text-white max-w-[230px]">
              {loading ? loadingLabel : dropHint}
            </p>
            <p className="mt-1 text-[11px] font-medium text-white/80 max-w-[220px]">
              {formatHint}
            </p>

            {statusLine && (
              onStatusClick ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStatusClick();
                  }}
                  className="mt-1.5 text-[11px] font-medium text-white/90 hover:text-white underline underline-offset-2 cursor-pointer truncate max-w-[220px]"
                >
                  {statusLine}
                </button>
              ) : (
                <p className="mt-1.5 text-[11px] font-medium text-white/90 truncate max-w-[220px]">
                  {statusLine}
                </p>
              )
            )}
          </div>
        ) : (
          <div
            className={
              compact
                ? 'w-full h-full flex flex-col text-left gap-2.5'
                : 'w-full max-w-4xl mx-auto text-left space-y-3'
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <label htmlFor={textId} className="text-xs font-semibold text-white">
                {textLabel}
              </label>
              <span className="text-[11px] text-white/90 tabular-nums">
                {textValue.length} chars
              </span>
            </div>

            <textarea
              id={textId}
              rows={compact ? 5 : 7}
              value={textValue}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder={textPlaceholder}
              className={`w-full p-3.5 text-sm text-[#111827] bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-white/80 leading-relaxed ${
                compact ? 'flex-1 min-h-0 resize-none' : ''
              }`}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => (onClearText ? onClearText() : onTextChange(''))}
                className="px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25 bg-black/20 rounded-md cursor-pointer transition-colors"
              >
                Clear Text
              </button>

              {onTextAction && textActionLabel && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={onTextAction}
                  className={`theme-preserve min-h-[42px] px-5 py-2 text-sm font-bold ${palette.toggleActiveText} bg-white hover:bg-[#F8FAFC] disabled:opacity-75 rounded-md shadow-sm inline-flex items-center gap-2 cursor-pointer transition-all hover:-translate-y-0.5`}
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {textActionLabel}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Clear, prominent validation & extraction error banner below box */}
      {visibleError && (
        <div
          role="alert"
          className="mt-3 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-xl px-4 py-3 text-xs sm:text-sm font-medium flex items-start justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p>{visibleError}</p>
              {inputMode === 'upload' && (
                <button
                  type="button"
                  onClick={() => {
                    dismissErrors();
                    onInputModeChange('text');
                  }}
                  className="text-xs font-semibold text-[#B91C1C] underline hover:text-[#7F1D1D] cursor-pointer"
                >
                  Switch to Text mode to paste manually →
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={dismissErrors}
            aria-label="Dismiss error"
            className="text-[#991B1B]/70 hover:text-[#991B1B] p-0.5 rounded shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

