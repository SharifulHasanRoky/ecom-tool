'use client';

import { useParams } from 'next/navigation';
import OrderDetailView from '@/components/OrderDetailView';

export default function Page() {
  const params = useParams<{ id: string }>();
  return <OrderDetailView id={params.id} />;
}
