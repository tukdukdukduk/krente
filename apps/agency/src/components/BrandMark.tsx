import { cn } from "../lib/utils";

type BrandMarkProps = {
  className?: string;
  title?: string;
};

export function BrandMark({ className, title }: BrandMarkProps) {
  return (
    <span
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("inline-grid shrink-0 place-items-center", className)}
      role={title ? "img" : undefined}
    >
      <svg viewBox="0 0 128 128" className="h-full w-full" focusable="false">
        <path
          d="M112 4H48a14 14 0 0 0-10 4L8 38a14 14 0 0 0-4 10v32a14 14 0 0 0 4 10l30 30a14 14 0 0 0 10 4h64a12 12 0 0 0 12-12V90a10 10 0 0 0-10-10h-13a14 14 0 0 0-10 4L80 95a14 14 0 0 1-10 4H58a14 14 0 0 1-10-4L33 80a14 14 0 0 1-4-10V58a14 14 0 0 1 4-10l15-15a14 14 0 0 1 10-4h12a14 14 0 0 1 10 4l11 11a14 14 0 0 0 10 4h13a10 10 0 0 0 10-10V16a12 12 0 0 0-12-12Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}
