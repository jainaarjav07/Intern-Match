import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getApplicants, updateApplicationStatus } from "../../services/companyService";
import Card, { CardHeader } from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import SkillTags from "../../components/common/SkillTags";
import Spinner from "../../components/common/Spinner";
import Alert from "../../components/common/Alert";

const STATUS_OPTIONS = ["reviewed", "shortlisted", "accepted", "rejected"];
const STATUS_VAR = { pending:"default", reviewed:"info", shortlisted:"warning", accepted:"success", rejected:"danger" };

const ViewApplicants = () => {
  const { internshipId } = useParams();
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    getApplicants(internshipId)
      .then(({ data }) => setApplicants(data.data || []))
      .catch((e) => setError(e.response?.data?.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, [internshipId]);

  const handleStatusChange = async (appId, status) => {
    try {
      await updateApplicationStatus(appId, { status });
      setApplicants((prev) => prev.map((a) => a._id === appId ? { ...a, status } : a));
      setSuccess(`Application ${status}`);
    } catch (e) { setError(e.response?.data?.message || "Update failed"); }
  };

  if (loading) return <Spinner label="Loading applicants..." />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, animation: "fadeUp 0.4s ease" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Link to="/company/internships" style={{ color: "var(--clr-text-2)", fontSize: "0.88rem" }}>← Back</Link>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: 800 }}>Applicants</h1>
        <span style={{ background: "var(--clr-surface-2)", borderRadius: 999, padding: "2px 10px", fontSize: "0.82rem", color: "var(--clr-text-2)" }}>{applicants.length} total</span>
      </div>

      {error   && <Alert type="error"   message={error}   onClose={() => setError("")} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess("")} />}

      {applicants.length === 0 ? (
        <Card padding="lg"><div style={{ textAlign: "center", padding: "32px", color: "var(--clr-text-2)" }}>No applicants yet</div></Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {applicants.map((app, idx) => (
            <Card key={app._id} padding="md">
              <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                <div style={{ width: 44, height: 44, background: "var(--clr-primary-dim)", border: "1px solid var(--clr-primary)", borderRadius: "var(--radius-sm)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-display)", fontWeight: 800, color: "var(--clr-primary)", flexShrink: 0 }}>
                  #{idx + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 8 }}>
                    <div>
                      <h3 style={{ fontSize: "0.95rem", fontWeight: 700 }}>{app.candidate?.user?.name || "Candidate"}</h3>
                      <p style={{ fontSize: "0.8rem", color: "var(--clr-text-2)" }}>{app.candidate?.user?.email}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                      <div style={{ textAlign: "center" }}>
                        <div style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", fontWeight: 800, color: "var(--clr-primary)" }}>{app.matchScore}%</div>
                        <div style={{ fontSize: "0.7rem", color: "var(--clr-text-3)" }}>match</div>
                      </div>
                      <Badge variant={STATUS_VAR[app.status] || "default"}>{app.status}</Badge>
                    </div>
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <SkillTags skills={app.candidate?.skills || []} max={8} />
                  </div>
                  {app.aiExplanation && (
                    <div style={{ background: "var(--clr-surface-2)", borderLeft: "3px solid var(--clr-primary)", borderRadius: "var(--radius-sm)", padding: "8px 12px", marginBottom: 10 }}>
                      <p style={{ fontSize: "0.82rem", color: "var(--clr-text-2)" }}>{app.aiExplanation}</p>
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {STATUS_OPTIONS.map((s) => (
                      <Button key={s} variant={app.status === s ? "primary" : "secondary"} size="sm" onClick={() => handleStatusChange(app._id, s)}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ViewApplicants;
