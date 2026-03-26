import React, { useEffect, useState } from "react";
import { getCompanyProfile, updateCompanyProfile } from "../../services/companyService";
import Card, { CardHeader } from "../../components/common/Card";
import Button from "../../components/common/Button";
import Alert from "../../components/common/Alert";
import Spinner from "../../components/common/Spinner";

const CompanyProfile = () => {
  const [form, setForm] = useState({ companyName:"", description:"", industry:"", website:"", headquarters:"", size:"", contactEmail:"", contactPhone:"" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState("");
  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    getCompanyProfile().then(({ data }) => setForm({ ...form, ...data.data }))
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true); setError(""); setSuccess("");
    try {
      await updateCompanyProfile(form);
      setSuccess("Company profile updated!");
    } catch (e) { setError(e.response?.data?.message || "Save failed"); }
    finally { setSaving(false); }
  };

  if (loading) return <Spinner />;

  const fields = [
    { key: "companyName", label: "Company Name", placeholder: "Acme Corp" },
    { key: "industry", label: "Industry", placeholder: "Technology, Finance, Healthcare..." },
    { key: "headquarters", label: "Headquarters", placeholder: "Mumbai, India" },
    { key: "website", label: "Website", placeholder: "https://yourcompany.com" },
    { key: "size", label: "Company Size", placeholder: "e.g. 51-200" },
    { key: "contactEmail", label: "Contact Email", placeholder: "hr@company.com" },
    { key: "contactPhone", label: "Contact Phone", placeholder: "+91 98765 43210" },
  ];

  return (
    <div style={{ maxWidth: 720, display: "flex", flexDirection: "column", gap: 20, animation: "fadeUp 0.4s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "1.8rem", fontWeight: 800 }}>Company Profile</h1>
        <Button variant="primary" loading={saving} onClick={handleSave}>Save Changes</Button>
      </div>
      {error   && <Alert type="error"   message={error}   onClose={() => setError("")} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess("")} />}
      <Card>
        <CardHeader title="Company Information" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {fields.map(({ key, label, placeholder }) => (
            <div key={key} style={{ display: "flex", flexDirection: "column", gap: 5, gridColumn: key === "description" ? "1/-1" : "auto" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--clr-text-2)" }}>{label}</label>
              <input value={form[key] || ""} onChange={(e) => setF(key, e.target.value)} placeholder={placeholder}
                style={{ background: "var(--clr-surface-2)", border: "1px solid var(--clr-border)", borderRadius: "var(--radius-sm)", color: "var(--clr-text)", padding: "9px 12px", fontSize: "0.9rem", fontFamily: "var(--font-body)" }} />
            </div>
          ))}
          <div style={{ gridColumn: "1/-1", display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--clr-text-2)" }}>About the Company</label>
            <textarea rows={5} value={form.description || ""} onChange={(e) => setF("description", e.target.value)} placeholder="Describe your company, culture, and mission..."
              style={{ background: "var(--clr-surface-2)", border: "1px solid var(--clr-border)", borderRadius: "var(--radius-sm)", color: "var(--clr-text)", padding: "9px 12px", fontSize: "0.9rem", fontFamily: "var(--font-body)", resize: "vertical", minHeight: 100 }} />
          </div>
        </div>
      </Card>
    </div>
  );
};

export default CompanyProfile;
