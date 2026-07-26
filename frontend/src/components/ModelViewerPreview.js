/* eslint-disable react/no-unknown-property */
import { useEffect, useRef, useState } from "react";
import { IoCubeOutline } from "react-icons/io5";
import { trackArAnalyticsEvent } from "../api/productsService";

const MODEL_VIEWER_SCRIPT_URL = "https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js";

let modelViewerScriptPromise = null;

const ensureModelViewerScript = () => {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }

  if (window.customElements?.get("model-viewer")) {
    return Promise.resolve();
  }

  if (modelViewerScriptPromise) {
    return modelViewerScriptPromise;
  }

  modelViewerScriptPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[data-model-viewer-script="true"]');

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(), { once: true });
      existingScript.addEventListener("error", () => reject(new Error("Failed to load model-viewer")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.type = "module";
    script.src = MODEL_VIEWER_SCRIPT_URL;
    script.async = true;
    script.dataset.modelViewerScript = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load model-viewer"));
    document.head.appendChild(script);
  });

  return modelViewerScriptPromise;
};

function ModelViewerPreview({
  modelUrl,
  productId = "",
  productTitle = "Product",
  analyticsType = "model",
  height = 360,
}) {
  const viewerRef = useRef(null);
  const loadStartRef = useRef(0);
  const [isScriptReady, setIsScriptReady] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(modelUrl));
  const [hasError, setHasError] = useState(false);
  const [loadTime, setLoadTime] = useState(null);

  useEffect(() => {
    let isMounted = true;

    ensureModelViewerScript()
      .then(() => {
        if (isMounted) {
          setIsScriptReady(true);
        }
      })
      .catch((error) => {
        console.error(error);
        if (isMounted) {
          setHasError(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!modelUrl) {
      setIsLoading(false);
      setHasError(false);
      setLoadTime(null);
      return;
    }

    loadStartRef.current = window.performance?.now?.() || Date.now();
    setIsLoading(true);
    setHasError(false);
    setLoadTime(null);
  }, [modelUrl]);

  useEffect(() => {
    const viewerElement = viewerRef.current;

    if (!viewerElement || !isScriptReady || !modelUrl) {
      return undefined;
    }

    const handleLoad = () => {
      const endTime = window.performance?.now?.() || Date.now();
      const duration = Math.max(0, Math.round(endTime - loadStartRef.current));
      setIsLoading(false);
      setHasError(false);
      setLoadTime(duration);
      void trackArAnalyticsEvent({ productId, type: analyticsType, loadTime: duration });
    };

    const handleError = () => {
      setIsLoading(false);
      setHasError(true);
      setLoadTime(null);
    };

    viewerElement.addEventListener("load", handleLoad);
    viewerElement.addEventListener("error", handleError);

    return () => {
      viewerElement.removeEventListener("load", handleLoad);
      viewerElement.removeEventListener("error", handleError);
    };
  }, [analyticsType, isScriptReady, modelUrl, productId]);

  if (!modelUrl) {
    return (
      <div className="model-viewer-preview model-viewer-preview--empty">
        <IoCubeOutline />
        <p>3D preview unavailable for this product.</p>
      </div>
    );
  }

  return (
    <div className="model-viewer-preview">
      <div className="model-viewer-preview__frame" style={{ minHeight: `${height}px` }}>
        {isScriptReady ? (
          <model-viewer
            ref={viewerRef}
            src={modelUrl}
            alt={`${productTitle} 3D preview`}
            camera-controls
            auto-rotate
            shadow-intensity="1"
            exposure="1"
            environment-image="neutral"
            interaction-prompt="auto"
            touch-action="pan-y"
            className="model-viewer-preview__viewer"
          />
        ) : (
          <div className="model-viewer-preview__placeholder">Loading 3D previewer...</div>
        )}

        {isLoading ? (
          <div className="model-viewer-preview__status">Preparing 3D preview...</div>
        ) : null}
        {hasError ? (
          <div className="model-viewer-preview__status model-viewer-preview__status--error">
            3D preview unavailable for this product.
          </div>
        ) : null}
      </div>

      <div className="model-viewer-preview__meta">
        <span>{loadTime ? `Loaded in ${loadTime} ms` : "Preview updates automatically after upload."}</span>
        <span>Use drag, zoom, and rotate to inspect the asset.</span>
      </div>
    </div>
  );
}

export default ModelViewerPreview;
