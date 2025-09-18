'use client';

import Link from 'next/link';
import { useSearchParams, usePathname } from 'next/navigation';
import clsx from 'clsx';

interface Tab {
  id: string;
  label: string;
  href: string;
  count?: number;
  icon?: string;
}

interface TabsBarProps {
  tabs: Tab[];
  className?: string;
}

export default function TabsBar({ tabs, className = '' }: TabsBarProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const eventId = searchParams.get('eventId');

  const getHrefWithEventId = (baseHref: string) => {
    if (!eventId) return baseHref;
    const params = new URLSearchParams();
    params.set('eventId', eventId);
    return `${baseHref}?${params.toString()}`;
  };

  return (
    <div className={clsx('border-b border-gray-200 bg-white', className)}>
      <nav className="-mb-px flex space-x-8 px-6">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;
          const href = getHrefWithEventId(tab.href);
          
          return (
            <Link
              key={tab.id}
              href={href}
              className={clsx(
                'flex items-center space-x-2 py-4 px-3 border-b-2 font-medium text-sm transition-colors whitespace-nowrap rounded-t-lg',
                isActive
                  ? 'border-blue-500 text-blue-600 bg-blue-50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              )}
            >
              {tab.icon && <span className="text-base">{tab.icon}</span>}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={clsx(
                    'inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-medium',
                    isActive
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-gray-100 text-gray-500'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
