import React from 'react';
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

export default function App() {
  return (
    <FarmConnectProvider>
      <AppRouter />
    </FarmConnectProvider>
  );
}
