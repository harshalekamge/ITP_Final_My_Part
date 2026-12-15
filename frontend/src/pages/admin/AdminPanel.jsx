// Admin panel: fills in the ITP placeholder panel with real tools.
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DOMPurify from "dompurify";
import { api } from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import "./AdminPanel.css";

const TABS = ["Overview", "Users", "Messages", "Subscribers", "Flagged posts"];
const STAT_LABELS = {
  users: "Users", admins: "Admins", cards: "Knowledge cards", products: "Products",
  centers: "Recycle centres", upcycling: "Upcycling ideas", posts: "Forum posts",
  questions: "Forum questions", messages: "Unread messages", subscribers: "Subscribers",
  flaggedPosts: "Flagged posts",
};

export default function AdminPanel() {
  const { user } = useAuth();
  const [tab, setTab] = useState("Overview");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [flagged, setFlagged] = useState([]);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const [s, u, m, sub, f] = await Promise.all([
        api("/api/admin/stats"), api("/api/admin/users"), api("/api/admin/messages"),
        api("/api/admin/subscribers"), api("/api/admin/flagged-posts"),
      ]);
      setStats(s.stats); setUsers(u.users); setMessages(m.messages);
      setSubscribers(sub.subscribers); setFlagged(f.posts);
    } catch (e) {
      setNotice(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const run = async (fn, ok) => {
    try { await fn(); setNotice(ok); await load(); } catch (e) { setNotice(e.message); }
  };

  return (
    <div className="admin-panel">
      <h1>Admin Panel</h1>
      <p className="admin-sub">Signed in as {user?.name}.</p>
      <div className="admin-tabs">
        {TABS.map((t) => (
          <button key={t} className={t === tab ? "active" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      {notice && <p className="admin-notice">{notice}</p>}

      {tab === "Overview" && (
        <>
          <div className="admin-stats">
            {stats && Object.entries(STAT_LABELS).map(([k, label]) => (
              <div key={k} className="admin-stat"><span>{stats[k]}</span>{label}</div>
            ))}
          </div>
          <h2>Manage content</h2>
          <div className="admin-links">
            <Link to="/admin/cards/new">Add Knowledge Hub card</Link>
            <Link to="/awareness-hub">Edit Knowledge Hub cards</Link>
            <Link to="/admin/products/new">Add plastic product</Link>
            <Link to="/products">Edit products</Link>
            <Link to="/recycle-centers">Manage recycle centres</Link>
            <Link to="/recycling-directory">Moderate upcycling ideas</Link>
            <Link to="/community-forum">Moderate the forum</Link>
          </div>
        </>
      )}

      {tab === "Users" && (
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Verified</th><th>Role</th><th>Status</th></tr></thead>
          <tbody>
            {users.map((u) => {
              const self = u._id === user?._id || u.email === user?.email;
              return (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.isAccountVerified ? "Yes" : "No"}</td>
                  <td>
                    <select value={u.role} disabled={self}
                      onChange={(e) => run(() => api(`/api/admin/users/${u._id}`, { method: "PUT", body: { role: e.target.value } }), "Role updated.")}>
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>
                    <select value={u.status} disabled={self}
                      onChange={(e) => run(() => api(`/api/admin/users/${u._id}`, { method: "PUT", body: { status: e.target.value } }), "Status updated.")}>
                      <option value="active">active</option>
                      <option value="disabled">disabled</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {tab === "Messages" && (
        <div className="admin-list">
          {messages.length === 0 && <p>No messages yet.</p>}
          {messages.map((m) => (
            <div key={m._id} className={`admin-card ${m.handled ? "done" : ""}`}>
              <strong>{m.subject}</strong>
              <div className="admin-meta">{m.name} · {m.email} · {new Date(m.createdAt).toLocaleString()}</div>
              <p>{m.message}</p>
              <button onClick={() => run(() => api(`/api/admin/messages/${m._id}`, { method: "PUT", body: { handled: !m.handled } }), "Message updated.")}>
                {m.handled ? "Mark as unread" : "Mark as handled"}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "Subscribers" && (
        <table className="admin-table">
          <thead><tr><th>Email</th><th>Subscribed</th></tr></thead>
          <tbody>
            {subscribers.map((s) => (
              <tr key={s._id}><td>{s.email}</td><td>{new Date(s.createdAt).toLocaleDateString()}</td></tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === "Flagged posts" && (
        <div className="admin-list">
          {flagged.length === 0 && <p>No flagged posts.</p>}
          {flagged.map((p) => (
            <div key={p._id} className="admin-card">
              <div className="admin-meta">{p.author || "Unknown"} · {p.flags} flag(s)</div>
              <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(p.content) }} />
              <div className="admin-actions">
                <button onClick={() => run(() => api(`/api/admin/flagged-posts/${p._id}/clear`, { method: "PUT" }), "Flags cleared.")}>Keep post</button>
                <button className="danger" onClick={() => window.confirm("Delete this post?") && run(() => api(`/api/forum/posts/${p._id}`, { method: "DELETE" }), "Post deleted.")}>Delete post</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
