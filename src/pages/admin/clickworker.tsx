import Head from 'next/head';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useRequireAdmin } from '@/contexts/AdminAuthContext';

export default function ClickworkerPage() {
  const { isLoading, isAuthenticated } = useRequireAdmin();

  if (isLoading || !isAuthenticated) {
    return <AdminLayout><p className="text-gray-300" role="status">Loading...</p></AdminLayout>;
  }

  return (
    <AdminLayout>
      <Head><title>Clickworker | ORC Admin</title></Head>
      <header className="border-b border-gray-700 pb-5">
        <h1 className="text-2xl font-bold text-white">Clickworker</h1>
        <p className="mt-2 text-sm text-amber-300">Not connected</p>
      </header>
      <dl className="mt-6 max-w-2xl divide-y divide-gray-700 text-sm">
        <div className="flex flex-wrap justify-between gap-3 py-4">
          <dt className="text-gray-400">Integration status</dt>
          <dd className="text-white">Pending implementation</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-3 py-4">
          <dt className="text-gray-400">Campaign synchronization</dt>
          <dd className="text-white">Unavailable</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-3 py-4">
          <dt className="text-gray-400">Automatic payouts</dt>
          <dd className="text-white">Disabled</dd>
        </div>
      </dl>
    </AdminLayout>
  );
}
