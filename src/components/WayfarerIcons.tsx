import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const BASE_ICON_PROPS: SVGProps<SVGSVGElement> = {
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  vectorEffect: 'non-scaling-stroke',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export function ArrowRightIcon({ className = 'h-[1.15em] w-[1.15em]', ...props }: IconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={className} {...props}>
      <path d="M3.5 10h13M11 4.5l5.5 5.5-5.5 5.5" />
    </svg>
  );
}

export function ArrowUpRightIcon({ className = 'h-[1.15em] w-[1.15em]', ...props }: IconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={className} {...props}>
      <path d="M5.5 14.5l9-9M7.5 5.5h7v7" />
    </svg>
  );
}

export function ArrowUpIcon({ className = 'h-[1.15em] w-[1.15em]', ...props }: IconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={`${className} -rotate-90`} {...props}>
      <path d="M3.5 10h13M11 4.5l5.5 5.5-5.5 5.5" />
    </svg>
  );
}

export function CheckIcon({ className = 'h-[1.15em] w-[1.15em]', ...props }: IconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={className} {...props}>
      <path d="M4 10.5l4 4 8-9" />
    </svg>
  );
}

export function CloseIcon({ className = 'h-[1.15em] w-[1.15em]', ...props }: IconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={className} {...props}>
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  );
}

export function PlusIcon({ className = 'h-[1.15em] w-[1.15em]', ...props }: IconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={className} {...props}>
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}

export function MinusIcon({ className = 'h-[1.15em] w-[1.15em]', ...props }: IconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={className} {...props}>
      <path d="M4 10h12" />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'h-[1.15em] w-[1.15em]', ...props }: IconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={className} {...props}>
      <path d="M5 7.5l5 5 5-5" />
    </svg>
  );
}

export function MenuIcon({ className = 'h-[1.15em] w-[1.15em]', ...props }: IconProps) {
  return (
    <svg {...BASE_ICON_PROPS} className={className} {...props}>
      <path d="M3 7h14M3 13h14" />
    </svg>
  );
}

export function FourPointStar({
  size = 13,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`wf-star ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function SectionLabel({
  number,
  label,
  onDark = false,
}: {
  number: string;
  label: string;
  onDark?: boolean;
}) {
  return (
    <div
      className={`wf-label-md flex items-center gap-[10px] ${
        onDark ? 'text-[#FFF4E6]' : 'text-[#1B1814]'
      }`}
    >
      <FourPointStar
        size={13}
        className={onDark ? 'bg-[#E9A779]' : 'bg-[#A4461F]'}
      />
      <span className={onDark ? 'text-[#E9A779]' : 'text-[#A4461F]'}>{number}</span>
      <span>{label}</span>
    </div>
  );
}
