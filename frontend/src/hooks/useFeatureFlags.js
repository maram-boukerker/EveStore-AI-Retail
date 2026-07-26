import { useContext } from "react";
import FeatureFlagsContext from "../context/FeatureFlagsContext";

function useFeatureFlags() {
  return useContext(FeatureFlagsContext);
}

export default useFeatureFlags;
