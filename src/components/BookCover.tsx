import { useState } from 'react';
import type { CoverMotif, LibraryBook } from '../data/catalog';

interface BookCoverProps {
  book: LibraryBook;
  size?: 'sm' | 'md' | 'lg';
}

function MotifGlyph({
  motif,
  color,
  sizeClass = 'w-14 h-14',
}: {
  motif: CoverMotif;
  color: string;
  sizeClass?: string;
}) {
  switch (motif) {
    case 'astrolabe':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <circle cx="40" cy="40" r="30" stroke={color} strokeWidth="1.2" />
          <circle cx="40" cy="40" r="20" stroke={color} strokeWidth="0.9" strokeDasharray="3 3" />
          <ellipse cx="40" cy="40" rx="28" ry="12" transform="rotate(-24 40 40)" stroke={color} strokeWidth="1" />
          <line x1="40" y1="6" x2="40" y2="74" stroke={color} strokeWidth="0.9" />
          <line x1="6" y1="40" x2="74" y2="40" stroke={color} strokeWidth="0.9" />
          <circle cx="40" cy="40" r="3" fill={color} />
        </svg>
      );
    case 'botanical':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <path d="M40 70V16" stroke={color} strokeWidth="1.2" />
          <path d="M40 52C26 48 20 36 22 24C34 26 40 38 40 52Z" stroke={color} strokeWidth="1.1" />
          <path d="M40 42C54 38 60 26 58 14C46 16 40 28 40 42Z" stroke={color} strokeWidth="1.1" />
          <path d="M40 62C30 60 24 54 24 46" stroke={color} strokeWidth="1" />
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <path d="M18 68V36C18 23.85 27.85 14 40 14C52.15 14 62 23.85 62 36V68" stroke={color} strokeWidth="1.2" />
          <path d="M27 68V38C27 30.82 32.82 25 40 25C47.18 25 53 30.82 53 38V68" stroke={color} strokeWidth="1" />
          <line x1="12" y1="68" x2="68" y2="68" stroke={color} strokeWidth="1.2" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <path d="M12 28C22 22 30 34 40 28C50 22 58 34 68 28" stroke={color} strokeWidth="1.2" />
          <path d="M12 40C22 34 30 46 40 40C50 34 58 46 68 40" stroke={color} strokeWidth="1.2" />
          <path d="M12 52C22 46 30 58 40 52C50 46 58 58 68 52" stroke={color} strokeWidth="1.2" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <circle cx="40" cy="40" r="28" stroke={color} strokeWidth="1.2" />
          <polygon points="40,14 45,35 66,40 45,45 40,66 35,45 14,40 35,35" stroke={color} strokeWidth="1.1" />
          <circle cx="40" cy="40" r="3" fill={color} />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <polygon points="40,14 66,62 14,62" stroke={color} strokeWidth="1.2" />
          <polygon points="40,26 54,54 26,54" stroke={color} strokeWidth="0.9" />
          <line x1="8" y1="44" x2="31" y2="38" stroke={color} strokeWidth="1" />
          <line x1="49" y1="38" x2="72" y2="32" stroke={color} strokeWidth="1" />
          <line x1="51" y1="43" x2="72" y2="48" stroke={color} strokeWidth="1" />
        </svg>
      );
    case 'folio':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <rect x="18" y="14" width="44" height="52" stroke={color} strokeWidth="1.2" />
          <rect x="24" y="20" width="32" height="40" stroke={color} strokeWidth="0.9" />
          <line x1="30" y1="30" x2="50" y2="30" stroke={color} strokeWidth="1" />
          <line x1="30" y1="38" x2="50" y2="38" stroke={color} strokeWidth="1" />
          <line x1="30" y1="46" x2="42" y2="46" stroke={color} strokeWidth="1" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <path
            d="M48 16C35.85 17.5 27 27.8 27 40C27 52.2 35.85 62.5 48 64C37.5 67 24 61 19.5 50C15 39 20 25.5 31 20C36.5 17.2 42.5 15.8 48 16Z"
            stroke={color}
            strokeWidth="1.2"
          />
          <circle cx="54" cy="28" r="1.8" fill={color} />
          <circle cx="60" cy="40" r="1.2" fill={color} />
          <circle cx="52" cy="52" r="1.5" fill={color} />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <line x1="40" y1="10" x2="40" y2="20" stroke={color} strokeWidth="1.2" />
          <path d="M28 24H52L56 32V54L50 62H30L24 54V32L28 24Z" stroke={color} strokeWidth="1.2" />
          <line x1="24" y1="32" x2="56" y2="32" stroke={color} strokeWidth="0.9" />
          <line x1="24" y1="54" x2="56" y2="54" stroke={color} strokeWidth="0.9" />
          <circle cx="40" cy="43" r="4.5" stroke={color} strokeWidth="1.1" />
        </svg>
      );
    case 'key':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <circle cx="28" cy="40" r="12" stroke={color} strokeWidth="1.2" />
          <circle cx="28" cy="40" r="5" stroke={color} strokeWidth="0.9" />
          <line x1="40" y1="40" x2="66" y2="40" stroke={color} strokeWidth="1.2" />
          <line x1="56" y1="40" x2="56" y2="50" stroke={color} strokeWidth="1.2" />
          <line x1="63" y1="40" x2="63" y2="48" stroke={color} strokeWidth="1.2" />
        </svg>
      );
    case 'quill':
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <path d="M58 14C42 18 30 30 24 50L18 66L34 60C52 54 62 40 58 14Z" stroke={color} strokeWidth="1.2" />
          <line x1="18" y1="66" x2="52" y2="22" stroke={color} strokeWidth="1" />
          <line x1="28" y1="66" x2="62" y2="66" stroke={color} strokeWidth="1" />
        </svg>
      );
    case 'columns':
    default:
      return (
        <svg viewBox="0 0 80 80" className={`${sizeClass} opacity-85 shrink-0`} fill="none">
          <line x1="16" y1="18" x2="64" y2="18" stroke={color} strokeWidth="1.3" />
          <line x1="16" y1="64" x2="64" y2="64" stroke={color} strokeWidth="1.3" />
          <rect x="22" y="22" width="7" height="38" stroke={color} strokeWidth="1" />
          <rect x="36.5" y="22" width="7" height="38" stroke={color} strokeWidth="1" />
          <rect x="51" y="22" width="7" height="38" stroke={color} strokeWidth="1" />
        </svg>
      );
  }
}

export function BookCover({ book, size = 'md' }: BookCoverProps) {
  const [imageFailed, setImageFailed] = useState(false);

  const showGeneratedImage = Boolean(book.coverImage) && !imageFailed;

  if (showGeneratedImage) {
    return (
      <div className="relative w-full aspect-[3/4] overflow-hidden bg-stone-200 border border-stone-200/80">
        <img
          src={book.coverImage}
          alt={`Cover edition of ${book.title}`}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const isSmall = size === 'sm';
  const titleSizeClass = isSmall
    ? 'text-xs leading-tight line-clamp-3'
    : size === 'lg'
      ? 'text-2xl leading-tight'
      : 'text-lg leading-snug';
  const glyphSizeClass = isSmall ? 'w-7 h-7' : 'w-14 h-14';

  return (
    <div
      className={`relative w-full aspect-[3/4] overflow-hidden ${isSmall ? 'p-1.5' : 'p-4'} flex flex-col justify-between select-none border border-black/10`}
      style={{
        backgroundColor: book.coverPalette.bg,
        color: book.coverPalette.ink,
      }}
    >
      {/* Fine-press interior framing rule */}
      <div
        className={`w-full h-full border ${isSmall ? 'p-1.5' : 'p-3.5'} flex flex-col justify-between min-h-0`}
        style={{ borderColor: `${book.coverPalette.accent}66` }}
      >
        <div className="flex items-center justify-between gap-1">
          <span
            className={`font-mono ${isSmall ? 'text-[7px]' : 'text-[10px]'} tracking-widest uppercase truncate`}
            style={{ color: book.coverPalette.accent }}
          >
            {book.callNumber}
          </span>
          <span
            className={`font-mono ${isSmall ? 'text-[7px]' : 'text-[10px]'} tabular-nums shrink-0`}
            style={{ color: book.coverPalette.accent }}
          >
            {book.year}
          </span>
        </div>

        <div className={`my-auto ${isSmall ? 'py-1 gap-1.5' : 'py-3 gap-3'} flex flex-col items-center text-center min-w-0`}>
          <MotifGlyph
            motif={book.coverMotif}
            color={book.coverPalette.accent}
            sizeClass={glyphSizeClass}
          />
          <h4 className={`font-serif font-semibold text-balance w-full ${titleSizeClass}`}>
            {book.title.split(':')[0]}
          </h4>
        </div>

        <div className={`${isSmall ? 'pt-1' : 'pt-2'} border-t text-center`} style={{ borderColor: `${book.coverPalette.accent}44` }}>
          <p className={`${isSmall ? 'text-[8px]' : 'text-[11px]'} tracking-wide opacity-85 truncate`}>
            {book.author}
          </p>
        </div>
      </div>
    </div>
  );
}
