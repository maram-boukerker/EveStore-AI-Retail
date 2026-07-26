import { Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "../components/admin/AdminLayout";
import CatalogueLayout from "../components/catalogue/CatalogueLayout";
import FinanceLayout from "../components/finance/FinanceLayout";
import MarketingLayout from "../components/marketing/MarketingLayout";
import DeliveryLayout from "../components/delivery/DeliveryLayout";
import AdminOrders from "../pages/admin/AdminOrders";
import AdminProducts from "../pages/admin/AdminProducts";
import AdminCategories from "../pages/admin/AdminCategories";
import AdminCollections from "../pages/admin/AdminCollections";
import AdminContacts from "../pages/admin/AdminContacts";
import AdminUsers from "../pages/admin/AdminUsers";
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminSettings from "../pages/admin/AdminSettings";
import AdminAuditLogs from "../pages/admin/AdminAuditLogs";
import AdminReviews from "../pages/admin/AdminReviews";
import AdminReturns from "../pages/admin/AdminReturns";
import AdminArContent from "../pages/admin/AdminArContent";
import AdminArAnalytics from "../pages/admin/AdminArAnalytics";
import AdminProfile from "../pages/admin/AdminProfile";
import AdminSessions from "../pages/admin/AdminSessions";
import AdminSecurity from "../pages/admin/AdminSecurity";
import CatalogueDashboard from "../pages/catalogue/CatalogueDashboard";
import CatalogueProducts from "../pages/catalogue/CatalogueProducts";
import CatalogueCategories from "../pages/catalogue/CatalogueCategories";
import CatalogueCollections from "../pages/catalogue/CatalogueCollections";
import CatalogueInventory from "../pages/catalogue/CatalogueInventory";
import CatalogueImport from "../pages/catalogue/CatalogueImport";
import FinanceDashboard from "../pages/finance/FinanceDashboard";
import FinancePayments from "../pages/finance/FinancePayments";
import FinanceReports from "../pages/finance/FinanceReports";
import FinanceReconciliation from "../pages/finance/FinanceReconciliation";
import MarketingDashboard from "../pages/marketing/MarketingDashboard";
import MarketingCurator from "../pages/marketing/MarketingCurator";
import MarketingPromoCodes from "../pages/marketing/MarketingPromoCodes";
import MarketingSegments from "../pages/marketing/MarketingSegments";
import MarketingSubscribers from "../pages/marketing/MarketingSubscribers";
import DeliveryDashboard from "../pages/delivery/DeliveryDashboard";
import DeliveryOrders from "../pages/delivery/DeliveryOrders";
import DeliverySettings from "../pages/delivery/DeliverySettings";
import useAuth from "../hooks/useAuth";
import {
  getOpsRedirectByRole,
  isInternalRole,
  OPS_SIGNIN_PATH,
} from "../utils/authRedirect";
import OpsSignIn from "../pages/OpsSignIn";
import OAuthCallback from "../pages/OAuthCallback";

function OpsRouter() {
  const { currentUser } = useAuth();
  const isManager = isInternalRole(currentUser?.role);
  const defaultPath = isManager ? getOpsRedirectByRole(currentUser?.role) : OPS_SIGNIN_PATH;

  return (
    <Routes>
      <Route path={OPS_SIGNIN_PATH} element={<OpsSignIn />} />
      <Route path="/oauth/callback" element={<OAuthCallback resolveRedirect={getOpsRedirectByRole} />} />

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="ar-content" element={<AdminArContent />} />
        <Route path="ar-analytics" element={<AdminArAnalytics />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="collections" element={<AdminCollections />} />
        <Route path="contacts" element={<AdminContacts />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="profile" element={<AdminProfile />} />
        <Route path="sessions" element={<AdminSessions />} />
        <Route path="security" element={<AdminSecurity />} />
        <Route path="audit-logs" element={<AdminAuditLogs />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="returns" element={<AdminReturns />} />
      </Route>

      <Route path="/catalogue" element={<CatalogueLayout />}>
        <Route index element={<CatalogueDashboard />} />
        <Route path="products" element={<CatalogueProducts />} />
        <Route path="categories" element={<CatalogueCategories />} />
        <Route path="collections" element={<CatalogueCollections />} />
        <Route path="inventory" element={<CatalogueInventory />} />
        <Route path="import" element={<CatalogueImport />} />
      </Route>

      <Route path="/finance" element={<FinanceLayout />}>
        <Route index element={<FinanceDashboard />} />
        <Route path="payments" element={<FinancePayments />} />
        <Route path="reports" element={<FinanceReports />} />
        <Route path="reconciliation" element={<FinanceReconciliation />} />
      </Route>

      <Route path="/marketing" element={<MarketingLayout />}>
        <Route index element={<MarketingDashboard />} />
        <Route path="curator" element={<MarketingCurator />} />
        <Route path="segments" element={<MarketingSegments />} />
        <Route path="promo-codes" element={<MarketingPromoCodes />} />
        <Route path="subscribers" element={<MarketingSubscribers />} />
      </Route>

      <Route path="/delivery" element={<DeliveryLayout />}>
        <Route index element={<DeliveryDashboard />} />
        <Route path="orders" element={<DeliveryOrders />} />
        <Route path="settings" element={<DeliverySettings />} />
      </Route>

      <Route path="*" element={<Navigate to={defaultPath} replace />} />
    </Routes>
  );
}

export default OpsRouter;
