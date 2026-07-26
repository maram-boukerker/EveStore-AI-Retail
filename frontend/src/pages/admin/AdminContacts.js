import { useEffect, useMemo, useState } from "react";
import { IoMailOutline, IoSearchOutline, IoSendOutline, IoTimeOutline } from "react-icons/io5";
import { getContacts, updateContactStatus, replyContact } from "../../api/productsService";

const statusOptions = [
  { value: "new", label: "New", color: "#f59e0b" },
  { value: "read", label: "Read", color: "#3b82f6" },
  { value: "replied", label: "Replied", color: "#10b981" },
];

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function AdminContacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedContact, setSelectedContact] = useState(null);
  const [updating, setUpdating] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      const data = await getContacts();
      setContacts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load contacts:", error);
    } finally {
      setLoading(false);
    }
  };

  const syncSelectedContact = (updatedContact) => {
    setSelectedContact((previous) => (previous?.id === updatedContact.id ? updatedContact : previous));
  };

  const handleStatusChange = async (contactId, newStatus) => {
    setUpdating(contactId);
    try {
      const updated = await updateContactStatus(contactId, newStatus);
      setContacts((prev) =>
        prev.map((c) => (c.id === contactId ? { ...c, ...updated } : c))
      );
      syncSelectedContact(updated);
    } catch (error) {
      console.error("Failed to update contact:", error);
    } finally {
      setUpdating(null);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedContact) return;
    
    setSendingReply(true);
    setFeedback({ type: "", text: "" });
    try {
      const updated = await replyContact(selectedContact.id, replyText);
      setContacts((prev) =>
        prev.map((c) => (c.id === selectedContact.id ? updated : c))
      );
      setSelectedContact(updated);
      setReplyText("");
      setFeedback({ type: "success", text: "Reply saved and marked as replied." });
    } catch (error) {
      console.error("Failed to send reply:", error);
      setFeedback({
        type: "error",
        text: error?.response?.data?.error || "Failed to send reply.",
      });
    } finally {
      setSendingReply(false);
    }
  };

  const filteredContacts = useMemo(
    () =>
      contacts
        .filter((contact) => {
          const matchesSearch =
            !filter ||
            contact.name?.toLowerCase().includes(filter.toLowerCase()) ||
            contact.email?.toLowerCase().includes(filter.toLowerCase()) ||
            contact.message?.toLowerCase().includes(filter.toLowerCase());
          const matchesStatus = !statusFilter || contact.status === statusFilter;
          return matchesSearch && matchesStatus;
        })
        .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()),
    [contacts, filter, statusFilter]
  );

  const conversationEntries = useMemo(() => {
    if (!selectedContact) {
      return [];
    }

    const entries = [
      {
        id: `${selectedContact.id}-incoming`,
        type: "incoming",
        author: selectedContact.name,
        timestamp: selectedContact.createdAt,
        body: selectedContact.message,
      },
    ];

    if (selectedContact.reply) {
      entries.push({
        id: `${selectedContact.id}-reply`,
        type: "outgoing",
        author: "EveStore team",
        timestamp: selectedContact.repliedAt || selectedContact.updatedAt,
        body: selectedContact.reply,
      });
    }

    return entries.sort(
      (left, right) => new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime()
    );
  }, [selectedContact]);

  const handleSelectContact = async (contact) => {
    setSelectedContact(contact);
    setReplyText(contact.reply || "");
    setFeedback({ type: "", text: "" });

    if (contact.status === "new") {
      await handleStatusChange(contact.id, "read");
    }
  };

  const newCount = contacts.filter((c) => c.status === "new").length;

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading messages...</div>
      </div>
    );
  }

  return (
    <div className="admin-page admin-page--split">
      <div className="admin-page__list">
        <header className="admin-page__header">
          <div>
            <h1>Messages</h1>
            <p className="admin-page__count">
              {newCount > 0 && (
                <span className="admin-badge admin-badge--orange">{newCount} new</span>
              )}
              {filteredContacts.length} messages
            </p>
          </div>
        </header>

        <div className="admin-page__filters">
          <div className="admin-page__search">
            <IoSearchOutline />
            <input
              type="text"
              placeholder="Search messages..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="admin-page__select"
          >
            <option value="">All Status</option>
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-messages">
          {filteredContacts.map((contact) => (
            <button
              key={contact.id}
              type="button"
              className={`admin-messages__item ${
                selectedContact?.id === contact.id ? "is-active" : ""
              } ${contact.status === "new" ? "is-unread" : ""}`}
              onClick={() => handleSelectContact(contact)}
            >
              <div className="admin-messages__icon">
                <IoMailOutline />
              </div>
              <div className="admin-messages__content">
                <div className="admin-messages__header">
                  <strong>{contact.name}</strong>
                  <small>{formatDate(contact.createdAt)}</small>
                </div>
                <p className="admin-messages__email">{contact.email}</p>
                <p className="admin-messages__preview">
                  {contact.message.substring(0, 80)}
                  {contact.message.length > 80 ? "..." : ""}
                </p>
              </div>
              <span
                className="admin-badge admin-badge--dot"
                style={{ backgroundColor: statusOptions.find((s) => s.value === contact.status)?.color }}
              />
            </button>
          ))}
          {filteredContacts.length === 0 && (
            <div className="admin-messages__empty">No messages found</div>
          )}
        </div>
      </div>

      <div className="admin-page__detail">
        {selectedContact ? (
          <>
            <div className="admin-message">
              <div className="admin-message__header">
                <div>
                  <h2>{selectedContact.name}</h2>
                  <p>{selectedContact.email}</p>
                  <small>{formatDate(selectedContact.createdAt)}</small>
                </div>
                <select
                  value={selectedContact.status}
                  onChange={(e) => handleStatusChange(selectedContact.id, e.target.value)}
                  disabled={updating === selectedContact.id}
                  className="admin-message__status"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-message__timeline">
                {conversationEntries.map((entry) => (
                  <article
                    key={entry.id}
                    className={`admin-message__bubble admin-message__bubble--${entry.type}`}
                  >
                    <div className="admin-message__bubble-meta">
                      <strong>{entry.author}</strong>
                      <span>
                        <IoTimeOutline />
                        {formatDate(entry.timestamp)}
                      </span>
                    </div>
                    <p>{entry.body}</p>
                  </article>
                ))}
              </div>

              <div className="admin-message__reply">
                <div className="admin-message__reply-header">
                  <div>
                    <h3>Reply</h3>
                    <p>Respond from the admin workspace and keep the conversation tidy.</p>
                  </div>
                  <a 
                    href={`mailto:${selectedContact.email}`} 
                    className="admin-btn admin-btn--ghost"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open in Email
                  </a>
                </div>
                {feedback.text ? (
                  <div className={`admin-feedback admin-feedback--${feedback.type}`}>
                    <span>{feedback.text}</span>
                  </div>
                ) : null}
                <textarea
                  placeholder="Write your reply..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={3}
                  className="admin-message__composer"
                />
                <div className="admin-message__reply-actions">
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={handleSendReply}
                    disabled={sendingReply || !replyText.trim()}
                  >
                    <IoSendOutline />
                    {sendingReply ? "Sending..." : "Send Reply"}
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="admin-message admin-message--empty">
            <IoMailOutline />
            <p>Select a message to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminContacts;
