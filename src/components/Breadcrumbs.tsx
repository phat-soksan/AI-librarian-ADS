import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className="border-b border-stone-200/80 dark:border-stone-800/80 bg-[#FAF9F6] dark:bg-[#111113]"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-10 py-2.5">
        <ol className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400 overflow-x-auto whitespace-nowrap">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            const isFirst = idx === 0;

            return (
              <li key={`${item.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
                {idx > 0 && (
                  <ChevronRight
                    className="w-3.5 h-3.5 text-stone-400 dark:text-stone-600 shrink-0"
                    aria-hidden="true"
                  />
                )}

                {isLast || !item.onClick ? (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={`truncate max-w-[240px] ${
                      isLast
                        ? 'font-medium text-stone-900 dark:text-stone-100'
                        : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {item.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={item.onClick}
                    className="inline-flex items-center gap-1 hover:text-[#1B3B6F] dark:hover:text-[#D4A373] transition-colors truncate max-w-[200px]"
                  >
                    {isFirst && <Home className="w-3 h-3 shrink-0" aria-hidden="true" />}
                    <span className="truncate">{item.label}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
