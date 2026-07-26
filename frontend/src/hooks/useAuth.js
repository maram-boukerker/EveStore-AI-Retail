import { useContext } from "react";
import AuthContext from "../context/AuthContext";

function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}

export default useAuth;

export const hasRole = (...roles) => {
  return (context) => {
    if (!context?.currentUser) return false;
    return roles.includes(context.currentUser.role);
  };
};

export const isAdmin = (context) => {
  return context?.currentUser?.role === "admin";
};

export const isManager = (context) => {
  if (!context?.currentUser) return false;
  return ["admin", "catalogue_manager", "finance_manager", "marketing_manager", "delivery_manager"].includes(context.currentUser.role);
};
