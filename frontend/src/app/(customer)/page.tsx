import React from 'react';
import { HeroBanner } from '@/components/customer/home/hero-banner';
import { getTrendingConcert } from '@/lib/api/events';

export default async function CustomerHomePage() {
  let trendingConcert;
  try {
    trendingConcert = await getTrendingConcert();
  } catch (error) {
    console.error('Failed to fetch trending concert:', error);
  }

  return (
    <div className="flex flex-col">
      <HeroBanner concert={trendingConcert} />
    </div>
  );
}
