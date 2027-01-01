export type TrajectPrice = {
  price: number;
  originalPrice?: number;
  validThrough?: string;
  introductory?: boolean;
};

export const trajectPrices = {
  bloedsuikertraject: { price: 299, originalPrice: 325, validThrough: '2027-01-31' },
  hormoontraject: { price: 620, originalPrice: 747, validThrough: '2027-01-31' },
  darmtraject: { price: 1195, originalPrice: 1794, validThrough: '2027-01-31' },
  'mommy-to-be': { price: 675, originalPrice: 750, validThrough: '2027-01-31', introductory: true },
} satisfies Record<string, TrajectPrice>;

export const formatTrajectPrice = (price: number) =>
  `€${price.toLocaleString('nl-NL')}`;

export const formatPriceDeadline = (date: string) =>
  new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`));