import { ConcertHero } from '@/components/concerts/ConcertHero';
import { ConcertDetailsSidebar } from '@/components/concerts/ConcertDetailsSidebar';

export default function ConcertDetailsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Visual Left Pane */}
      <div className="w-full lg:w-1/2 xl:w-[55%] h-auto lg:h-screen lg:sticky lg:top-0">
        <ConcertHero />
      </div>

      {/* Information Right Pane */}
      <div className="w-full lg:w-1/2 xl:w-[45%] h-full">
        <ConcertDetailsSidebar />
      </div>
    </main>
  );
}
