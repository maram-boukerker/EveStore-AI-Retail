export const getStoreRedirectByRole = (role) => {
  if (role === "admin") return "/admin";
  if (role === "ar_3d_developer") return "/admin/ar-content";
  if (role === "catalogue_manager") return "/catalogue";
  if (role === "finance_manager") return "/finance";
  if (role === "marketing_manager") return "/marketing";
  if (role === "delivery_manager") return "/delivery";
  return "/account";
};

export const INTERNAL_ROLES = new Set([
  "admin",
  "ar_3d_developer",
  "catalogue_manager",
  "finance_manager",
  "marketing_manager",
  "delivery_manager",
]);

export const isInternalRole = (role) => INTERNAL_ROLES.has(String(role || "").trim());

export const OPS_SIGNIN_PATH = "/ops-signin";

export const getOpsRedirectByRole = (role) => {
  if (role === "admin") return "/admin";
  if (role === "ar_3d_developer") return "/admin/ar-content";
  if (role === "catalogue_manager") return "/catalogue";
  if (role === "finance_manager") return "/finance";
  if (role === "marketing_manager") return "/marketing";
  if (role === "delivery_manager") return "/delivery";
  return OPS_SIGNIN_PATH;
};
