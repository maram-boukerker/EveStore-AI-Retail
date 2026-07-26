import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { getPublicFeatureFlags } from "../api/productsService";

const DEFAULT_FEATURE_FLAGS = {
  chatbot: true,
  ar: true,
};

const FeatureFlagsContext = createContext({
  featureFlags: DEFAULT_FEATURE_FLAGS,
  isLoading: true,
  refreshFeatureFlags: async () => DEFAULT_FEATURE_FLAGS,
  isFeatureEnabled: () => true,
});

export function FeatureFlagsProvider({ children }) {
  const [featureFlags, setFeatureFlags] = useState(DEFAULT_FEATURE_FLAGS);
  const [isLoading, setIsLoading] = useState(true);

  const refreshFeatureFlags = useCallback(async () => {
    try {
      const flags = await getPublicFeatureFlags();
      const nextFlags = {
        chatbot: flags?.chatbot ?? true,
        ar: flags?.ar ?? true,
      };
      setFeatureFlags(nextFlags);
      return nextFlags;
    } catch (error) {
      console.error("Failed to load feature flags:", error);
      setFeatureFlags(DEFAULT_FEATURE_FLAGS);
      return DEFAULT_FEATURE_FLAGS;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshFeatureFlags();
  }, [refreshFeatureFlags]);

  const value = useMemo(
    () => ({
      featureFlags,
      isLoading,
      refreshFeatureFlags,
      isFeatureEnabled: (key) => Boolean(featureFlags?.[key]),
    }),
    [featureFlags, isLoading, refreshFeatureFlags]
  );

  return (
    <FeatureFlagsContext.Provider value={value}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}

export default FeatureFlagsContext;
