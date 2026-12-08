import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import DemoTourRunner from '@/components/DemoTourRunner';
import { LanguageProvider, useLanguage } from '@/lib/LanguageContext';
import ThemeProvider from '@/components/ThemeProvider';
import TabBar from '@/components/TabBar';

// Code-split every page so the initial bundle stays small; the Dashboard
// (recharts) route loads its own chunk on demand. jspdf/html2canvas stay as
// their own existing dynamic imports inside the PDF buttons — unchanged.
const Welcome = lazy(() => import('@/pages/Welcome'));
const SkinScan = lazy(() => import('@/pages/SkinScan'));
const Results = lazy(() => import('@/pages/Results'));
const Routine = lazy(() => import('@/pages/Routine'));
const Shop = lazy(() => import('@/pages/Shop'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const PremiumUpsell = lazy(() => import('@/pages/PremiumUpsell'));
const ConditionSelect = lazy(() => import('@/pages/ConditionSelect'));
const AIResults = lazy(() => import('@/pages/AIResults'));
const ClinicalIntake = lazy(() => import('@/pages/ClinicalIntake'));
const Settings = lazy(() => import('@/pages/Settings'));
const About = lazy(() => import('@/pages/About'));
const HowItWorks = lazy(() => import('@/pages/HowItWorks'));
const Contact = lazy(() => import('@/pages/Contact'));
const PrivacyPolicy = lazy(() => import('@/pages/PrivacyPolicy'));
const TermsOfUse = lazy(() => import('@/pages/TermsOfUse'));
const MedicalDisclaimer = lazy(() => import('@/pages/MedicalDisclaimer'));
const CookiePolicy = lazy(() => import('@/pages/CookiePolicy'));
const DataDeletion = lazy(() => import('@/pages/DataDeletion'));
const PrivacyOfficer = lazy(() => import('@/pages/PrivacyOfficer'));
const ReviewCenter = lazy(() => import('@/pages/ReviewCenter'));
const ReviewerWorkbench = lazy(() => import('@/pages/ReviewerWorkbench'));
const SourceFileManager = lazy(() => import('@/pages/SourceFileManager'));
const KnowledgeLibrary = lazy(() => import('@/pages/KnowledgeLibrary'));
const KnowledgeBatchImport = lazy(() => import('@/pages/KnowledgeBatchImport'));
const BatchAudit = lazy(() => import('@/pages/BatchAudit'));
const KnowledgeReview = lazy(() => import('@/pages/KnowledgeReview'));
const ReviewerReadiness = lazy(() => import('@/pages/ReviewerReadiness'));
const ReviewBatch = lazy(() => import('@/pages/ReviewBatch'));
const Assistant = lazy(() => import('@/pages/Assistant'));
const AgentEvaluation = lazy(() => import('@/pages/AgentEvaluation'));
const ProductValidation = lazy(() => import('@/pages/ProductValidation'));
const CompetitionReadiness = lazy(() => import('@/pages/CompetitionReadiness'));
const CompetitionEvidencePack = lazy(() => import('@/pages/CompetitionEvidencePack'));
const CompetitionDemo = lazy(() => import('@/pages/CompetitionDemo'));
const CompetitionBusiness = lazy(() => import('@/pages/CompetitionBusiness'));
const CompetitionResearch = lazy(() => import('@/pages/CompetitionResearch'));
const CompetitionPitch = lazy(() => import('@/pages/CompetitionPitch'));
const CompetitionDeck = lazy(() => import('@/pages/CompetitionDeck'));
const CompetitionCommandCenter = lazy(() => import('@/pages/CompetitionCommandCenter'));
const AgentControlRoom = lazy(() => import('@/pages/AgentControlRoom'));
const AgentEvaluationLab = lazy(() => import('@/pages/AgentEvaluationLab'));
const DailyCare = lazy(() => import('@/pages/DailyCare'));
const Reminders = lazy(() => import('@/pages/Reminders'));
const TonightLab = lazy(() => import('@/pages/TonightLab'));
const CausalityDetective = lazy(() => import('@/pages/CausalityDetective'));
const ProactiveAdjustments = lazy(() => import('@/pages/ProactiveAdjustments'));
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));

function RouteFallback() {
  const { lang } = useLanguage();
  return (
    <div role="status" aria-live="polite" className="min-h-[60vh] flex items-center justify-center">
      <Loader2 aria-hidden="true" className="w-6 h-6 animate-spin text-primary" />
      <span className="sr-only">{lang === "ar" ? "جارٍ تحميل الصفحة" : "Loading page"}</span>
    </div>
  );
}

// Push/pop slide variants driven by the navigation type (PUSH vs POP).
const push = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
};
const pop = {
  initial: { opacity: 0, x: -24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 24 },
};

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const { lang } = useLanguage();
  const location = useLocation();
  const navType = useNavigationType();
  const variants = navType === "POP" ? pop : push;

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div role="status" aria-live="polite" className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div aria-hidden="true" className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          <span className="text-xs text-muted-foreground font-medium tracking-wide">Zabella Global</span>
          <span className="sr-only">{lang === "ar" ? "جارٍ تجهيز العيادة" : "Loading clinic"}</span>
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
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          variants={variants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <Suspense fallback={<RouteFallback />}>
            <Routes location={location}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/" element={<Welcome />} />
              <Route path="/scan" element={<SkinScan />} />
              <Route path="/results" element={<Results />} />
              <Route path="/premium" element={<PremiumUpsell />} />
              <Route path="/routine" element={<Routine />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/intake" element={<ClinicalIntake />} />
              <Route path="/conditions" element={<ConditionSelect />} />
              <Route path="/ai-results" element={<AIResults />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/about" element={<About />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfUse />} />
              <Route path="/medical-disclaimer" element={<MedicalDisclaimer />} />
              <Route path="/cookie" element={<CookiePolicy />} />
              <Route path="/data-deletion" element={<DataDeletion />} />
              <Route path="/privacy-officer" element={<PrivacyOfficer />} />
              <Route path="/review-center" element={<ReviewCenter />} />
              <Route path="/reviewer-workbench" element={<ReviewerWorkbench />} />
              <Route path="/source-files" element={<SourceFileManager />} />
              <Route path="/knowledge-library" element={<KnowledgeLibrary />} />
              <Route path="/knowledge-import" element={<KnowledgeBatchImport />} />
              <Route path="/batch-audit" element={<BatchAudit />} />
              <Route path="/knowledge-review" element={<KnowledgeReview />} />
              <Route path="/reviewer-readiness" element={<ReviewerReadiness />} />
              <Route path="/review-batch" element={<ReviewBatch />} />
              <Route path="/assistant" element={<Assistant />} />
              <Route path="/agent-evaluation" element={<AgentEvaluation />} />
              <Route path="/product-validation" element={<ProductValidation />} />
              <Route path="/competition-readiness" element={<CompetitionReadiness />} />
              <Route path="/competition-evidence-pack" element={<CompetitionEvidencePack />} />
              <Route path="/competition-demo" element={<CompetitionDemo />} />
              <Route path="/competition-business" element={<CompetitionBusiness />} />
              <Route path="/competition-research" element={<CompetitionResearch />} />
              <Route path="/competition-pitch" element={<CompetitionPitch />} />
              <Route path="/competition-deck" element={<CompetitionDeck />} />
              <Route path="/competition-command" element={<CompetitionCommandCenter />} />
              <Route path="/agent-control-room" element={<AgentControlRoom />} />
              <Route path="/agent-evaluation-lab" element={<AgentEvaluationLab />} />
              <Route path="/daily-care" element={<DailyCare />} />
              <Route path="/reminders" element={<Reminders />} />
              <Route path="/tonight-lab" element={<TonightLab />} />
              <Route path="/causality-detective" element={<CausalityDetective />} />
              <Route path="/proactive-adjustments" element={<ProactiveAdjustments />} />
              <Route path="*" element={<PageNotFound />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
      <TabBar />
    </>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LanguageProvider>
          <QueryClientProvider client={queryClientInstance}>
            <Router>
              <ScrollToTop />
              <DemoTourRunner />
              <AuthenticatedApp />
            </Router>
            <Toaster />
          </QueryClientProvider>
        </LanguageProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App