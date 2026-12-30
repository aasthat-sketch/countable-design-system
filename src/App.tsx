import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { EngagementEntryGate } from "@/components/EngagementEntryGate";
import Index from "./pages/Index";
import Generate from "./pages/Generate";
import CreationDashboard from "./pages/CreationDashboard";
import Dashboard from "./pages/Dashboard";
import Engagements from "./pages/Engagements";
import EngagementDetail from "./pages/EngagementDetail";
import CreateEngagement from "./pages/CreateEngagement";
import CreateNewEngagement from "./pages/CreateNewEngagement";
import CreateNewEngagementV3 from "./pages/CreateNewEngagementV3";
import AddNewClientV3 from "./pages/AddNewClientV3";
import AddNewClientV2 from "./pages/AddNewClientV2";
import Clients from "./pages/Clients";
import AddNewClient from "./pages/AddNewClient";
import ClientDetail from "./pages/ClientDetail";
import TrialBalance from "./pages/TrialBalance";
import Workbook from "./pages/Workbook";
import ProcedureDetail from "./pages/ProcedureDetail";
import { GcaProcPage } from "./pages/GcaProcPage";
import Teams, { EditTeamMember } from "./pages/Teams";
import AddTeamMember from "./pages/AddTeamMember";
import UploadTeamMembers from "./pages/UploadTeamMembers";
import DesignSystem from "./pages/DesignSystem";
import EngagementTemplates from "./pages/EngagementTemplates";
import FinancialStatementTemplates from "./pages/FinancialStatementTemplates";
import AuditDependencyRegister from "./pages/AuditDependencyRegister";
import BillingAICredits from "./pages/BillingAICredits";
import NotFound from "./pages/NotFound";
import LukaPopout from "./pages/LukaPopout";
import AccountingIntegration from "./pages/AccountingIntegration";
import XeroConsent from "./pages/XeroConsent";
import { EngagementsProvider } from "./store/EngagementsContext";

const queryClient = new QueryClient();

const App = () => (
 <QueryClientProvider client={queryClient}>
 <ThemeProvider>
 <TooltipProvider>
 <Toaster />
 <Sonner />
 <BrowserRouter basename={import.meta.env.BASE_URL}>
 <EngagementsProvider>
 <EngagementEntryGate>
 <Routes>
 <Route path="/" element={<Navigate to="/dashboard" replace />} />
 <Route path="/dashboard" element={<Dashboard />} />
 <Route path="/clients" element={<Clients />} />
 <Route path="/clients/add-new" element={<AddNewClientV2 />} />
 <Route path="/clients/add-new-v3" element={<AddNewClientV3 />} />
 <Route path="/clients/new" element={<AddNewClient />} />
 <Route path="/clients/:clientId" element={<ClientDetail />} />
 <Route path="/teams" element={<Teams />} />
 <Route path="/teams/add-new" element={<AddTeamMember />} />
 <Route path="/teams/upload" element={<UploadTeamMembers />} />
 <Route path="/teams/:id/edit" element={<EditTeamMember />} />
 <Route path="/engagements" element={<Engagements />} />
 <Route path="/engagements/:engagementId" element={<EngagementDetail />} />
 <Route path="/engagements/:engagementId/checklist/:checklistKey" element={<EngagementDetail />} />
 <Route path="/engagements/create-new" element={<CreateNewEngagement />} />
 <Route path="/engagements/create-new-v3" element={<CreateNewEngagementV3 />} />
         <Route path="/engagements/create" element={<CreateEngagement />} />
 <Route path="/engagements/:engagementId/trial-balance" element={<TrialBalance />} />
 <Route path="/engagements/:engagementId/workbook" element={<Workbook />} />
 <Route path="/engagements/:engagementId/procedure/:procedureId" element={<ProcedureDetail />} />
 <Route path="/engagements/:engagementId/gca-proc/:worksheetId" element={<GcaProcPage />} />
 <Route path="/engagements/:engagementId/dependency-register" element={<AuditDependencyRegister />} />
 <Route path="/create" element={<CreationDashboard />} />
 <Route path="/builder" element={<Index />} />
 <Route path="/generate" element={<Generate />} />
 <Route path="/engagement-templates" element={<EngagementTemplates />} />
 <Route path="/financial-statement-templates" element={<FinancialStatementTemplates />} />
 <Route path="/design-system" element={<DesignSystem />} />
 <Route path="/settings/billing/ai" element={<BillingAICredits />} />
 {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
 <Route path="/luka" element={<LukaPopout />} />
 <Route path="/accounting-integration" element={<AccountingIntegration />} />
 <Route path="/accounting-integration/xero-consent" element={<XeroConsent />} />
 <Route path="*" element={<NotFound />} />
 </Routes>
 </EngagementEntryGate>
 </EngagementsProvider>
 </BrowserRouter>
 </TooltipProvider>
 </ThemeProvider>
 </QueryClientProvider>
);

export default App;
