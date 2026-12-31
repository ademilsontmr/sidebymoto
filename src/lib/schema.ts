// Structured data. It only repeats what the page shows.
import { name, type Bike } from './specs.ts';
const HOME = 'https://sidebymoto.com/';
export const ORG = { '@type': 'Organization', '@id': `${HOME}#organization`, name: 'SideByMoto', url: HOME, logo: { '@type': 'ImageObject', url: `${HOME}logo.png`, width: 512, height: 512 }, contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', url: `${HOME}contact/`, availableLanguage: 'English' } };
export const SITE = { '@type': 'WebSite', '@id': `${HOME}#website`, name: 'SideByMoto', url: HOME, inLanguage: 'en-US', publisher: { '@id': ORG['@id'] } };
const bikeUrl = (c: Bike) => `${HOME}bikes/${c.id}/`;
export const bikeRef = (c: Bike) => ({ '@type': 'Thing', name: `${c.year} ${name(c)}`, url: bikeUrl(c) });
export const listSchema = (label: string, urls: [string, string][]) => ({ '@type': 'ItemList', name: label, numberOfItems: urls.length, itemListElement: urls.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: new URL(u, HOME).href })) });
const qty = (value: number, unitCode: string) => ({ '@type': 'QuantitativeValue', value, unitCode });
/** The version we compare. The price is the maker's starting MSRP: nothing is sold here, so no seller or stock is claimed. */
export function bikeSchema(c: Bike, description: string) {
  const extra = ([['Horsepower', c.hp, 'hp'], ['Seat height', c.seatHeight, 'in'], ['Displacement', c.cc, 'cc']] as const).filter(([, v]) => v).map(([n, value, unitText]) => ({ '@type': 'PropertyValue', name: n, value, unitText }));
  return {
    '@type': ['Product', 'Motorcycle'], '@id': `${bikeUrl(c)}#bike`, url: bikeUrl(c), name: `${c.year} ${name(c)}`, description, ...(c.photo && { image: c.photo }),
    brand: { '@type': 'Brand', name: c.make }, model: c.model, vehicleConfiguration: c.version, vehicleModelDate: String(c.year), fuelType: c.power === 'electric' ? 'Electricity' : 'Gasoline',
    vehicleTransmission: c.transmission ?? undefined, wheelbase: c.wheelbase ? qty(c.wheelbase, 'INH') : undefined, weight: c.weight ? qty(c.weight, 'LBR') : undefined,
    additionalProperty: extra, mainEntityOfPage: { '@id': `${bikeUrl(c)}#webpage` },
    offers: { '@type': 'AggregateOffer', lowPrice: c.msrp, priceCurrency: 'USD' },
  };
}
