import api from "./api";

export const getCompanyProfile  = ()       => api.get("/companies/profile");
export const updateCompanyProfile = (data) => api.put("/companies/profile", data);
export const getApplicants = (internshipId, params) => api.get(`/applications/internship/${internshipId}`, { params });
export const updateApplicationStatus = (appId, data) => api.patch(`/applications/${appId}/status`, data);
