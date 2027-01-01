import { describe, expect, it } from 'vitest';
import { trajectPrices, type TrajectPrice } from '../../data/traject-prices';
import { serviceSchema } from '../seo';
import { getTrajectPriceAt } from '../promo-countdown';

describe('Traject totaalprijzen', () => {
  it('biedt het bloedsuikertraject aan voor 299 in plaats van 325', () => {
    expect(trajectPrices.bloedsuikertraject.price).toBe(299);
    expect(trajectPrices.bloedsuikertraject.originalPrice).toBe(325);
  });
  it('biedt het hormoontraject aan voor 620 in plaats van 747', () => {
    expect(trajectPrices.hormoontraject.price).toBe(620);
    expect(trajectPrices.hormoontraject.originalPrice).toBe(747);
  });
  it('biedt het darmtraject aan voor 1195 in plaats van 1794', () => {
    expect(trajectPrices.darmtraject.price).toBe(1195);
    expect(trajectPrices.darmtraject.originalPrice).toBe(1794);
  });
  it('gebruikt voor Mommy een introductieprijs van 675 in plaats van de oorspronkelijke pilotprijs van 750', () => {
    expect(trajectPrices['mommy-to-be']).toEqual({ price: 675, originalPrice: 750, validThrough: '2027-01-31', introductory: true });
  });
  it('laat alle vier actieprijzen gelden tot en met 31 januari 2027', () => {
    for (const id of ['bloedsuikertraject', 'hormoontraject', 'darmtraject', 'mommy-to-be'] as const) {
      expect(trajectPrices[id].validThrough).toBe('2027-01-31');
    }
  });
  it('toont na de actie de normale prijs zonder actiegegevens', () => {
    const expired = getTrajectPriceAt(trajectPrices.hormoontraject, Date.parse('2027-02-01T00:00:00+01:00'));
    expect(expired).toEqual({ price: 747 });
  });
  it('communiceert totale prijzen en actie-einddatums zonder maandtarief in zoekmachinegegevens', () => {
    for (const [id, pricing] of Object.entries(trajectPrices)) {
      const details: TrajectPrice = pricing;
      const schema = serviceSchema({ name: id, description: id, path: `/${id}`, price: details.price, priceValidUntil: details.validThrough });
      expect(schema.offers.price).toBe(details.price);
      expect(schema.offers).not.toHaveProperty('priceSpecification');
      expect(schema.offers.priceValidUntil).toBe('2027-01-31');
    }
  });
});