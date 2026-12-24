import { apiRequest } from "@/lib/api";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: "fan" | "admin";
}

interface AuthResponse {
  token: string;
  user: User;
}

export const signup = (payload: {
  name: string;
  email: string;
  password: string;
}) => {
  return apiRequest<AuthResponse>("/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const login = (payload: { email: string; password: string }) => {
  return apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const getMe = (token: string) => {
  return apiRequest<{ user: User }>("/auth/me", {
    token,
  });
};
