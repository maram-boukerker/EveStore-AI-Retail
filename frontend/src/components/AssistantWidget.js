import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiMessageCircle } from "react-icons/fi";
import { HiOutlineChatBubbleOvalLeftEllipsis } from "react-icons/hi2";
import { IoClose } from "react-icons/io5";
import useFeatureFlags from "../hooks/useFeatureFlags";

function AssistantWidget() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const { isFeatureEnabled } = useFeatureFlags();
  const isDenseUiPage = /^\/(shop|cart|checkout|wishlist|product)/.test(location.pathname);

  if (!isFeatureEnabled("chatbot")) {
    return null;
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        className={`assistant-fab ${isDenseUiPage ? "assistant-fab--raised" : ""}`.trim()}
        onClick={() => setIsOpen(true)}
        aria-label="Open Eve assistant"
      >
        <FiMessageCircle />
      </button>
    );
  }

  return (
    <aside className={`assistant ${isDenseUiPage ? "assistant--raised" : ""}`.trim()}>
      <header className="assistant__header">
        <div className="assistant__identity">
          <div className="assistant__avatar">
            <HiOutlineChatBubbleOvalLeftEllipsis />
          </div>
          <div>
            <h3 className="assistant__name">Eve assistant</h3>
            <p className="assistant__status">Coming soon</p>
          </div>
        </div>
        <button
          type="button"
          className="assistant__close"
          onClick={() => setIsOpen(false)}
          aria-label="Close assistant"
        >
          <IoClose />
        </button>
      </header>

      <div className="assistant__body">
        <article className="assistant__message">
          <p className="assistant__message-text">Eva is getting ready for launch.</p>
          <p className="assistant__time">For now, contact us directly for product or order help.</p>
        </article>
      </div>

      <div className="assistant__chips assistant__chips--placeholder">
        <Link to="/contact" className="assistant__chip assistant__chip--link" onClick={() => setIsOpen(false)}>
          Contact Eve
        </Link>
      </div>
    </aside>
  );
}

export default AssistantWidget;
