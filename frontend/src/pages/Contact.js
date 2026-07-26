import { useEffect, useState } from "react";
import { FiFacebook, FiInstagram, FiMail, FiMapPin, FiPhoneCall } from "react-icons/fi";
import { FaTiktok } from "react-icons/fa6";
import useAuth from "../hooks/useAuth";
import { getMyContacts, submitContact } from "../api/productsService";

const formatConversationDate = (value) => {
  const date = new Date(value);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function Contact() {
  const { currentUser } = useAuth();
  const [form, setForm] = useState({
    name: currentUser?.name || "",
    email: currentUser?.email || "",
    message: "",
  });
  const [status, setStatus] = useState({ type: "", text: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);

  useEffect(() => {
    setForm((previous) => ({
      ...previous,
      name: currentUser?.name || `${currentUser?.firstName || ""} ${currentUser?.lastName || ""}`.trim() || "",
      email: currentUser?.email || "",
    }));
  }, [currentUser]);

  useEffect(() => {
    const loadConversations = async () => {
      if (!currentUser) {
        setConversations([]);
        return;
      }

      setIsLoadingConversations(true);
      try {
        const data = await getMyContacts();
        setConversations(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Failed to load conversations:", error);
        setConversations([]);
      } finally {
        setIsLoadingConversations(false);
      }
    };

    loadConversations();
  }, [currentUser]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: "", text: "" });
    setIsSubmitting(true);

    try {
      if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
        throw new Error("Please fill in all fields.");
      }

      const createdContact = await submitContact({
        name: form.name,
        email: form.email,
        message: form.message,
      });

      if (currentUser) {
        setConversations((previous) => [createdContact, ...previous]);
      }

      setStatus({
        type: "success",
        text: "Your message was sent. We’ll keep the conversation updated here.",
      });

      setForm((prev) => ({ ...prev, message: "" }));
    } catch (error) {
      setStatus({
        type: "error",
        text: error instanceof Error ? error.message : "Failed to send message.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="contact page contact--immersive">
      <div className="contact__shell">
        <aside className="contact__visual">
          <img src="/images/contact.jpg" alt="Contact Eve" className="contact__visual-image" />
          <div className="contact__visual-veil" />
          <div className="contact__visual-copy">
            <p className="contact__eyebrow">Eve Concierge</p>
            <h1 className="contact__title">Get In Touch</h1>
            <p className="contact__lead">
              Call, message, or write to us for personalized styling and support.
            </p>
          </div>
        </aside>

        <div className="contact__panel">
          <article className="contact__info">
            <div className="contact__info-grid">
              <div className="contact__info-item">
                <p className="contact__label">
                  <FiMail />
                  <span>Email</span>
                </p>
                <p className="contact__value">evestore@gmail.com</p>
              </div>
              <div className="contact__info-item">
                <p className="contact__label">
                  <FiPhoneCall />
                  <span>Phone</span>
                </p>
                <p className="contact__value">+213159046978</p>
              </div>
              <div className="contact__info-item">
                <p className="contact__label">
                  <FiMapPin />
                  <span>Address</span>
                </p>
                <p className="contact__value">
                  UV 5 nouvelle ville, Ali Mendjeli,
                  <br />
                  Constantine, Algeria
                </p>
              </div>
            </div>
            <div className="contact__social">
              <span aria-hidden="true">
                <FiInstagram />
              </span>
              <span aria-hidden="true">
                <FiFacebook />
              </span>
              <span aria-hidden="true">
                <FaTiktok />
              </span>
            </div>
          </article>

          <form className="contact__form" onSubmit={handleSubmit}>
            <h2 className="contact__subtitle">Send us a message or report</h2>
            {status.text && (
              <p className={`contact__message contact__message--${status.type}`}>{status.text}</p>
            )}
            <div className="contact__row">
              <label className="contact__field">
                <span>Your name</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={handleChange("name")}
                  placeholder="Your name"
                  required
                />
              </label>
              <label className="contact__field">
                <span>Your email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={handleChange("email")}
                  placeholder="your@email.com"
                  required
                />
              </label>
            </div>
            <label className="contact__field">
              <span>Your message</span>
              <textarea
                rows="5"
                value={form.message}
                onChange={handleChange("message")}
                placeholder="How can we help you?"
                required
              />
            </label>
            <button type="submit" className="contact__button" disabled={isSubmitting}>
              {isSubmitting ? "Sending..." : "Send Message"}
            </button>
          </form>

          {currentUser ? (
            <section className="contact__history">
              <div className="contact__history-head">
                <div>
                  <h2 className="contact__subtitle">Your conversation with Eve</h2>
                  <p className="contact__history-note">
                    Send updates, report issues, and check replies from our team in one place.
                  </p>
                </div>
              </div>
              {isLoadingConversations ? (
                <p className="contact__history-empty">Loading your messages...</p>
              ) : conversations.length ? (
                <div className="contact__history-list">
                  {conversations.map((conversation) => (
                    <article key={conversation.id} className="contact__thread">
                      <div className="contact__thread-meta">
                        <strong>You</strong>
                        <span>{formatConversationDate(conversation.createdAt)}</span>
                      </div>
                      <p>{conversation.message}</p>
                      {conversation.reply ? (
                        <div className="contact__thread-reply">
                          <div className="contact__thread-meta">
                            <strong>EveStore team</strong>
                            <span>{formatConversationDate(conversation.repliedAt || conversation.updatedAt)}</span>
                          </div>
                          <p>{conversation.reply}</p>
                        </div>
                      ) : (
                        <span className="contact__thread-status">Awaiting reply</span>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="contact__history-empty">
                  Your future replies from our team will appear here once you start a conversation.
                </p>
              )}
            </section>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default Contact;
