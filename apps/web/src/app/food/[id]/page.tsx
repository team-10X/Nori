import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DetailPage } from '@/features/contents/DetailPage';
import { contentMetadata } from '@/features/contents/metadata';
import { FEATURES } from '@/constants/features';
import { getLang } from '@/lib/i18n/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  if (!FEATURES.food) notFound();
  const { id } = await params;
  return contentMetadata('FOOD', id, await getLang());
}

export default function FoodDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!FEATURES.food) notFound();
  return <DetailPage category="FOOD" params={params} />;
}
