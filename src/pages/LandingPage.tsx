import React, { useEffect, useMemo, useState } from 'react';
import heroHarvest from '../assets/images/hero-harvest.png';
import heroMarketplace from '../assets/images/hero-marketplace.png';
import heroFarmland from '../assets/images/hero-farmland.png';
import { LandingGeminiAssistant } from '../components/LandingGeminiAssistant';
import { MaterialIcon } from '../components/MaterialIcon';
import { SafeImage } from '../components/SafeImage';
import { useFarmConnect } from '../context/FarmConnectContext';

type HeroCopy = { en: string; hi: string };
type HeroAction = { label: HeroCopy; path: '/marketplace' | '/login'; role?: 'farmer' | 'buyer' };
type HeroSlide = {
  image: string;
  kicker: HeroCopy;
  title: HeroCopy;
  accent: HeroCopy;
  description: HeroCopy;
  proof: [HeroCopy, HeroCopy, HeroCopy];
  noteLabel: HeroCopy;
  note: HeroCopy;
  icon: string;
  primary: HeroAction;
  secondary: HeroAction;
};

const HERO_SLIDES: HeroSlide[] = [
  {
    image: heroHarvest,
    kicker: { en: 'A MARKETPLACE THAT STARTS AT THE SOURCE', hi: 'खेत से शुरू होने वाला बाज़ार' },
    title: { en: 'Good food begins', hi: 'अच्छी उपज की शुरुआत' },
    accent: { en: 'closer to the farm.', hi: 'खेत के करीब से।' },
    description: {
      en: 'Explore produce shared by farmers, compare the details, and choose what works for your business.',
      hi: 'किसानों की उपज देखें, उसकी जानकारी की तुलना करें और अपने व्यवसाय के लिए सही विकल्प चुनें।',
    },
    proof: [
      { en: 'Direct listings', hi: 'सीधी लिस्टिंग' },
      { en: 'Clear details', hi: 'स्पष्ट जानकारी' },
      { en: 'Your choice', hi: 'आपकी पसंद' },
    ],
    noteLabel: { en: 'FOR BUYERS', hi: 'खरीदारों के लिए' },
    note: { en: 'Browse harvests and choose with confidence.', hi: 'उपज देखें और भरोसे के साथ चुनें।' },
    icon: 'storefront',
    primary: { label: { en: 'Explore produce', hi: 'उपज देखें' }, path: '/marketplace' },
    secondary: { label: { en: 'Join as a farmer', hi: 'किसान के रूप में जुड़ें' }, path: '/login', role: 'farmer' },
  },
  {
    image: heroMarketplace,
    kicker: { en: 'BUILT AROUND THE PEOPLE WHO GROW', hi: 'उगाने वाले किसानों के लिए' },
    title: { en: 'Your harvest,', hi: 'आपकी उपज,' },
    accent: { en: 'your marketplace.', hi: 'आपका बाज़ार।' },
    description: {
      en: 'Share what is ready to sell with clear quantities, prices, grades, and locations. Review buyer interest on your terms.',
      hi: 'तैयार उपज की मात्रा, कीमत, गुणवत्ता और स्थान साझा करें। खरीदारों की रुचि अपनी शर्तों पर देखें।',
    },
    proof: [
      { en: 'Set your details', hi: 'जानकारी तय करें' },
      { en: 'Manage availability', hi: 'उपलब्धता संभालें' },
      { en: 'Review offers', hi: 'ऑफ़र देखें' },
    ],
    noteLabel: { en: 'FOR FARMERS', hi: 'किसानों के लिए' },
    note: { en: 'Share what is ready to sell, on your terms.', hi: 'तैयार उपज अपनी शर्तों पर साझा करें।' },
    icon: 'agriculture',
    primary: { label: { en: 'Join as a farmer', hi: 'किसान के रूप में जुड़ें' }, path: '/login', role: 'farmer' },
    secondary: { label: { en: 'Browse the marketplace', hi: 'बाज़ार देखें' }, path: '/marketplace' },
  },
  {
    image: heroFarmland,
    kicker: { en: 'MAKE THE CONNECTION THAT FITS', hi: 'सही ज़रूरत से जुड़ें' },
    title: { en: 'Find the right', hi: 'अपनी उपज के लिए' },
    accent: { en: 'market for your crop.', hi: 'सही बाज़ार खोजें।' },
    description: {
      en: 'Buyers can post what they need. Farmers can discover requests and submit offers for consideration.',
      hi: 'खरीदार अपनी ज़रूरत पोस्ट कर सकते हैं। किसान अनुरोध देखकर विचार के लिए ऑफ़र भेज सकते हैं।',
    },
    proof: [
      { en: 'Post a requirement', hi: 'मांग पोस्ट करें' },
      { en: 'Discover requests', hi: 'अनुरोध खोजें' },
      { en: 'Review offers', hi: 'ऑफ़र देखें' },
    ],
    noteLabel: { en: 'A CLEARER WAY TO CONNECT', hi: 'जुड़ने का बेहतर तरीका' },
    note: { en: 'You stay in control of every decision.', hi: 'हर फ़ैसला आपके हाथ में रहता है।' },
    icon: 'handshake',
    primary: { label: { en: 'Join as a buyer', hi: 'खरीदार के रूप में जुड़ें' }, path: '/login', role: 'buyer' },
    secondary: { label: { en: 'See available produce', hi: 'उपलब्ध उपज देखें' }, path: '/marketplace' },
  },
];

export const LandingPage: React.FC = () => {
  const { navigate, isHindi, toggleLanguage, showToast, listings, buyerRequests, currentRole, profile } = useFarmConnect();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [journeyTab, setJourneyTab] = useState<'farmer' | 'buyer'>('farmer');
  const [activeHero, setActiveHero] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroFocused, setHeroFocused] = useState(false);
  const heroSlide = HERO_SLIDES[activeHero];
  const featuredListings = listings.slice(0, 4);
  const buyerRecommendations = useMemo(() => {
    const preferredCrops = profile.primaryCrops;
    const preferredLocations = profile.deliveryLocations
      .split(/[,;]/)
      .map((location) => location.trim().toLowerCase())
      .filter(Boolean);

    return listings
      .map((listing) => {
        const reasons: string[] = [];
        const cropMatch = preferredCrops.includes(listing.crop);
        const baseLocation = listing.location.split(',')[0].trim().toLowerCase();
        const locationMatch = preferredLocations.some(
          (location) => location.includes(baseLocation) || baseLocation.includes(location),
        );
        const priceMatch = listing.pricePerQtl <= listing.mandiPricePerQtl;
        let score = 50;
        if (cropMatch) { score += 25; reasons.push(isHindi ? 'आपकी पसंद की फसल' : 'Preferred crop'); }
        if (locationMatch) { score += 10; reasons.push(isHindi ? 'आपके पसंदीदा बाज़ार के पास' : 'Preferred delivery market'); }
        if (priceMatch) { score += 10; reasons.push(isHindi ? 'मंडी बेंचमार्क से कम' : 'Below mandi benchmark'); }
        if (listing.grade === 'Grade A+' || listing.grade === 'Grade A') {
          score += 5;
          reasons.push(isHindi ? 'उच्च गुणवत्ता ग्रेड' : 'High quality grade');
        }
        return { listing, score: Math.min(score, 100), reasons };
      })
      .sort((left, right) => right.score - left.score)
      .slice(0, 3);
  }, [listings, profile.primaryCrops, profile.deliveryLocations, isHindi]);

  const farmerRecommendations = useMemo(() => {
    const preferredCrops = profile.primaryCrops;
    const preferredMarkets = profile.deliveryLocations.toLowerCase();
    return buyerRequests
      .filter((request) => request.status === 'open')
      .map((request) => {
        const reasons: string[] = [];
        const cropMatch = preferredCrops.includes(request.crop);
        const marketMatch = preferredMarkets.includes(request.city.toLowerCase());
        const ownedListing = listings.find((listing) => listing.crop === request.crop && listing.isOwnedByCurrentFarmer);
        const priceMatch = Boolean(ownedListing && request.pricePerQtl >= ownedListing.pricePerQtl);
        let score = 45;
        if (cropMatch) { score += 30; reasons.push(isHindi ? 'आपकी फसल से मेल' : 'Crop you grow'); }
        if (marketMatch) { score += 10; reasons.push(isHindi ? 'आपके बाज़ार के पास' : 'Preferred market'); }
        if (priceMatch) { score += 10; reasons.push(isHindi ? 'खरीदार का लक्ष्य मूल्य अच्छा' : 'Buyer target meets your price'); }
        if (request.quantityQtl >= 50) score += 5;
        return { request, score: Math.min(score, 100), reasons };
      })
      .sort((left, right) => right.score - left.score)
      .slice(0, 3);
  }, [buyerRequests, listings, profile.primaryCrops, profile.deliveryLocations, isHindi]);
  const assistantContext = currentRole === 'buyer'
    ? `Recommended listings: ${buyerRecommendations.map(({ listing, score }) => `${listing.crop} from ${listing.location}, ₹${listing.pricePerQtl}/qtl, ${score}% match`).join('; ')}`
    : `Open buyer requests: ${farmerRecommendations.map(({ request, score }) => `${request.crop}, ${request.quantityQtl} qtl in ${request.city}, buyer target ₹${request.pricePerQtl}/qtl, ${score}% match`).join('; ')}`;

  useEffect(() => {
    if (heroPaused || heroFocused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveHero((current) => (current + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [heroPaused, heroFocused, activeHero]);

  const openHeroAction = (action: HeroAction) => {
    navigate(action.path, action.role ? { role: action.role } : undefined);
  };

  const showHeroSlide = (index: number) => {
    setActiveHero((index + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleToggleLang = () => {
    const nextHindi = !isHindi;
    toggleLanguage();
    showToast(nextHindi ? 'भाषा हिन्दी में बदली गई' : 'Language switched to English');
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-background">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-light-surface-container-lowest border-b border-light-outline-variant/60">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => scrollToSection('top')}
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md cursor-pointer shrink-0"
          >
            <span className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center">
              <MaterialIcon name="eco" className="text-[22px]" />
            </span>
            <span className="font-headline text-title-lg text-light-on-surface tracking-tight whitespace-nowrap">
              FarmConnect
            </span>
          </button>

          {/* Desktop Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4">
            <button
              type="button"
              onClick={() => scrollToSection('top')}
              className="text-label-lg text-light-primary font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isHindi ? 'होम' : 'Home'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/marketplace')}
              className="text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isHindi ? 'बाज़ार' : 'Marketplace'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('matching-recommendations')}
              className="text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isHindi ? 'मैच' : 'Matches'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isHindi ? 'कैसे काम करता है' : 'How It Works'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isHindi ? 'हमारे बारे में' : 'About Us'}
            </button>
          </nav>

          {/* Actions: Language + Login/Register + Mobile Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              id="lang-toggle"
              type="button"
              onClick={handleToggleLang}
              aria-label="Switch language to Hindi"
              className="hidden sm:inline-flex min-h-[40px] px-3 rounded-full border border-light-outline-variant bg-light-surface-container-low text-label-md text-light-on-surface hover:bg-light-secondary-container transition-colors duration-state-change items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <MaterialIcon name="translate" className="text-[16px] text-light-primary" />
              <span className="text-label-md">{isHindi ? 'हिं / EN' : 'EN / हिं'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/login')}
              className="min-h-[44px] px-4 py-2 rounded-md bg-light-primary text-light-on-primary hover:bg-forest-green/90 transition-colors duration-state-change inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="text-label-md">{isHindi ? 'लॉगिन / रजिस्टर' : 'Login / Register'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-11 h-11 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center cursor-pointer"
            >
              <MaterialIcon name={mobileMenuOpen ? 'close' : 'menu'} className="text-[22px]" />
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-light-outline-variant/60 bg-light-surface-container-lowest px-4 py-3">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => scrollToSection('top')}
                className="min-h-[44px] px-3 rounded-md bg-light-secondary-container text-light-on-secondary-container text-label-lg flex items-center text-left cursor-pointer"
              >
                {isHindi ? 'होम' : 'Home'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/marketplace');
                }}
                className="min-h-[44px] px-3 rounded-md text-light-on-surface hover:bg-light-surface-container-low text-label-lg flex items-center text-left cursor-pointer"
              >
                {isHindi ? 'बाज़ार' : 'Marketplace'}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('matching-recommendations')}
                className="min-h-[44px] px-3 rounded-md text-light-on-surface hover:bg-light-surface-container-low text-label-lg flex items-center text-left cursor-pointer"
              >
                {isHindi ? 'मैच और सुझाव' : 'Matches & recommendations'}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="min-h-[44px] px-3 rounded-md text-light-on-surface hover:bg-light-surface-container-low text-label-lg flex items-center text-left cursor-pointer"
              >
                {isHindi ? 'कैसे काम करता है' : 'How It Works'}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('about')}
                className="min-h-[44px] px-3 rounded-md text-light-on-surface hover:bg-light-surface-container-low text-label-lg flex items-center text-left cursor-pointer"
              >
                {isHindi ? 'हमारे बारे में' : 'About Us'}
              </button>
            </nav>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Demo access sits above the hero for quick first-time exploration */}
        <section aria-label="Try Demo Accounts" className="fc-demo-wrap">
          <div className="fc-demo-bar">
            <div>
              <h2>{isHindi ? 'डेमो खाते आज़माएं' : 'Try Demo Accounts'}</h2>
              <p>{isHindi ? 'किसान या खरीदार का अनुभव तुरंत देखें।' : 'Step into the Farmer or Buyer experience.'}</p>
            </div>
            <div className="fc-demo-actions">
              <button type="button" onClick={() => navigate('/login', { role: 'farmer' })}>
                <MaterialIcon name="agriculture" className="text-[19px]" />
                {isHindi ? 'किसान डेमो' : 'Farmer Demo'}
              </button>
              <button type="button" onClick={() => navigate('/login', { role: 'buyer' })}>
                <MaterialIcon name="storefront" className="text-[19px]" />
                {isHindi ? 'खरीदार डेमो' : 'Buyer Demo'}
              </button>
            </div>
          </div>
        </section>

        {/* FasalSync-inspired photo carousel hero */}
        <section className="fc-hero-wrap" aria-label={isHindi ? 'FarmConnect परिचय' : 'FarmConnect introduction'}>
          <div
            className="fc-hero"
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
            onFocusCapture={() => setHeroFocused(true)}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeroFocused(false);
            }}
          >
            <div
              key={heroSlide.image}
              className="fc-hero__image"
              style={{ backgroundImage: `url("${heroSlide.image}")` }}
              role="img"
              aria-label={isHindi ? 'खेत और ताज़ी उपज का दृश्य' : 'A farm and fresh produce'}
            />
            <div className="fc-hero__shade" aria-hidden="true" />
            <div className="fc-hero__content" key={`${activeHero}-${isHindi ? 'hi' : 'en'}`}>
              <p className="fc-hero__eyebrow">{isHindi ? heroSlide.kicker.hi : heroSlide.kicker.en}</p>
              <h1>
                {isHindi ? heroSlide.title.hi : heroSlide.title.en}
                <span>{isHindi ? heroSlide.accent.hi : heroSlide.accent.en}</span>
              </h1>
              <p className="fc-hero__description">{isHindi ? heroSlide.description.hi : heroSlide.description.en}</p>
              <div className="fc-hero__actions">
                <button type="button" className="fc-hero__primary" onClick={() => openHeroAction(heroSlide.primary)}>
                  {isHindi ? heroSlide.primary.label.hi : heroSlide.primary.label.en}
                  <MaterialIcon name="arrow_forward" className="text-[18px]" />
                </button>
                <button type="button" className="fc-hero__secondary" onClick={() => openHeroAction(heroSlide.secondary)}>
                  {isHindi ? heroSlide.secondary.label.hi : heroSlide.secondary.label.en}
                  <MaterialIcon name="north_east" className="text-[16px]" />
                </button>
              </div>
              <ul className="fc-hero__proof" aria-label={isHindi ? 'मुख्य सुविधाएँ' : 'Key features'}>
                {heroSlide.proof.map((item) => (
                  <li key={item.en}><span aria-hidden="true">✳</span>{isHindi ? item.hi : item.en}</li>
                ))}
              </ul>
            </div>
            <aside className="fc-hero__note" aria-live="polite">
              <span className="fc-hero__note-icon"><MaterialIcon name={heroSlide.icon} className="text-[20px]" /></span>
              <div>
                <p>{isHindi ? heroSlide.noteLabel.hi : heroSlide.noteLabel.en}</p>
                <strong>{isHindi ? heroSlide.note.hi : heroSlide.note.en}</strong>
              </div>
              <span className="fc-hero__note-arrow" aria-hidden="true">↗</span>
            </aside>
            <div className="fc-hero__controls" aria-label={isHindi ? 'स्लाइड नियंत्रण' : 'Slide controls'}>
              <button type="button" onClick={() => showHeroSlide(activeHero - 1)} aria-label={isHindi ? 'पिछली स्लाइड' : 'Previous slide'}>
                <MaterialIcon name="arrow_back" />
              </button>
              {HERO_SLIDES.map((slide, index) => (
                <button
                  key={slide.kicker.en}
                  type="button"
                  className={`fc-hero__dot${index === activeHero ? ' is-active' : ''}`}
                  onClick={() => showHeroSlide(index)}
                  aria-label={`${isHindi ? 'स्लाइड' : 'Slide'} ${index + 1}`}
                  aria-current={index === activeHero ? 'true' : undefined}
                />
              ))}
              <button type="button" onClick={() => showHeroSlide(activeHero + 1)} aria-label={isHindi ? 'अगली स्लाइड' : 'Next slide'}>
                <MaterialIcon name="arrow_forward" />
              </button>
              <button
                type="button"
                className="fc-hero__pause"
                onClick={() => setHeroPaused((paused) => !paused)}
                aria-pressed={heroPaused}
              >
                {heroPaused ? (isHindi ? 'चलाएँ' : 'Play') : (isHindi ? 'रोकें' : 'Pause')}
              </button>
            </div>
            <span className="sr-only" aria-live="polite">
              {isHindi ? `स्लाइड ${activeHero + 1}: ${heroSlide.title.hi} ${heroSlide.accent.hi}` : `Slide ${activeHero + 1}: ${heroSlide.title.en} ${heroSlide.accent.en}`}
            </span>
          </div>
        </section>

        {/* Recommendations use the signed-in role's saved crop and market preferences */}
        <section id="matching-recommendations" className="fc-recommendations" aria-labelledby="fc-recommendations-title">
          <div className="fc-recommendations__heading">
            <div>
              <p>{isHindi ? 'स्मार्ट खोज' : 'SMART DISCOVERY'}</p>
              <h2 id="fc-recommendations-title">
                {currentRole === 'buyer'
                  ? (isHindi ? 'आपके लिए सबसे अच्छे मेल' : 'Best matches for you')
                  : (isHindi ? 'आपकी फसलों के लिए खरीदार मांग' : 'Buyer requests for your crops')}
              </h2>
              <span>
                {currentRole === 'buyer'
                  ? (isHindi ? 'फसल, पसंदीदा बाज़ार और मूल्य के आधार पर सुझाव।' : 'Ranked by your crop preferences, delivery markets, price, and grade.')
                  : (isHindi ? 'आपकी फसल, बाज़ार और मूल्य के आधार पर मांग क्रमबद्ध है।' : 'Open requests ranked by crop fit, preferred market, and buyer target price.')}
              </span>
            </div>
            <span className="fc-recommendations__badge"><MaterialIcon name="auto_awesome" /> {isHindi ? 'आपके लिए' : 'PERSONALIZED'}</span>
          </div>

          {currentRole === 'buyer' ? (
            <div className="fc-recommendations__grid">
              {buyerRecommendations.map(({ listing, score, reasons }) => (
                <article className="fc-match-card" key={listing.id}>
                  <div className="fc-match-card__photo">
                    <SafeImage src={listing.imageUrl} alt={`${listing.crop} from ${listing.location}`} className="fc-match-card__image" fallbackLabel={listing.crop} fallbackIcon="agriculture" />
                    <span className="fc-match-card__score"><MaterialIcon name="auto_awesome" /> {score}% {isHindi ? 'मेल' : 'match'}</span>
                  </div>
                  <div className="fc-match-card__body">
                    <div className="fc-match-card__title"><h3>{listing.crop}</h3><span>{listing.grade}</span></div>
                    <p>{listing.farmerName} · {listing.location}</p>
                    <strong>₹{listing.pricePerQtl.toLocaleString('en-IN')} <small>/ qtl</small></strong>
                    <div className="fc-match-card__reasons">{reasons.slice(0, 3).map((reason) => <span key={reason}>{reason}</span>)}</div>
                    <button type="button" onClick={() => navigate('/marketplace')}>
                      {isHindi ? 'उपज देखें' : 'View produce'} <MaterialIcon name="arrow_forward" />
                    </button>
                  </div>
                </article>
              ))}
              {buyerRecommendations.length === 0 && <p className="fc-recommendations__empty">{isHindi ? 'अभी कोई उपज उपलब्ध नहीं है।' : 'No listings are available for recommendations yet.'}</p>}
            </div>
          ) : (
            <div className="fc-request-matches">
              {farmerRecommendations.map(({ request, score, reasons }) => (
                <article className="fc-request-match" key={request.id}>
                  <span className="fc-request-match__icon"><MaterialIcon name="inventory_2" /></span>
                  <div className="fc-request-match__main">
                    <div><span className="fc-request-match__kicker">{isHindi ? 'खरीदार मांग' : 'BUYER REQUEST'}</span><h3>{request.crop}</h3></div>
                    <p>{request.buyerName} · {request.city}</p>
                    <div className="fc-match-card__reasons">{reasons.slice(0, 3).map((reason) => <span key={reason}>{reason}</span>)}</div>
                  </div>
                  <div className="fc-request-match__details">
                    <strong>₹{request.pricePerQtl.toLocaleString('en-IN')}<small> / qtl</small></strong>
                    <span>{request.quantityQtl.toLocaleString('en-IN')} qtl · {score}% {isHindi ? 'मेल' : 'match'}</span>
                  </div>
                  <button type="button" className="fc-request-match__action" onClick={() => navigate('/farmer')}>
                    {isHindi ? 'मांग देखें' : 'View request'} <MaterialIcon name="arrow_forward" />
                  </button>
                </article>
              ))}
              {farmerRecommendations.length === 0 && (
                <div className="fc-recommendations__empty">
                  <p>{isHindi ? 'अभी कोई खुली खरीदार मांग नहीं है।' : 'There are no open buyer requests at the moment.'}</p>
                  <button type="button" onClick={() => navigate('/orders')}>{isHindi ? 'ऑर्डर देखें' : 'Explore orders'} <MaterialIcon name="arrow_forward" /></button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Storefront preview */}
        <section className="fc-storefront" aria-labelledby="fc-storefront-title">
          <div className="fc-storefront__heading">
            <div>
              <p className="fc-storefront__eyebrow">{isHindi ? 'खेत से ताज़ा' : 'FRESH FROM THE FARM'}</p>
              <h2 id="fc-storefront-title">{isHindi ? 'हमारे किसानों की ताज़ा उपज' : 'Fresh picks from our farmers'}</h2>
              <p>{isHindi ? 'उपलब्ध उपज देखें और सीधे बाज़ार में आगे बढ़ें।' : 'Explore available harvests and continue to the marketplace.'}</p>
            </div>
            <button type="button" className="fc-storefront__all" onClick={() => navigate('/marketplace')}>
              {isHindi ? 'सभी उपज देखें' : 'Shop all produce'}
              <MaterialIcon name="arrow_forward" className="text-[18px]" />
            </button>
          </div>

          {featuredListings.length > 0 ? (
            <div className="fc-storefront__grid">
              {featuredListings.map((item) => (
                <article className="fc-product-card" key={item.id}>
                  <button
                    type="button"
                    className="fc-product-card__image-button"
                    onClick={() => navigate('/marketplace')}
                    aria-label={`${isHindi ? 'मार्केटप्लेस में देखें' : 'View in marketplace'}: ${item.crop}`}
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={`${item.crop} harvest from ${item.location}`}
                      className="fc-product-card__image"
                      fallbackLabel={item.crop}
                      fallbackIcon="agriculture"
                    />
                    <span className="fc-product-card__image-tag">{isHindi ? 'फार्म फ्रेश' : 'FARM FRESH'}</span>
                  </button>
                  <div className="fc-product-card__body">
                    <div className="fc-product-card__meta">
                      <span>{isHindi ? 'ताज़ा लिस्टिंग' : 'FRESH LISTING'}</span>
                      <span className="fc-product-card__grade">{item.grade}</span>
                    </div>
                    <h3>{item.crop}</h3>
                    <p className="fc-product-card__location">
                      <MaterialIcon name="location_on" className="text-[16px]" /> {item.location}
                    </p>
                    <p className="fc-product-card__farmer">{isHindi ? 'किसान' : 'Grown by'} {item.farmerName}</p>
                    <div className="fc-product-card__purchase">
                      <div>
                        <strong>₹{item.pricePerQtl.toLocaleString('en-IN')}</strong>
                        <span> / qtl</span>
                        <small>{item.quantityQtl.toLocaleString('en-IN')} qtl {isHindi ? 'उपलब्ध' : 'available'}</small>
                      </div>
                      <button type="button" onClick={() => navigate('/marketplace')}>
                        {isHindi ? 'लिस्टिंग देखें' : 'View listing'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="fc-storefront__empty">
              <p>{isHindi ? 'नई उपज जल्द उपलब्ध होगी।' : 'Fresh listings will appear here as farmers add them.'}</p>
              <button type="button" className="fc-storefront__all" onClick={() => navigate('/marketplace')}>
                {isHindi ? 'मार्केटप्लेस खोलें' : 'Open marketplace'}
                <MaterialIcon name="arrow_forward" className="text-[18px]" />
              </button>
            </div>
          )}
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 md:px-6 py-10 md:py-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                {isHindi ? 'FarmConnect कैसे काम करता है' : 'How FarmConnect Works'}
              </h2>
              <p className="text-body-md text-light-on-surface-variant mt-1">
                {isHindi
                  ? 'मोबाइल फोन और कम नेटवर्क वाले क्षेत्रों के लिए सरल 3-चरणीय व्यापार।'
                  : 'Simple, three-step direct trading designed for mobile phones and low-bandwidth areas.'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Journey role selector"
              className="inline-flex p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant/60 gap-1 self-start"
            >
              <button
                role="tab"
                type="button"
                aria-selected={journeyTab === 'farmer'}
                onClick={() => setJourneyTab('farmer')}
                className={`min-h-[44px] px-5 py-2 rounded-sm transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                  journeyTab === 'farmer'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="text-label-lg">{isHindi ? 'किसानों के लिए' : 'For Farmers'}</span>
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={journeyTab === 'buyer'}
                onClick={() => setJourneyTab('buyer')}
                className={`min-h-[44px] px-5 py-2 rounded-sm transition-colors duration-state-change cursor-pointer whitespace-nowrap ${
                  journeyTab === 'buyer'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="text-label-lg">{isHindi ? 'खरीदारों के लिए' : 'For Buyers'}</span>
              </button>
            </div>
          </div>

          {journeyTab === 'farmer' ? (
            <div role="tabpanel" className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-3">
                <span className="w-11 h-11 rounded-md bg-light-secondary-container text-light-primary flex items-center justify-center">
                  <MaterialIcon name="add_a_photo" className="text-[24px]" />
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface">
                  List your harvest in 60 seconds
                </h3>
                <p className="text-body-md text-light-on-surface-variant">
                  Sign in with your mobile OTP, pick your crop, enter quantity in quintals or kg,
                  and set your fair price using live mandi rates.
                </p>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-3">
                <span className="w-11 h-11 rounded-md bg-light-secondary-container text-light-primary flex items-center justify-center">
                  <MaterialIcon name="handshake" className="text-[24px]" />
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface">
                  Match &amp; fulfill partial orders
                </h3>
                <p className="text-body-md text-light-on-surface-variant">
                  Get matched with verified buyers nearby or submit partial offers for bulk
                  restaurant and retailer demand orders.
                </p>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-3">
                <span className="w-11 h-11 rounded-md bg-light-secondary-container text-light-primary flex items-center justify-center">
                  <MaterialIcon name="account_balance_wallet" className="text-[24px]" />
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface">
                  Track pickup &amp; get direct payout
                </h3>
                <p className="text-body-md text-light-on-surface-variant">
                  Follow every delivery milestone on your phone and receive guaranteed UPI or bank
                  transfers with zero commission cuts.
                </p>
              </div>
            </div>
          ) : (
            <div role="tabpanel" className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-3">
                <span className="w-11 h-11 rounded-md bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center">
                  <MaterialIcon name="search" className="text-[24px]" />
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface">
                  Browse farm-gate produce
                </h3>
                <p className="text-body-md text-light-on-surface-variant">
                  Compare fresh Grade A lots by village, harvest date, and local mandi benchmark—no
                  hidden middleman markups.
                </p>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-3">
                <span className="w-11 h-11 rounded-md bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center">
                  <MaterialIcon name="post_add" className="text-[24px]" />
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface">
                  Post bulk demand orders
                </h3>
                <p className="text-body-md text-light-on-surface-variant">
                  Need 100+ quintals? Post your target price, delivery city, and deadline so
                  multiple farmers can fulfill your order together.
                </p>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-5 flex flex-col gap-3">
                <span className="w-11 h-11 rounded-md bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center">
                  <MaterialIcon name="local_shipping" className="text-[24px]" />
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface">
                  Reliable farm-to-door delivery
                </h3>
                <p className="text-body-md text-light-on-surface-variant">
                  Accept verified farmer offers, track dispatch from the mandi or farm gate, and
                  release escrow payment on quality confirmation.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Platform Benefits & Trust Indicators */}
        <section id="about" className="max-w-6xl mx-auto px-4 md:px-6 pb-12">
          <div className="bg-light-secondary-container/70 border border-light-primary/15 rounded-xl p-6 md:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5">
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface">
                  Built for trust across rural and urban India
                </h2>
                <p className="text-body-md text-light-on-surface-variant mt-2">
                  Designed for low-end Android phones and 3G/4G networks so every farmer can trade
                  confidently without technical barriers.
                </p>
              </div>
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-light-surface-container-lowest rounded-lg p-4 border border-light-outline-variant/50 flex items-start gap-3">
                  <MaterialIcon name="verified_user" className="text-light-primary text-[22px] mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-title-md text-light-on-surface">Verified Profiles</h3>
                    <p className="text-body-md text-light-on-surface-variant">
                      Mobile OTP &amp; KYC verified farmers and business buyers.
                    </p>
                  </div>
                </div>
                <div className="bg-light-surface-container-lowest rounded-lg p-4 border border-light-outline-variant/50 flex items-start gap-3">
                  <MaterialIcon name="query_stats" className="text-light-primary text-[22px] mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-title-md text-light-on-surface">Live Mandi Benchmarks</h3>
                    <p className="text-body-md text-light-on-surface-variant">
                      Compare every listing against nearby APMC mandi rates.
                    </p>
                  </div>
                </div>
                <div className="bg-light-surface-container-lowest rounded-lg p-4 border border-light-outline-variant/50 flex items-start gap-3">
                  <MaterialIcon name="payments" className="text-light-primary text-[22px] mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-title-md text-light-on-surface">Protected UPI Payouts</h3>
                    <p className="text-body-md text-light-on-surface-variant">
                      Transparent payment milestones with instant settlement.
                    </p>
                  </div>
                </div>
                <div className="bg-light-surface-container-lowest rounded-lg p-4 border border-light-outline-variant/50 flex items-start gap-3">
                  <MaterialIcon name="support_agent" className="text-light-primary text-[22px] mt-0.5 shrink-0" />
                  <div>
                    <h3 className="text-title-md text-light-on-surface">Dispute &amp; Quality Support</h3>
                    <p className="text-body-md text-light-on-surface-variant">
                      Dedicated resolution desk for fair grading and delivery.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="max-w-6xl mx-auto px-4 md:px-6 pb-12">
          <div className="bg-light-primary text-light-on-primary rounded-xl p-6 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg">
                Ready to sell or source directly?
              </h2>
              <p className="text-body-lg text-light-primary-container mt-2">
                Join thousands of Indian farmers and buyers trading fresh crops at fair,
                transparent prices.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <button
                type="button"
                onClick={() => navigate('/login', { role: 'farmer' })}
                className="min-h-[48px] px-6 py-3 rounded-md bg-light-tertiary-container text-light-on-tertiary-container hover:bg-warm-yellow/90 transition-colors inline-flex items-center justify-center gap-2 font-semibold cursor-pointer whitespace-nowrap"
              >
                <span className="text-label-lg">Start as Farmer</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/login', { role: 'buyer' })}
                className="min-h-[48px] px-6 py-3 rounded-md bg-light-surface-container-lowest text-light-primary hover:bg-light-secondary-container transition-colors inline-flex items-center justify-center gap-2 font-semibold cursor-pointer whitespace-nowrap"
              >
                <span className="text-label-lg">Start as Buyer</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <LandingGeminiAssistant role={currentRole === 'buyer' ? 'buyer' : 'farmer'} context={assistantContext} isHindi={isHindi} />

      {/* Footer */}
      <footer className="bg-light-surface-container-lowest border-t border-light-outline-variant/60 py-8">
        <div className="max-w-6xl mx-auto px-4 md:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center">
                <MaterialIcon name="eco" className="text-[18px]" />
              </span>
              <span className="font-headline text-title-md text-light-on-surface">FarmConnect</span>
            </div>
            <p className="text-body-md text-light-on-surface-variant">
              Farmer-First Agricultural Marketplace • Built for India
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-label-md text-light-on-surface-variant">
            <button
              type="button"
              onClick={() => navigate('/marketplace')}
              className="hover:text-light-primary cursor-pointer"
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-light-primary cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="hover:text-light-primary cursor-pointer"
            >
              Trust &amp; Safety
            </button>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="hover:text-light-primary cursor-pointer"
            >
              Orders &amp; Delivery
            </button>
            <a href="tel:18001204500" className="hover:text-light-primary">
              Farmer Helpline: 1800-120-4500
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
