'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Truck, LogOut, Package, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { clearAuth, getAccessToken, getStoredUser, initAuthFromCookies, type AuthUser } from '@/lib/auth';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initAuthFromCookies();
    const token = getAccessToken();
    if (!token) {
      router.replace('/login');
      return;
    }

    const stored = getStoredUser();
    if (stored) {
      setUser(stored);
      setLoading(false);
    }

    api
      .get('/auth/me')
      .then((res) => {
        const data = res.data;
        setUser({
          id: data.userId || data.id,
          email: data.email,
          name: data.name || stored?.name || data.email,
          role: data.role,
          tenantId: data.tenantId,
        });
      })
      .catch(() => router.replace('/login'))
      .finally(() => setLoading(false));
  }, [router]);

  function handleLogout() {
    clearAuth();
    router.push('/login');
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="inline-flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">CourierFlow BD</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 hidden sm:inline">{user?.email}</span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          Welcome, {user?.name || 'Seller'}
        </h1>
        <p className="text-gray-500 mb-8">Your courier dashboard overview</p>

        <DashboardStats />
      </main>
    </div>
  );
}

function DashboardStats() {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <StatCard icon={<Package className="w-6 h-6" />} title="Orders" description="View and manage all orders" href="#" />
      <StatCard icon={<Truck className="w-6 h-6" />} title="Tracking" description="Track parcels in real time" href="#" />
      <StatCard icon={<BarChart3 className="w-6 h-6" />} title="COD Reports" description="Monitor COD settlements" href="#" />
    </div>
  );
}

function StatCard({
  icon,
  title,
  description,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  href: string;
}) {
  return (
    <div className="bg-white rounded-xl border p-6 shadow-sm">
      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary mb-4">
        {icon}
      </div>
      <h2 className="font-semibold text-gray-900 mb-1">{title}</h2>
      <p className="text-sm text-gray-500 mb-4">{description}</p>
      <Link href={href} className="text-sm text-primary font-medium hover:underline">
        Open →
      </Link>
    </div>
  );
}
