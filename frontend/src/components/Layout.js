import { Outlet, useLocation } from "react-router-dom";
import Footer from "./Footer";
import Navbar from "./Navbar";
import useFeatureFlags from "../hooks/useFeatureFlags";
import Chatbot from "./Chatbot";
import PwaInstallPrompt from "./PwaInstallPrompt";

function Layout({ onOpenSignIn }) {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const { isFeatureEnabled } = useFeatureFlags();
  const showChatbot = isFeatureEnabled("chatbot");

  return (
    <div className="app-shell app-shell--store-pwa">
      <Navbar onOpenSignIn={onOpenSignIn} />
      <main className={`app-main ${isHome ? "app-main--home" : "app-main--with-fixed-nav"}`}>
        <Outlet />
      </main>
      <Footer />
      {showChatbot && <Chatbot />}
      <PwaInstallPrompt />
    </div>
  );
}

export default Layout;
