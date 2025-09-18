'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getAccessToken, getUser, logout, hasAdminAccess, setAccessToken } from '../../lib/auth';
import { toast } from '../../lib/use-toast';
import Button from '../../lib/ui/Button';
import { User } from '../../lib/types';

const navigation = [
  { name: 'Schedule', href: '/', icon: '📅' },
  { name: 'Guests', href: '/guests', icon: '👥' },
  { name: 'Rooms', href: '/rooms', icon: '🏨' },
  { name: 'Broadcast', href: '/broadcast', icon: '📢' },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // TEMPORARILY DISABLED AUTH FOR TESTING
    // Check auth on client mount
    // const token = getAccessToken();
    // const userData = getUser();
    
    // if (!token || !userData || !hasAdminAccess(userData)) {
    //   router.push('/login');
    //   return;
    // }
    
    // Mock user for testing
    const mockUser = {
      id: '1',
      email: 'admin@test.com',
      name: 'Test Admin',
      role: 'ADMIN' as const
    };
    
    // Set mock token for API calls
    setAccessToken('mock-admin-token');
    setUser(mockUser);
    setIsLoading(false);
  }, [router]);

  const handleLogout = () => {
    toast('Logged out successfully');
    logout();
  };

  // Show skeleton while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="animate-pulse">
          {/* Header skeleton */}
          <div className="bg-white shadow h-20"></div>
          {/* Nav skeleton */}
          <div className="bg-white border-b h-16"></div>
          {/* Content skeleton */}
          <div className="max-w-7xl mx-auto py-6 px-4">
            <div className="bg-white rounded-lg h-96"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect to login
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Header - Only for non-main pages and non-broadcast pages */}
      {pathname !== '/' && pathname !== '/broadcast' && (
        <>
          <header className="bg-white shadow">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center py-6">
                <div className="flex items-center">
                  <h1 className="text-3xl font-bold text-gray-900">
                    Enout Admin
                  </h1>
                </div>
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-700">
                    Welcome, {user.name || user.email}
                  </span>
                  <Button variant="danger" size="sm" onClick={handleLogout}>
                    Logout
                  </Button>
                </div>
              </div>
            </div>
          </header>

          {/* Navigation */}
          <nav className="bg-white shadow-sm border-b">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex space-x-8">
                {navigation.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                        isActive
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <span>{item.icon}</span>
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </nav>

          {/* Main Content */}
          <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
            <div className="px-4 py-6 sm:px-0">
              {children}
            </div>
          </main>
        </>
      )}

      {/* Broadcast page gets full control */}
      {pathname === '/broadcast' && children}

      {/* Main Dashboard - No header/nav for root page */}
      {pathname === '/' && children}
    </div>
  );
}
