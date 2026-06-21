import Image from 'next/image';
import { Play } from 'lucide-react';

export function ConcertHero() {
  return (
    <div className="relative w-full h-[60vh] lg:h-full flex flex-col justify-end p-8 md:p-12 overflow-hidden bg-black">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/concert_hero.png"
          alt="Concert Hero"
          fill
          priority
          className="object-cover object-center opacity-80"
        />
        {/* Dark overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/40 to-transparent" />
      </div>

      {/* Typography Content */}
      <div className="relative z-10 max-w-2xl animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="inline-block px-4 py-1.5 mb-4 rounded-full bg-primary/20 backdrop-blur-md border border-primary/30">
          <span className="text-sm font-semibold text-primary">
            Official Finale
          </span>
        </div>
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white drop-shadow-lg leading-tight">
          A night of legendary performances.
        </h1>
      </div>
    </div>
  );
}
