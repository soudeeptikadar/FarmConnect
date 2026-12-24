import React, { useCallback, useEffect, useRef, useState } from 'react';
import openingField from './assets/images/opening-field.jpg';
import { FarmConnectProvider, useFarmConnect } from './context/FarmConnectContext';
import { BuyerMarketplacePage } from './pages/BuyerMarketplacePage';
import { CreateListingPage } from './pages/CreateListingPage';
import { FarmerDashboardPage } from './pages/FarmerDashboardPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { OrdersMatchingPage } from './pages/OrdersMatchingPage';
import { ProfileAccountPage } from './pages/ProfileAccountPage';

const AppRouter: React.FC = () => {
  const { route, toastMessage } = useFarmConnect();

  const renderPage = () => {
    switch (route) {
      case '/login':
        return <LoginPage />;
      case '/farmer':
        return <FarmerDashboardPage />;
      case '/marketplace':
        return <BuyerMarketplacePage />;
      case '/create':
        return <CreateListingPage />;
      case '/orders':
        return <OrdersMatchingPage />;
      case '/profile':
        return <ProfileAccountPage />;
      case '/':
      default:
        return <LandingPage />;
    }
  };

  return (
    <>
      {renderPage()}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-lg bg-forest-green text-light-on-primary text-label-md font-semibold shadow-lg whitespace-nowrap max-w-[90vw] truncate"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
};

const OpeningAnimation: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const [leaving, setLeaving] = useState(false);
  const skipRef = useRef<HTMLButtonElement>(null);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setLeaving(true);
    window.setTimeout(onFinish, 650);
  }, [onFinish]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      onFinish();
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(finish, 3250);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish();
      if (event.key === 'Tab') {
        event.preventDefault();
        skipRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [finish, onFinish]);

  return (
    <div className={`farm-opening${leaving ? ' is-leaving' : ''}`} role="dialog" aria-labelledby="farm-opening-title" aria-modal="true">
      <img className="farm-opening__image" src={openingField} alt="Sunrise over a green crop field" />
      <div className="farm-opening__shade" />
      <div className="farm-opening__content">
        <div className="farm-opening__brand"><span aria-hidden="true">✳</span> FarmConnect</div>
        <p className="farm-opening__eyebrow">FROM THE FIELD TO YOUR TABLE</p>
        <h1 id="farm-opening-title">Growing together.</h1>
        <p className="farm-opening__caption">A marketplace rooted in the people who grow.</p>
        <div className="farm-opening__progress" aria-hidden="true"><span /></div>
      </div>
      <button ref={skipRef} className="farm-opening__skip" type="button" autoFocus onClick={finish}>Skip intro <span aria-hidden="true">↗</span></button>
    </div>
  );
};

export default function App() {
  const [showOpening, setShowOpening] = useState(true);
  const finishOpening = useCallback(() => setShowOpening(false), []);

  return (
    <FarmConnectProvider>
      <AppRouter />
      {showOpening && <OpeningAnimation onFinish={finishOpening} />}
    </FarmConnectProvider>
  );
}
