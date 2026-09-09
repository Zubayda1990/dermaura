import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { LanguageProvider } from '@/lib/LanguageContext';
import Onboarding from '@/pages/Onboarding';
import Welcome from '@/pages/Welcome';
import SkinScan from '@/pages/SkinScan';
import Results from '@/pages/Results';
import Routine from '@/pages/Routine';
import Shop from '@/pages/Shop';
import Dashboard from '@/pages/Dashboard';
import PremiumUpsell from '@/pages/PremiumUpsell';
import ClinicalAssessment from '@/pages/ClinicalAssessment';
import ConditionSelect from '@/pages/ConditionSelect';
import AIResults from '@/pages/AIResults';
import ClinicalIntake from '@/pages/ClinicalIntake';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          <span className="text-xs text-muted-foreground font-medium tracking-wide">Zabella Global</span>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/" element={<Welcome />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/scan" element={<SkinScan />} />
      <Route path="/results" element={<Results />} />
      <Route path="/premium" element={<PremiumUpsell />} />
      <Route path="/routine" element={<Routine />} />
      <Route path="/shop" element={<Shop />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/assessment" element={<ClinicalAssessment />} />
      <Route path="/intake" element={<ClinicalIntake />} />
      <Route path="/conditions" element={<ConditionSelect />} />
      <Route path="/ai-results" element={<AIResults />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </LanguageProvider>
    </AuthProvider>
  )
}

export default App