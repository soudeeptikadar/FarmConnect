import type { BuyerRequest, CropListing, DemandOrder, UserProfile } from '../types/farmconnect';

/** FasalSync's provisional explainable weights. Missing signals are omitted and weights renormalized. */
const WEIGHTS = {
  productCompatibility: 0.20,
  quantityFit: 0.20,
  distanceFit: 0.15,
  qualityFit: 0.15,
  priceFit: 0.15,
  deliveryFit: 0.10,
  preferenceFit: 0.05,
} as const;

type Criterion = keyof typeof WEIGHTS;
export type RankedListing = {
  listing: CropListing;
  score: number;
  reasons: string[];
  limitations: string[];
  criteria: Partial<Record<Criterion, number>>;
};
export type RankedDemand = {
  request: BuyerRequest;
  score: number;
  reasons: string[];
  limitations: string[];
  criteria: Partial<Record<Criterion, number>>;
  availableQuantityQtl: number | null;
};

const gradeValue: Record<string, number> = {
  'grade a+': 1,
  'grade a': 0.85,
  'grade b': 0.65,
  'grade c': 0.45,
};

const clean = (value: unknown) => String(value ?? '').trim().toLocaleLowerCase('en-IN').replace(/\s+/g, ' ');
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function textMatches(first: string, second: string): boolean {
  const a = clean(first).replace(/[^\p{L}\p{N} ]/gu, ' ');
  const b = clean(second).replace(/[^\p{L}\p{N} ]/gu, ' ');
  return Boolean(a && b && (a === b || a.includes(b) || b.includes(a)));
}

function savedMarkets(profile: UserProfile): string[] {
  return profile.deliveryLocations.split(/[,;]/).map((item) => item.trim()).filter(Boolean);
}

function finitePositive(value: unknown): number | null {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function weightedScore(criteria: Partial<Record<Criterion, number>>): number {
  const signals = (Object.entries(criteria) as [Criterion, number][])
    .filter(([, value]) => Number.isFinite(value) && value >= 0 && value <= 1);
  const totalWeight = signals.reduce((sum, [key]) => sum + WEIGHTS[key], 0);
  if (!totalWeight) return 0;
  const total = signals.reduce((sum, [key, value]) => sum + value * WEIGHTS[key], 0);
  return Math.round((total / totalWeight) * 100);
}

function buyerOrders(orders: DemandOrder[], profile: UserProfile): DemandOrder[] {
  const identities = [profile.businessName, profile.fullName].map(clean).filter((value) => value.length > 2);
  return orders.filter((order) =>
    (order.status === 'pending' || order.status === 'partly')
    && identities.some((identity) => clean(order.buyerName).includes(identity)),
  );
}

/** Rank active-looking catalogue entries against saved buyer crops, markets and open requests. */
export function rankBuyerListings(
  listings: CropListing[],
  orders: DemandOrder[],
  profile: UserProfile,
  isHindi = false,
  limit = 3,
): RankedListing[] {
  const crops = profile.primaryCrops.map(clean).filter(Boolean);
  const markets = savedMarkets(profile);
  const demands = buyerOrders(orders, profile);

  return listings.flatMap((listing) => {
    const quantity = finitePositive(listing.quantityQtl);
    const price = finitePositive(listing.pricePerQtl);
    if (!quantity || !price) return [];

    const matchingDemand = demands.find((order) => clean(order.crop) === clean(listing.crop));
    if (matchingDemand && clean(matchingDemand.gradeLabel) !== clean(listing.grade)) return [];
    const cropFit = crops.length ? (crops.includes(clean(listing.crop)) ? 1 : 0) : undefined;
    const marketFit = markets.length
      ? (markets.some((market) => textMatches(market, listing.location)) ? 1 : 0)
      : undefined;
    const remaining = matchingDemand ? Math.max(matchingDemand.demandQtl - matchingDemand.acceptedQtl, 0) : 0;
    if (matchingDemand && remaining > 0 && matchingDemand.pricePerQtl > 0 && price > matchingDemand.pricePerQtl) return [];

    const criteria: RankedListing['criteria'] = {};
    const reasons: string[] = [];
    const limitations: string[] = [];
    if (cropFit !== undefined) {
      criteria.productCompatibility = cropFit;
      criteria.preferenceFit = cropFit;
      if (cropFit) reasons.push(isHindi ? 'आपकी पसंद की फसल' : 'Matches a crop in your profile');
    }
    if (remaining > 0) {
      criteria.quantityFit = clamp(quantity / remaining);
      reasons.push(quantity >= remaining
        ? (isHindi ? `आपकी बची हुई ${remaining} क्विंटल मांग पूरी कर सकती है` : `Can cover your remaining ${remaining} qtl request`)
        : (isHindi ? `आपकी बची हुई मांग का ${Math.round(criteria.quantityFit * 100)}% दे सकती है` : `Can supply ${Math.round(criteria.quantityFit * 100)}% of your remaining request`));
      criteria.priceFit = matchingDemand!.pricePerQtl === 0 ? 0 : clamp(1 - price / matchingDemand!.pricePerQtl);
      criteria.qualityFit = clean(matchingDemand!.gradeLabel) === clean(listing.grade) ? 1 : 0;
      reasons.push(isHindi ? 'मांग का ग्रेड मेल खाता है' : 'Matches the grade in your request');
    } else if (finitePositive(listing.mandiPricePerQtl)) {
      const benchmark = listing.mandiPricePerQtl;
      criteria.priceFit = price <= benchmark ? 1 : clamp(1 - (price - benchmark) / benchmark);
      reasons.push(price <= benchmark
        ? (isHindi ? 'कीमत मंडी बेंचमार्क के भीतर है' : 'Asking price is at or below the mandi benchmark')
        : (isHindi ? 'कीमत मंडी बेंचमार्क से ऊपर है' : 'Price is above the mandi benchmark'));
      limitations.push(isHindi ? 'मंडी बेंचमार्क आपकी तय बजट सीमा नहीं है।' : 'The mandi benchmark is not your personal budget.');
    }
    if (marketFit !== undefined) {
      criteria.preferenceFit = cropFit === undefined ? marketFit : (cropFit + marketFit) / 2;
      if (marketFit) reasons.push(isHindi ? 'आपके पसंदीदा बाज़ार से मेल' : 'Matches a market in your profile');
    }
    const grade = gradeValue[clean(listing.grade)];
    if (!matchingDemand && grade !== undefined) {
      criteria.qualityFit = grade;
      reasons.push(isHindi ? 'गुणवत्ता ग्रेड' : `${listing.grade} quality grade`);
    }
    if (!markets.length) limitations.push(isHindi ? 'प्रोफ़ाइल में पसंदीदा डिलीवरी बाज़ार नहीं है।' : 'No preferred delivery market is saved in your profile.');
    limitations.push(isHindi ? 'दूरी का मिलान नहीं किया गया क्योंकि सटीक निर्देशांक उपलब्ध नहीं हैं।' : 'Distance was not scored because verified coordinates are not available.');
    limitations.push(isHindi ? 'उपलब्ध मात्रा का अनुमान है; इसे आरक्षित नहीं किया गया है।' : 'Availability is an estimate and has not been reserved.');

    return [{ listing, score: weightedScore(criteria), reasons, limitations: [...new Set(limitations)].slice(0, 2), criteria }];
  }).sort((a, b) => b.score - a.score || a.listing.id.localeCompare(b.listing.id)).slice(0, limit);
}

/** Rank open buyer requests for a farmer using that farmer's crop and listing information. */
export function rankFarmerRequests(
  requests: BuyerRequest[],
  listings: CropListing[],
  profile: UserProfile,
  isHindi = false,
  limit = 3,
): RankedDemand[] {
  const crops = profile.primaryCrops.map(clean).filter(Boolean);
  const markets = savedMarkets(profile);
  const owned = listings.filter((listing) => listing.isOwnedByCurrentFarmer && finitePositive(listing.quantityQtl));

  return requests.filter((request) => request.status === 'open').flatMap((request) => {
    const requested = finitePositive(request.quantityQtl);
    if (!requested) return [];
    const cropListings = owned.filter((listing) => clean(listing.crop) === clean(request.crop));
    const cropFit = crops.length ? (crops.includes(clean(request.crop)) ? 1 : 0) : (cropListings.length ? 1 : undefined);
    if (crops.length && cropFit === 0) return [];
    if (!crops.length && !cropListings.length) return [];
    const available = cropListings.reduce((sum, listing) => sum + (finitePositive(listing.quantityQtl) ?? 0), 0);
    const target = finitePositive(request.pricePerQtl);
    const askingPrice = cropListings.length ? Math.min(...cropListings.map((listing) => finitePositive(listing.pricePerQtl) ?? Infinity)) : null;
    if (askingPrice !== null && target !== null && askingPrice > target) return [];

    const criteria: RankedDemand['criteria'] = {};
    const reasons: string[] = [];
    const limitations: string[] = [];
    if (cropFit !== undefined) {
      criteria.productCompatibility = cropFit;
      if (cropFit) reasons.push(isHindi ? 'आपकी प्रोफ़ाइल की फसल से मेल' : 'Matches a crop in your profile');
    }
    if (available > 0) {
      criteria.quantityFit = clamp(available / requested);
      reasons.push(available >= requested
        ? (isHindi ? 'आपकी लिस्टिंग पूरी मांग दे सकती है' : 'Your listings can cover the requested quantity')
        : (isHindi ? `आपकी लिस्टिंग मांग का ${Math.round(criteria.quantityFit * 100)}% दे सकती है` : `Your listings can cover ${Math.round(criteria.quantityFit * 100)}% of demand`));
    }
    if (askingPrice !== null && target !== null) {
      criteria.priceFit = target === 0 ? 0 : clamp(1 - askingPrice / target);
      reasons.push(isHindi ? 'आपकी कीमत खरीदार की सीमा में है' : 'Your asking price fits the buyer target');
    }
    const marketFit = markets.length ? (markets.some((market) => textMatches(market, request.city)) ? 1 : 0) : undefined;
    if (marketFit !== undefined) {
      criteria.preferenceFit = marketFit;
      if (marketFit) reasons.push(isHindi ? 'खरीदार का बाज़ार आपकी पसंदीदा जगहों में है' : 'Buyer market is in your saved delivery locations');
    }
    if (!available) limitations.push(isHindi ? 'इस फसल की आपकी उपलब्ध मात्रा नहीं मिली।' : 'No current owned listing quantity was found for this crop.');
    limitations.push(isHindi ? 'दूरी का मिलान नहीं किया गया क्योंकि निर्देशांक उपलब्ध नहीं हैं।' : 'Distance was not scored because coordinates are not available.');
    limitations.push(isHindi ? 'खरीदार ने गुणवत्ता ग्रेड नहीं दिया है।' : 'The buyer request does not specify a quality grade.');
    limitations.push(isHindi ? 'यह सुझाव है; ऑफ़र या मात्रा अपने आप आरक्षित नहीं होती।' : 'This is a suggestion; no offer or quantity is reserved automatically.');

    return [{ request, score: weightedScore(criteria), reasons, limitations: [...new Set(limitations)].slice(0, 2), criteria, availableQuantityQtl: cropListings.length ? available : null }];
  }).sort((a, b) => b.score - a.score || a.request.id.localeCompare(b.request.id)).slice(0, limit);
}
