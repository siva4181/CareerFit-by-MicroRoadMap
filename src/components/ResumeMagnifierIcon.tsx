import React from 'react';

interface ResumeMagnifierIconProps {
  className?: string;
  lensFill?: string;
}

export const ResumeMagnifierIcon: React.FC<ResumeMagnifierIconProps> = ({
  className = 'w-14 h-14 text-[#059669]',
  lensFill = '#FFFFFF',
}) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Resume document body with subtle paper tint */}
      <path
        d="M14 8H38L48 18V52C48 54.2091 46.2091 56 44 56H14C11.7909 56 10 54.2091 10 52V12C10 9.79086 11.7909 8 14 8Z"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Folded top-right corner */}
      <path
        d="M38 8V16C38 17.1046 38.8954 18 40 18H48"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Candidate header avatar + name bars */}
      <circle
        cx="19"
        cy="19"
        r="3.2"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <line
        x1="25"
        y1="17.5"
        x2="34"
        y2="17.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <line
        x1="25"
        y1="21.5"
        x2="32"
        y2="21.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />

      {/* Structured resume section lines */}
      <line
        x1="16"
        y1="29"
        x2="40"
        y2="29"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="16"
        y1="35"
        x2="33"
        y2="35"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
      <line
        x1="16"
        y1="41"
        x2="29"
        y2="41"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
      <line
        x1="16"
        y1="47"
        x2="27"
        y2="47"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />

      {/* Magnifying glass lens overlapping bottom-right of resume */}
      <circle
        cx="42.5"
        cy="42.5"
        r="11.5"
        fill={lensFill}
        stroke="currentColor"
        strokeWidth="3"
      />
      {/* Magnified resume check & highlight inside lens */}
      <path
        d="M37.8 42.7L41 45.8L47.2 39.4"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Magnifying glass handle */}
      <line
        x1="50.8"
        y1="50.8"
        x2="58.2"
        y2="58.2"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </svg>
  );
};
