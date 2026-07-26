import { useEffect, useState } from "react";
import { IoDownloadOutline, IoMailOutline, IoCloseOutline } from "react-icons/io5";
import { getSubscribers, subscribeEmail, unsubscribeSubscriber, deleteSubscriber } from "../../api/productsService";

function MarketingSubscribers() {
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    loadSubscribers();
  }, []);

  const loadSubscribers = async () => {
    try {
      const data = await getSubscribers();
      setSubscribers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load subscribers:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubscriber = async () => {
    if (!email || !email.includes("@")) {
      alert("Please enter a valid email");
      return;
    }
    
    setAdding(true);
    try {
      const newSubscriber = await subscribeEmail(email.toLowerCase());
      setSubscribers((prev) => [...prev, newSubscriber]);
      setEmail("");
    } catch (error) {
      console.error("Failed to add subscriber:", error);
      alert("Failed to add subscriber");
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveSubscriber = async (id) => {
    if (!window.confirm("Remove this subscriber?")) return;
    try {
      await deleteSubscriber(id);
      setSubscribers((prev) => prev.filter((s) => s.id !== id));
    } catch (error) {
      console.error("Failed to remove subscriber:", error);
    }
  };

  const handleExport = () => {
    const activeSubscribers = subscribers.filter(s => s.status === "active");
    const csvContent = ["Email,Subscribed Date,Status"]
      .concat(activeSubscribers.map(s => `${s.email},${s.createdAt ? new Date(s.createdAt).toLocaleDateString() : ""},${s.status || "active"}`))
      .join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `subscribers_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading subscribers...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Newsletter Subscribers</h1>
          <p className="admin-page__count">{subscribers.length} subscribers</p>
        </div>
        <button className="admin-btn" onClick={handleExport}>
          <IoDownloadOutline />
          <span>Export CSV</span>
        </button>
      </header>

      <div className="subscribe-add">
        <input
          type="email"
          placeholder="Enter email to add..."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAddSubscriber()}
        />
        <button className="admin-btn" onClick={handleAddSubscriber} disabled={adding}>
          <IoMailOutline />
          <span>{adding ? "Adding..." : "Add Subscriber"}</span>
        </button>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>Subscribed</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {subscribers.map((subscriber) => (
              <tr key={subscriber.id}>
                <td>
                  <strong>{subscriber.email}</strong>
                </td>
                <td>
                  {subscriber.createdAt 
                    ? new Date(subscriber.createdAt).toLocaleDateString()
                    : subscriber.subscribedAt 
                      ? new Date(subscriber.subscribedAt).toLocaleDateString()
                      : "-"}
                </td>
                <td>
                  <span className={`admin-badge ${
                    subscriber.status === "active" ? "admin-badge--green" : "admin-badge--gray"
                  }`}>
                    {subscriber.status || "active"}
                  </span>
                </td>
                <td>
                  <button
                    className="admin-btn admin-btn--danger admin-btn--small"
                    onClick={() => handleRemoveSubscriber(subscriber.id)}
                  >
                    <IoCloseOutline />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {subscribers.length === 0 && (
          <div className="admin-table__empty">No subscribers yet</div>
        )}
      </div>
    </div>
  );
}

export default MarketingSubscribers;
