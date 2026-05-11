import { useState, useEffect, useCallback, useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import createContextHook from "@nkzw/create-context-hook";
import { authApi, profileApi, clearToken } from "@/services/api";
import type { Profile, LoginRequest, RegisterRequest } from "@/types";
import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "agentum_jwt_token";

export const [AuthProvider, useAuth] = createContextHook(() => {
  const [user, setUser] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const checkSession = useCallback(async () => {
    try {
      console.log("[Auth] Checking session...");
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      console.log("[Auth] Stored token exists:", !!token);

      if (!token) {
        console.log("[Auth] No token found, user not authenticated");
        setIsAuthenticated(false);
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const session = await authApi.session();
        console.log("[Auth] Session check response - user id:", session?.user?.id, "role:", session?.user?.role);

        if (session?.user && (session.user.id || session.user.email)) {
          try {
            const profile = await profileApi.get();
            setUser(profile);
            setIsAuthenticated(true);
            console.log("[Auth] Profile loaded with full data:", profile.fullName, "partnerNumber:", profile.partnerNumber);
          } catch (profileErr) {
            console.log("[Auth] Profile fetch failed, using session user:", profileErr);
            setUser(session.user);
            setIsAuthenticated(true);
          }
        } else {
          console.log("[Auth] Session response has no valid user, trying profile...");
          try {
            const profile = await profileApi.get();
            setUser(profile);
            setIsAuthenticated(true);
            console.log("[Auth] Profile fetched:", profile.fullName);
          } catch (profileErr) {
            console.log("[Auth] Profile fetch also failed:", profileErr);
            await clearToken();
            setIsAuthenticated(false);
            setUser(null);
          }
        }
      } catch (sessionErr) {
        console.log("[Auth] Session check failed:", sessionErr);
        await clearToken();
        setIsAuthenticated(false);
        setUser(null);
      }
    } catch (error) {
      console.log("[Auth] Unexpected error in checkSession:", error);
      await clearToken();
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      console.log("[Auth] Login attempt for:", credentials.email);

      const session = await authApi.login(credentials);
      console.log("[Auth] Login result - hasUser:", !!(session?.user), "hasToken:", !!session?.token);

      // Always fetch full profile to ensure partnerNumber, tier, etc. are loaded
      let profile: Profile;
      try {
        profile = await profileApi.get();
        console.log("[Auth] Full profile loaded after login:", profile.fullName, "partnerNumber:", profile.partnerNumber);
      } catch (err) {
        console.log("[Auth] Profile fetch failed, using login response:", err);
        profile = session.user;
      }

      return profile;
    },
    onSuccess: (profile) => {
      setUser(profile);
      setIsAuthenticated(true);
      console.log("[Auth] Login complete, authenticated as:", profile.fullName);
    },
    onError: (error) => {
      console.log("[Auth] Login mutation error:", error.message);
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterRequest) => {
      console.log("[Auth] Register attempt for:", data.email);
      const session = await authApi.register(data);

      let profile: Profile;
      try {
        profile = await profileApi.get();
      } catch {
        profile = session.user;
      }
      return profile;
    },
    onSuccess: (profile) => {
      setUser(profile);
      setIsAuthenticated(true);
      console.log("[Auth] Register complete:", profile.fullName);
    },
    onError: (error) => {
      console.log("[Auth] Register error:", error.message);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        await authApi.logout();
      } catch {
        console.log("[Auth] Logout API failed, clearing locally");
      }
      await clearToken();
    },
    onSuccess: () => {
      setUser(null);
      setIsAuthenticated(false);
      console.log("[Auth] Logged out");
    },
  });

  return useMemo(() => ({
    user,
    isLoading,
    isAuthenticated,
    login: loginMutation.mutateAsync,
    loginError: loginMutation.error?.message ?? null,
    isLoggingIn: loginMutation.isPending,
    register: registerMutation.mutateAsync,
    registerError: registerMutation.error?.message ?? null,
    isRegistering: registerMutation.isPending,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
    refreshProfile: checkSession,
  }), [
    user,
    isLoading,
    isAuthenticated,
    loginMutation.mutateAsync,
    loginMutation.error,
    loginMutation.isPending,
    registerMutation.mutateAsync,
    registerMutation.error,
    registerMutation.isPending,
    logoutMutation.mutate,
    logoutMutation.isPending,
    checkSession,
  ]);
});
