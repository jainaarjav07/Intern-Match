import api from "./api";

// Stats
export const getPlatformStats  = ()       => api.get("/admin/stats");
export const getDiversityStats = ()       => api.get("/admin/diversity-stats");

// Users
export const getAllUsers       = (params) => api.get("/admin/users", { params });
export const toggleUserStatus = (id)     => api.patch(`/admin/users/${id}/toggle-active`);
export const deleteUser       = (id)     => api.delete(`/admin/users/${id}`);

// Internships
export const getAllInternships    = (params) => api.get("/admin/internships", { params });
export const deleteInternship    = (id)     => api.delete(`/admin/internships/${id}`);

// Applications
export const getAllApplications   = (params) => api.get("/admin/applications", { params });