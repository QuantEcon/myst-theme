import classNames from 'classnames';
import type { BreadcrumbItem } from '@myst-theme/common';
import { useNavigationProvider } from '@myst-theme/providers';
import { ChevronRightIcon, HomeIcon } from '@heroicons/react/24/solid';

/** Render a breadcrumb trail. `items` comes from `getBreadcrumbs()` */
export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const { Link } = useNavigationProvider();
  return (
    <nav aria-label="Breadcrumb" className="myst-breadcrumbs not-prose min-w-0 mr-2">
      <ol className="flex flex-wrap items-center gap-1 pl-0 my-0 list-none text-myst-text-secondary">
        {items.map((item, index) => {
          const isFirst = index === 0;
          const isLast = index === items.length - 1;
          const label = isFirst ? (
            <>
              <HomeIcon className="w-4 h-4" />
              <span className="sr-only">{item.title}</span>
            </>
          ) : (
            <span className="truncate max-w-[12rem]">{item.title}</span>
          );
          // `min-w-0` on the item and on the link or span around the title lets them shrink
          // below the title's width, so on a narrow screen the title truncates instead of
          // spilling over whatever sits beside the breadcrumbs.
          return (
            <li key={index} className="flex items-center gap-1 min-w-0">
              {!isFirst && (
                <ChevronRightIcon aria-hidden className="flex-none w-3 h-3 opacity-60" />
              )}
              {item.path && !isLast ? (
                <Link
                  prefetch="intent"
                  to={item.path}
                  className="myst-breadcrumbs-link flex items-center gap-1 min-w-0 no-underline text-inherit hover:text-myst-active"
                >
                  {label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={classNames('flex items-center min-w-0', { 'text-myst-text': isLast })}
                >
                  {label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
