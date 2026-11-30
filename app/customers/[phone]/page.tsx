'use client';

import { useParams } from 'next/navigation';
import CustomerDetailView from '@/components/CustomerDetailView';

export default function Page() {
  const params = useParams<{ phone: string }>();
  return <CustomerDetailView phone={params.phone} />;
}
