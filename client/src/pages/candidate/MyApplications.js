import React, { useEffect, useState } from "react";
import { getMyApplications, withdrawApplication } from "../../services/candidateService";
import Card, { CardHeader } from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Spinner from "../../components/common/Spinner";
import Alert from "../../components/common/Alert";
import "./MyApplications.css";

const STATUS_VARIANT = { pending:"default", reviewed:"info", shortlisted:"warning", accepted:"success", rejected:"danger", withdrawn:"default" };

const MyApplications = () => {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    getMyApplications().then(({ data }) => setApps(data.data || []))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  const handleWithdraw = async (id) => {
    try {
      await withdrawApplication(id);
      setApps((prev) => prev.map((a) => a._id === id ? { ...a, status: "withdrawn" } : a));
      setSuccess("Application withdrawn");
    } catch (e) { setError(e.response?.data?.message || "Failed to withdraw"); }
  };

  const filtered = filter === "all" ? apps : apps.filter((a) => a.status === filter);

  if (loading) return <Spinner label="Loading applications..." />;

  return (
    <div className="myapps-page">
      <div className="myapps-header">
        <h1 className="myapps-title">My Applications</h1>
        <span className="myapps-count">{apps.length} total</span>
      </div>

      {error   && <Alert type="error"   message={error}   onClose={() => setError("")} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess("")} />}

      <div className="myapps-filters">
        {["all", "pending", "shortlisted", "accepted", "rejected"].map((s) => (
          <button key={s} className={`myapps-filter ${filter === s ? "active" : ""}`} onClick={() => setFilter(s)}>
            {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
            <span className="myapps-filter-count">{s === "all" ? apps.length : apps.filter((a) => a.status === s).length}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card padding="lg"><div className="myapps-empty"><p>No {filter === "all" ? "" : filter} applications</p></div></Card>
      ) : (
        <div className="myapps-list">
          {filtered.map((app) => (
            <Card key={app._id} padding="md">
              <div className="myapp-row">
                <div className="myapp-avatar">{app.internship?.company?.companyName?.[0] || "?"}</div>
                <div className="myapp-info">
                  <h3 className="myapp-title">{app.internship?.title}</h3>
                  <span className="myapp-company">{app.internship?.company?.companyName}</span>
                  <div className="myapp-meta">
                    <span>📍 {app.internship?.location}</span>
                    <span>⏱ {app.internship?.duration}</span>
                    <span>Applied {new Date(app.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="myapp-right">
                  <Badge variant={STATUS_VARIANT[app.status] || "default"}>{app.status}</Badge>
                  <div className="myapp-score">{app.matchScore}% match</div>
                  {["pending", "reviewed"].includes(app.status) && (
                    <Button variant="ghost" size="sm" onClick={() => handleWithdraw(app._id)}>Withdraw</Button>
                  )}
                </div>
              </div>
              {app.aiExplanation && (
                <div className="myapp-explanation">
                  <span className="myapp-exp-label">✦ AI Match Reason</span>
                  <p>{app.aiExplanation}</p>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyApplications;
