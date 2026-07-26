import { createContext, useCallback, useEffect, useState } from "react";
import { getCurrentUser, login as apiLogin, logout as apiLogout, register as apiRegister, createOrder as apiCreateOrder, addAddress as apiAddAddress, updateAddress as apiUpdateAddress, deleteAddress as apiDeleteAddress, createReturn as apiCreateReturn, setDefaultAddress as apiSetDefaultAddress, updateMeasurements as apiUpdateMeasurements, updateMyProfile as apiUpdateMyProfile, updateStylePreferences as apiUpdateStylePreferences, uploadAvatar as apiUploadAvatar } from "../api/productsService";
import { setTokens } from "../api/Products";

const ACCESS_TOKEN_KEY = "eve_access_token";
const REFRESH_TOKEN_KEY = "eve_refresh_token";
const USER_STORAGE_KEY = "eve_user";

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const setStoredUser = (user) => {
  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_STORAGE_KEY);
  }
};

const buildApiError = (error, fallbackMessage) => {
  const message = error?.response?.data?.error || error?.message || fallbackMessage;
  const nextError = new Error(message);
  nextError.requiresEmailVerification = Boolean(error?.response?.data?.requiresEmailVerification);
  nextError.email = error?.response?.data?.email || null;
  return nextError;
};

const normalizeUser = (user) => {
  if (!user) {
    return null;
  }

  return {
    ...user,
    name: user.name || `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email,
    avatar: user.avatar || "/images/user.jpg",
    isEmailVerified: user.isEmailVerified ?? user.isVerified ?? false,
    isVerified: user.isVerified ?? user.isEmailVerified ?? false,
  };
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(getStoredUser);
  const [isLoading, setIsLoading] = useState(true);

  const syncCurrentUser = useCallback((user) => {
    const normalizedUser = normalizeUser(user);
    setCurrentUser(normalizedUser);
    setStoredUser(normalizedUser);
    return normalizedUser;
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem(ACCESS_TOKEN_KEY);
      if (getStoredUser() && !token) {
        setStoredUser(null);
        setCurrentUser(null);
      }
      if (token) {
        try {
          const user = await getCurrentUser();
          if (user) {
            syncCurrentUser(user);
          } else {
            setStoredUser(null);
            setCurrentUser(null);
          }
        } catch (error) {
          localStorage.removeItem(ACCESS_TOKEN_KEY);
          localStorage.removeItem(REFRESH_TOKEN_KEY);
          setStoredUser(null);
          setCurrentUser(null);
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, [syncCurrentUser]);

  const signInWithEmail = useCallback(async ({ email, password }) => {
    try {
      const response = await apiLogin(email, password);
      const user = response.user;
      if (user) {
        return syncCurrentUser(user);
      }
      throw new Error("Login failed");
    } catch (error) {
      throw buildApiError(error, "Login failed");
    }
  }, [syncCurrentUser]);

  const completeOAuthSignIn = useCallback(async ({ accessToken, refreshToken }) => {
    if (!accessToken || !refreshToken) {
      throw new Error("Missing OAuth session tokens.");
    }

    setTokens(accessToken, refreshToken);
    const user = await getCurrentUser();

    if (!user) {
      throw new Error("Unable to load your account after Google sign-in.");
    }

    return syncCurrentUser(user);
  }, [syncCurrentUser]);

  const registerWithEmail = useCallback(async ({ name, firstName, lastName, phone, email, password }) => {
    const normalizedFullName = String(name || "").trim();
    const resolvedFirstName =
      String(firstName || "").trim() || normalizedFullName.split(/\s+/).filter(Boolean)[0] || "";
    const resolvedLastName =
      String(lastName || "").trim() ||
      normalizedFullName.split(/\s+/).filter(Boolean).slice(1).join(" ") ||
      "";

    if (!resolvedFirstName || !resolvedLastName) {
      throw new Error("Please provide both first and last name.");
    }

    try {
      const response = await apiRegister({
        email,
        password,
        firstName: resolvedFirstName,
        lastName: resolvedLastName,
        phone: phone ? String(phone).trim() : undefined,
      });
      const user = response.user;
      if (user) {
        syncCurrentUser(user);
      }
      return response;
    } catch (error) {
      throw buildApiError(error, "Registration failed");
    }
  }, [syncCurrentUser]);

  const signOut = useCallback(() => {
    apiLogout();
    setCurrentUser(null);
    setStoredUser(null);
  }, []);

  const updatePersonalInfo = useCallback(async (payload) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }

    const fullName = payload.name || `${payload.firstName || currentUser.firstName || ""} ${payload.lastName || currentUser.lastName || ""}`.trim();
    const [firstName, ...lastNameParts] = String(fullName || "").trim().split(/\s+/).filter(Boolean);

    const updatedProfile = await apiUpdateMyProfile({
      email: payload.email ?? currentUser.email,
      firstName: payload.firstName ?? firstName ?? currentUser.firstName ?? "",
      lastName: payload.lastName ?? (lastNameParts.join(" ") || currentUser.lastName || ""),
      phone: payload.phone ?? currentUser.phone ?? "",
      avatar: payload.avatar ?? currentUser.avatar ?? null,
    });

    return syncCurrentUser(updatedProfile);
  }, [currentUser, syncCurrentUser]);

  const addAddress = useCallback(async (addressData) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }
    const newAddress = await apiAddAddress(addressData);
    const updatedUser = {
      ...currentUser,
      addresses: [...(currentUser.addresses || []), newAddress],
    };
    setCurrentUser(updatedUser);
    setStoredUser(updatedUser);
    return newAddress;
  }, [currentUser]);

  const updateAddress = useCallback(async (addressId, addressData) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }
    const updatedAddress = await apiUpdateAddress(addressId, addressData);
    const updatedAddresses = (currentUser.addresses || []).map((addr) =>
      addr.id === addressId ? updatedAddress : addr
    );
    const updatedUser = { ...currentUser, addresses: updatedAddresses };
    setCurrentUser(updatedUser);
    setStoredUser(updatedUser);
    return updatedAddress;
  }, [currentUser]);

  const deleteAddress = useCallback(async (addressId) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }
    await apiDeleteAddress(addressId);
    const updatedAddresses = (currentUser.addresses || []).filter((addr) => addr.id !== addressId);
    const updatedUser = { ...currentUser, addresses: updatedAddresses };
    setCurrentUser(updatedUser);
    setStoredUser(updatedUser);
    return true;
  }, [currentUser]);

  const setDefaultAddress = useCallback(async (addressId) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }
    await apiSetDefaultAddress(addressId);
    const updatedAddresses = (currentUser.addresses || []).map((addr) => ({
      ...addr,
      isDefault: addr.id === addressId,
    }));
    const updatedUser = { ...currentUser, addresses: updatedAddresses };
    setCurrentUser(updatedUser);
    setStoredUser(updatedUser);
    return true;
  }, [currentUser]);

  const saveMeasurements = useCallback(async (measurements) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }
    const updatedUser = await apiUpdateMeasurements(measurements);
    return syncCurrentUser(updatedUser);
  }, [currentUser, syncCurrentUser]);

  const saveStylePreferences = useCallback(async (stylePreferences) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }
    const updatedUser = await apiUpdateStylePreferences(stylePreferences);
    return syncCurrentUser(updatedUser);
  }, [currentUser, syncCurrentUser]);

  const requestReturn = useCallback(async ({ orderId, reason }) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }
    const response = await apiCreateReturn({ orderId, reason });
    return response;
  }, [currentUser]);

  const updateAvatar = useCallback(async (avatarData) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }
    
    let avatarUrl = avatarData;
    if (avatarData.startsWith('data:')) {
      avatarUrl = await apiUploadAvatar(avatarData);
    }
    
    const updatedProfile = await apiUpdateMyProfile({ avatar: avatarUrl });
    syncCurrentUser(updatedProfile);
    return avatarUrl;
  }, [currentUser, syncCurrentUser]);

  const placeOrder = useCallback(async (orderData) => {
    if (!currentUser) {
      throw new Error("Please sign in first.");
    }
    const order = await apiCreateOrder(orderData);
    return order;
  }, [currentUser]);

  const hasRole = useCallback((...roles) => {
    if (!currentUser) return false;
    return roles.includes(currentUser.role);
  }, [currentUser]);

  const isAdmin = useCallback(() => {
    return currentUser?.role === "admin";
  }, [currentUser]);

  const isManager = useCallback(() => {
    if (!currentUser) return false;
    return ["admin", "catalogue_manager", "finance_manager", "marketing_manager", "delivery_manager", "ar_3d_developer"].includes(currentUser.role);
  }, [currentUser]);

  const canAccessRoute = useCallback((routePath) => {
    if (!currentUser) return false;
    
    const roleRouteMap = {
      "/admin": ["admin", "ar_3d_developer"],
      "/admin/ar-content": ["admin", "ar_3d_developer"],
      "/catalogue": ["admin", "catalogue_manager"],
      "/finance": ["admin", "finance_manager"],
      "/marketing": ["admin", "marketing_manager"],
      "/delivery": ["admin", "delivery_manager"],
    };

    const allowedRoles = roleRouteMap[routePath];
    if (!allowedRoles) return false;
    return allowedRoles.includes(currentUser.role);
  }, [currentUser]);

  const value = {
    currentUser,
    isLoading,
    isAuthenticated: !!currentUser,
    signInWithEmail,
    completeOAuthSignIn,
    registerWithEmail,
    signOut,
    updatePersonalInfo,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    saveMeasurements,
    saveStylePreferences,
    requestReturn,
    updateAvatar,
    placeOrder,
    hasRole,
    isAdmin,
    isManager,
    canAccessRoute,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;
