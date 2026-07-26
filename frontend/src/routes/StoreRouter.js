import { Route, Routes } from "react-router-dom";
import Layout from "../components/Layout";
import Cart from "../pages/Cart";
import Checkout from "../pages/Checkout";
import Contact from "../pages/Contact";
import Home from "../pages/Home";
import ProductDetails from "../pages/ProductDetails";
import Shop from "../pages/Shop";
import CreateAccount from "../pages/CreateAccount";
import OAuthCallback from "../pages/OAuthCallback";
import VerifyEmail from "../pages/VerifyEmail";
import Account from "../pages/Account";
import Wishlist from "../pages/Wishlist";
import OrderConfirmation from "../pages/OrderConfirmation";
import OrderTracking from "../pages/OrderTracking";
import ForgotPassword from "../pages/ForgotPassword";
import ResetPassword from "../pages/ResetPassword";
import Notifications from "../pages/Notifications";
import NotFound from "../pages/NotFound";
import DressingRoomPage from "../pages/DressingRoomPage";
import SavedOutfitsPage from "../pages/SavedOutfitsPage";
import OutfitReceiptPage from "../pages/OutfitReceiptPage";

function StoreRouter({ onOpenSignIn }) {
  return (
    <Routes>
      <Route element={<Layout onOpenSignIn={onOpenSignIn} />}>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<ProductDetails onRequireSignIn={onOpenSignIn} />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/create-account" element={<CreateAccount />} />
        <Route path="/oauth/callback" element={<OAuthCallback />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/account" element={<Account />} />
        <Route path="/order-confirmation" element={<OrderConfirmation />} />
        <Route path="/track" element={<OrderTracking />} />
        <Route path="/track/:orderRef" element={<OrderTracking />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/dressing-room" element={<DressingRoomPage />} />
        <Route path="/saved-outfits" element={<SavedOutfitsPage />} />
        <Route path="/outfits/:outfitId" element={<OutfitReceiptPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default StoreRouter;
