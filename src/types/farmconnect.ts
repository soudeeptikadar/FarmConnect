export type AppRoute =
  | '/'
  | '/login'
  | '/farmer'
  | '/marketplace'
  | '/create'
  | '/orders'
  | '/profile';

export type UserRole = 'farmer' | 'buyer' | 'admin';

export type LanguageCode = 'en' | 'hi' | 'mr' | 'pa';

export type CropName =
  | 'Desi Potato (Jyoti)'
  | 'Red Nashik Onion'
  | 'Sharbati Wheat'
  | 'Basmati Rice (1121)'
  | 'Hybrid Red Tomato'
  | 'Yellow Mustard (Sarson)'
  | 'Maize (Corn)'
  | 'Soybean';

export type QualityGrade = 'Grade A+' | 'Grade A' | 'Grade B' | 'Grade C';

export interface CropListing {
  id: string;
  crop: CropName;
  farmerName: string;
  location: string;
  grade: QualityGrade;
  quantityQtl: number;
  pricePerQtl: number;
  mandiPricePerQtl: number;
  ratingText: string;
  tagText?: string;
  harvestDate: string;
  description?: string;
  imageUrl: string;
  isOwnedByCurrentFarmer?: boolean;
}

export interface BuyerRequest {
  id: string;
  crop: CropName;
  quantityQtl: number;
  buyerName: string;
  city: string;
  pricePerQtl: number;
  pickupTiming: string;
  status: 'open' | 'sent' | 'skipped';
}

export type OrderStatus = 'pending' | 'partly' | 'filled' | 'transit' | 'completed';

export interface FarmerOffer {
  id: string;
  farmerName: string;
  location: string;
  quantityQtl: number;
  pricePerQtl: number;
  status: 'approved' | 'submitted' | 'rejected';
}

export interface SmartMatch {
  id: string;
  farmerName: string;
  village: string;
  distanceKm: number;
  matchPercent: number;
  gradeLabel: string;
  pricePerQtl: number;
  rating: string;
  requested: boolean;
}

export interface DemandOrder {
  id: string;
  crop: CropName;
  gradeLabel: string;
  buyerName: string;
  deliveryCity: string;
  status: OrderStatus;
  statusLabel: string;
  demandQtl: number;
  acceptedQtl: number;
  pricePerQtl: number;
  escrowStatus: string;
  etaLabel?: string;
  offers: FarmerOffer[];
  smartMatches: SmartMatch[];
  batchInfo: string;
  deliveredViaOtp: boolean;
}

export interface PayoutTransaction {
  id: string;
  orderId: string;
  crop: CropName;
  date: string;
  method: string;
  amount: number;
}

export interface DeviceSession {
  id: string;
  label: string;
  isCurrent: boolean;
}

export interface UserProfile {
  fullName: string;
  phone: string;
  district: string;
  village: string;
  avatarUrl: string;
  farmLocation: string;
  farmArea: string;
  primaryCrops: CropName[];
  businessName: string;
  deliveryLocations: string;
  upiId: string;
  bankLabel: string;
  notifOrderAlerts: boolean;
  notifMandiAlerts: boolean;
  devices: DeviceSession[];
}
