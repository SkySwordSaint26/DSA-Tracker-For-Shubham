import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { BottomNav } from './components/BottomNav';
import { AuthPage } from './features/auth/AuthPage';
import { ProblemList } from './features/problems/ProblemList';
import { ProblemForm } from './features/problems/ProblemForm';
import { ImportCSV } from './features/problems/ImportCSV';
import { SearchPage } from './features/search/SearchPage';
import './App.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Layout wrapper including bottom navigation
const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-bg-canvas pb-[64px] text-text-primary">
      <Outlet />
      <BottomNav />
    </div>
  );
};

// Sibling placeholders to satisfy routes map
const PlaceholderDashboard = () => (
  <div className="p-4 max-w-[480px] mx-auto text-center mt-20 font-mono text-text-secondary">
    Dashboard Analytics (Phase 6)
  </div>
);

const PlaceholderReview = () => (
  <div className="p-4 max-w-[480px] mx-auto text-center mt-20 font-mono text-text-secondary">
    Spaced Repetition Review (Phase 5)
  </div>
);

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            
            {/* PWA Protected App Routes */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<PlaceholderDashboard />} />
              <Route path="/review" element={<PlaceholderReview />} />
              <Route path="/problems" element={<ProblemList />} />
              <Route path="/problems/new" element={<ProblemForm />} />
              <Route path="/problems/import" element={<ImportCSV />} />
              <Route path="/problems/:id" element={<ProblemForm />} />
              <Route path="/search" element={<SearchPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
export { App };
