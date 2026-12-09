import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  CROP_META,
  INITIAL_BUYER_REQUESTS,
  INITIAL_LISTINGS,
  INITIAL_ORDERS,
  INITIAL_PROFILE,
  INITIAL_TRANSACTIONS,
} from '../data/mockData';
import {
  AppRoute,
  BuyerRequest,
  CropListing,
  CropName,
  DemandOrder,
  LanguageCode,
  PayoutTransaction,
  QualityGrade,
  UserProfile,
  UserRole,
} from '../types/farmconnect';

interface NewListingInput {
  crop: CropName;
  location: string;
  quantityQtl: number;
  grade: QualityGrade;
  pricePerQtl: number;
  harvestDate: string;
  description?: string;
  imageUrl?: string;
}

interface NewDemandInput {
  crop: CropName;
  quantityQtl: number;
  pricePerQtl: number;
  deliveryCity: string;
  gradeLabel?: string;
  buyerName?: string;
}

interface FarmConnectContextValue {
  route: AppRoute;
  queryParams: URLSearchParams;
  navigate: (to: AppRoute, params?: Record<string, string>) => void;
  language: LanguageCode;
  isHindi: boolean;
  setLanguage: (lang: LanguageCode) => void;
  toggleLanguage: () => void;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  listings: CropListing[];
  farmerListings: CropListing[];
  addCropListing: (input: NewListingInput) => void;
  updateListingPrice: (listingId: string, newPrice: number) => void;
  buyerRequests: BuyerRequest[];
  respondToBuyerRequest: (requestId: string, action: 'sent' | 'skipped') => void;
  orders: DemandOrder[];
  postDemandOrder: (input: NewDemandInput) => void;
  updateOfferStatus: (orderId: string, offerId: string, status: 'approved' | 'rejected') => void;
  submitFarmerOfferToOrder: (orderId: string, quantityQtl: number, pricePerQtl: number) => void;
  requestSmartMatch: (orderId: string, matchId: string) => void;
  confirmOrderDeliveryOtp: (orderId: string, otp: string) => boolean;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  revokeDevice: (deviceId: string) => void;
  transactions: PayoutTransaction[];
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/login',
  '/farmer',
  '/marketplace',
  '/create',
  '/orders',
  '/profile',
];

function parseRoute(pathname: string): AppRoute {
  if (VALID_ROUTES.includes(pathname as AppRoute)) {
    return pathname as AppRoute;
  }
  return '/';
}

const STORAGE_KEY = 'farmconnect_state_v1';

interface PersistedState {
  language: LanguageCode;
  currentRole: UserRole;
  listings: CropListing[];
  buyerRequests: BuyerRequest[];
  orders: DemandOrder[];
  profile: UserProfile;
}

function loadPersistedState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

const FarmConnectContext = createContext<FarmConnectContextValue | null>(null);

export const FarmConnectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => parseRoute(window.location.pathname));
  const [queryParams, setQueryParams] = useState<URLSearchParams>(
    () => new URLSearchParams(window.location.search)
  );

  const initial = loadPersistedState();
  const [language, setLanguageState] = useState<LanguageCode>(initial.language ?? 'en');
  const [currentRole, setCurrentRole] = useState<UserRole>(initial.currentRole ?? 'farmer');
  const [listings, setListings] = useState<CropListing[]>(initial.listings ?? INITIAL_LISTINGS);
  const [buyerRequests, setBuyerRequests] = useState<BuyerRequest[]>(
    initial.buyerRequests ?? INITIAL_BUYER_REQUESTS
  );
  const [orders, setOrders] = useState<DemandOrder[]>(initial.orders ?? INITIAL_ORDERS);
  const [profile, setProfile] = useState<UserProfile>(initial.profile ?? INITIAL_PROFILE);
  const [transactions] = useState<PayoutTransaction[]>(INITIAL_TRANSACTIONS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
      setQueryParams(new URLSearchParams(window.location.search));
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        language,
        currentRole,
        listings,
        buyerRequests,
        orders,
        profile,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [language, currentRole, listings, buyerRequests, orders, profile]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const navigate = useCallback((to: AppRoute, params?: Record<string, string>) => {
    const search = params ? `?${new URLSearchParams(params).toString()}` : '';
    const fullPath = `${to}${search}`;
    window.history.pushState({}, '', fullPath);
    setRoute(to);
    setQueryParams(new URLSearchParams(search));
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next = prev === 'hi' ? 'en' : 'hi';
      return next;
    });
  }, []);

  const addCropListing = useCallback(
    (input: NewListingInput) => {
      const meta = CROP_META[input.crop] ?? CROP_META['Desi Potato (Jyoti)'];
      const newLot: CropListing = {
        id: `lot-${Date.now()}`,
        crop: input.crop,
        farmerName: profile.fullName,
        location: input.location.includes(',') ? input.location : `${input.location}, MP`,
        grade: input.grade,
        quantityQtl: input.quantityQtl,
        pricePerQtl: input.pricePerQtl,
        mandiPricePerQtl: meta.defaultMandiRate,
        ratingText: '4.9 ★ (New Listing)',
        tagText: 'Just Listed',
        harvestDate: input.harvestDate,
        description: input.description,
        imageUrl: input.imageUrl || meta.img,
        isOwnedByCurrentFarmer: true,
      };
      setListings((prev) => [newLot, ...prev]);
    },
    [profile.fullName]
  );

  const updateListingPrice = useCallback((listingId: string, newPrice: number) => {
    const safePrice = Math.max(100, newPrice);
    setListings((prev) =>
      prev.map((item) => (item.id === listingId ? { ...item, pricePerQtl: safePrice } : item))
    );
  }, []);

  const respondToBuyerRequest = useCallback(
    (requestId: string, action: 'sent' | 'skipped') => {
      setBuyerRequests((prev) =>
        prev.map((req) => (req.id === requestId ? { ...req, status: action } : req))
      );
    },
    []
  );

  const postDemandOrder = useCallback((input: NewDemandInput) => {
    const orderNum = Math.floor(4830 + Math.random() * 160);
    const id = `FC-ORD-${orderNum}`;
    const newOrder: DemandOrder = {
      id,
      crop: input.crop,
      gradeLabel: input.gradeLabel || 'Grade A',
      buyerName: `${input.buyerName || 'FreshMart Retail'} • ${input.deliveryCity}`,
      deliveryCity: input.deliveryCity,
      status: 'pending',
      statusLabel: 'Pending',
      demandQtl: input.quantityQtl,
      acceptedQtl: 0,
      pricePerQtl: input.pricePerQtl,
      escrowStatus: `Escrow Payment: Held (₹${(input.quantityQtl * input.pricePerQtl).toLocaleString('en-IN')})`,
      batchInfo: `Awaiting farmer offers • ${input.deliveryCity}`,
      deliveredViaOtp: false,
      offers: [],
      smartMatches: [
        {
          id: `sm-${Date.now()}-1`,
          farmerName: 'Prakash Shinde',
          village: 'Pimpalgaon',
          distanceKm: 42,
          matchPercent: 98,
          gradeLabel: 'Grade A Fit',
          pricePerQtl: Math.max(100, input.pricePerQtl - 10),
          rating: '4.9 ★ Reliable',
          requested: false,
        },
        {
          id: `sm-${Date.now()}-2`,
          farmerName: 'Ramesh Patel',
          village: 'Sanwer, Indore',
          distanceKm: 54,
          matchPercent: 95,
          gradeLabel: 'Grade A Fit',
          pricePerQtl: input.pricePerQtl,
          rating: '4.8 ★ Reliable',
          requested: false,
        },
      ],
    };

    const newReq: BuyerRequest = {
      id: `req-${Date.now()}`,
      crop: input.crop,
      quantityQtl: input.quantityQtl,
      buyerName: input.buyerName || 'FreshMart Retail',
      city: input.deliveryCity,
      pricePerQtl: input.pricePerQtl,
      pickupTiming: 'Pickup in 3 Days',
      status: 'open',
    };

    setOrders((prev) => [newOrder, ...prev]);
    setBuyerRequests((prev) => [newReq, ...prev]);
  }, []);

  const updateOfferStatus = useCallback(
    (orderId: string, offerId: string, status: 'approved' | 'rejected') => {
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          let addedQty = 0;
          const updatedOffers = order.offers.map((offer) => {
            if (offer.id !== offerId) return offer;
            if (status === 'approved' && offer.status !== 'approved') {
              addedQty = offer.quantityQtl;
            }
            return { ...offer, status };
          });
          const nextAccepted = Math.min(order.demandQtl, order.acceptedQtl + addedQty);
          const nextStatus =
            nextAccepted >= order.demandQtl && order.status !== 'transit' && order.status !== 'completed'
              ? 'filled'
              : nextAccepted > 0 && order.status === 'pending'
                ? 'partly'
                : order.status;
          const nextStatusLabel =
            nextStatus === 'filled'
              ? 'Filled'
              : nextStatus === 'partly'
                ? 'Partly Filled'
                : order.statusLabel;

          return {
            ...order,
            acceptedQtl: nextAccepted,
            status: nextStatus,
            statusLabel: nextStatusLabel,
            offers: updatedOffers,
          };
        })
      );
    },
    []
  );

  const submitFarmerOfferToOrder = useCallback(
    (orderId: string, quantityQtl: number, pricePerQtl: number) => {
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          const newOffer = {
            id: `off-${Date.now()}`,
            farmerName: `${profile.fullName} (You)`,
            location: `${profile.district.split(',')[0]}, MP`,
            quantityQtl,
            pricePerQtl,
            status: 'submitted' as const,
          };
          return {
            ...order,
            offers: [...order.offers, newOffer],
          };
        })
      );
    },
    [profile.district, profile.fullName]
  );

  const requestSmartMatch = useCallback((orderId: string, matchId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          smartMatches: order.smartMatches.map((m) =>
            m.id === matchId ? { ...m, requested: true } : m
          ),
        };
      })
    );
  }, []);

  const confirmOrderDeliveryOtp = useCallback((orderId: string, otp: string): boolean => {
    if (!/^\d{4}$/.test(otp.trim())) {
      return false;
    }
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const escrowAmount = (order.acceptedQtl || order.demandQtl) * order.pricePerQtl;
        return {
          ...order,
          deliveredViaOtp: true,
          status: 'completed',
          statusLabel: 'Completed',
          escrowStatus: `Escrow Payment: Released (₹${escrowAmount.toLocaleString('en-IN')})`,
        };
      })
    );
    return true;
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const revokeDevice = useCallback((deviceId: string) => {
    setProfile((prev) => ({
      ...prev,
      devices: prev.devices.filter((d) => d.id !== deviceId),
    }));
  }, []);

  const farmerListings = listings.filter((l) => l.isOwnedByCurrentFarmer);

  return (
    <FarmConnectContext.Provider
      value={{
        route,
        queryParams,
        navigate,
        language,
        isHindi: language === 'hi',
        setLanguage,
        toggleLanguage,
        currentRole,
        setCurrentRole,
        listings,
        farmerListings,
        addCropListing,
        updateListingPrice,
        buyerRequests,
        respondToBuyerRequest,
        orders,
        postDemandOrder,
        updateOfferStatus,
        submitFarmerOfferToOrder,
        requestSmartMatch,
        confirmOrderDeliveryOtp,
        profile,
        updateProfile,
        revokeDevice,
        transactions,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </FarmConnectContext.Provider>
  );
};

export function useFarmConnect(): FarmConnectContextValue {
  const ctx = useContext(FarmConnectContext);
  if (!ctx) {
    throw new Error('useFarmConnect must be used inside FarmConnectProvider');
  }
  return ctx;
}
