import { useEffect, useState } from 'react';
import { formatPriceDeadline, formatTrajectPrice, type TrajectPrice as PriceDetails } from '@/data/traject-prices';
import { getTrajectPriceAt } from '@/lib/promo-countdown';

export function TrajectPrice({ pricing, compact = false }: { pricing: PriceDetails; compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  const currentPricing = now === null ? pricing : getTrajectPriceAt(pricing, now);

  return (
    <div className={compact ? 'mt-3' : 'mt-8'}>
      {currentPricing.originalPrice !== undefined && (
        <p className="text-sm text-muted-foreground">
          {currentPricing.introductory ? 'Oorspronkelijke pilotprijs: ' : <span className="sr-only">Oorspronkelijke totaalprijs: </span>}
          <del>{formatTrajectPrice(currentPricing.originalPrice)}</del>
        </p>
      )}
      <p className={compact ? 'mt-1 font-serif text-2xl text-primary-dark' : 'mt-2 font-serif text-5xl text-primary-dark md:text-6xl'}>
        {formatTrajectPrice(currentPricing.price)}
      </p>
      {currentPricing.validThrough && (
        <p className="mt-1 text-sm text-primary-deep">{currentPricing.introductory ? 'Introductieprijs' : 'Actieprijs'} · Geldig t/m {formatPriceDeadline(currentPricing.validThrough)}</p>
      )}
      {currentPricing.introductory && !currentPricing.validThrough && <p className="mt-1 text-sm text-primary-deep">Introductieprijs · Tijdelijk introductieaanbod voor dit nieuwe traject</p>}
    </div>
  );
}
