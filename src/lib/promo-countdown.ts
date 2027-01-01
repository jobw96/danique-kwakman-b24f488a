import { trajectPrices, type TrajectPrice } from '@/data/traject-prices';

export const promotionDeadline = trajectPrices.bloedsuikertraject.validThrough;
// De actie omvat de hele laatste Nederlandse kalenderdag (in januari: CET, UTC+1).
export const getPromotionEndsAt = (deadline: string) => Date.parse(`${deadline}T23:00:00Z`);
export const promotionEndsAt = getPromotionEndsAt(promotionDeadline);

export function getPromotionTimeLeft(now: number) {
  const secondsLeft = Math.floor((promotionEndsAt - now) / 1000);
  if (secondsLeft <= 0) return null;
  return {
    days: Math.floor(secondsLeft / 86400),
    hours: Math.floor(secondsLeft / 3600) % 24,
    minutes: Math.floor(secondsLeft / 60) % 60,
    seconds: secondsLeft % 60,
  };
}

export function getTrajectPriceAt(pricing: TrajectPrice, now: number): TrajectPrice {
  if (!pricing.validThrough || now < getPromotionEndsAt(pricing.validThrough)) return pricing;
  return { price: pricing.originalPrice ?? pricing.price };
}
