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

interface EventHeaderProps {
  eventName: string;
  tabs: Tab[];
  className?: string;
}

export default function EventHeader({ eventName, tabs, className = '' }: EventHeaderProps) {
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
    <div className={clsx('bg-white border-b border-gray-200', className)}>
      {/* Event Title */}
      <div className="px-6 py-6 border-b border-gray-100">
        <h1 className="text-3xl font-bold text-gray-900">{eventName}</h1>
      </div>
      
      {/* Tabs */}
      <div className="px-6 py-4">
        <nav className="flex space-x-2">
          {tabs.map((tab) => {
            const isActive = pathname === tab.href;
            const href = getHrefWithEventId(tab.href);
            
            return (
              <Link
                key={tab.id}
                href={href}
                className={clsx(
                  'flex items-center space-x-3 px-6 py-3 rounded-xl font-semibold text-base transition-all duration-200',
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
                )}
              >
                {tab.icon && <span className="text-lg">{tab.icon}</span>}
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={clsx(
                      'inline-flex items-center justify-center px-2.5 py-1 rounded-full text-sm font-medium',
                      isActive
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200 text-gray-600'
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
    </div>
  );
}
