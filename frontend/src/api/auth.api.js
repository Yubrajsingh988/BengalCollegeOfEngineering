// src/api/auth.api.js
import axiosClient from "./axiosClient";

export const registerUser    = (payload) => axiosClient.post("/auth/register", payload);
export const verifyRegistration = (payload) => axiosClient.post("/auth/register/verify", payload);
export const resendRegistrationOtp = (payload) => axiosClient.post("/auth/register/resend", payload);
export const loginUser       = (payload) => axiosClient.post("/auth/login", payload);
export const logoutUser      = ()         => axiosClient.post("/auth/logout");
export const refreshToken    = ()         => axiosClient.post("/auth/refresh");
export const requestPasswordReset = (payload) => axiosClient.post("/auth/forgot-password/request", payload);
export const verifyPasswordResetOtp = (payload) => axiosClient.post("/auth/forgot-password/verify", payload);
export const resetPassword   = (payload) => axiosClient.post("/auth/reset-password", payload);
export const changePassword  = (payload) => axiosClient.patch("/auth/change-password", payload);
export const verifyEmail     = (payload) => axiosClient.post("/auth/verify-email", payload);
export const resendVerification = (payload) => axiosClient.post("/auth/resend-verification", payload);
