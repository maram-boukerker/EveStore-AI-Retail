import { useEffect, useMemo, useRef, useState } from "react";
import {
  IoChevronBackOutline,
  IoCloudUploadOutline,
  IoDownloadOutline,
  IoExpandOutline,
  IoImageOutline,
  IoSparklesOutline,
} from "react-icons/io5";
import { requestAiTryOn } from "../api/productsService";

const extensionForMime = (mime = "") => {
  if (mime.includes("png")) return ".png";
  if (mime.includes("jpeg") || mime.includes("jpg")) return ".jpg";
  if (mime.includes("webp")) return ".webp";
  if (mime.includes("gif")) return ".gif";
  return ".png";
};

function AiTryOnExperience({ option, product, onBack = null }) {
  const fileInputRef = useRef(null);
  const resultBlobUrlRef = useRef("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [result, setResult] = useState(null);
  const [resultBlob, setResultBlob] = useState(null);
  const [resultDisplayUrl, setResultDisplayUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl("");
      return undefined;
    }

    const nextPreviewUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(nextPreviewUrl);

    return () => {
      URL.revokeObjectURL(nextPreviewUrl);
    };
  }, [selectedFile]);

  useEffect(() => {
    setSelectedFile(null);
    setResult(null);
    setError("");
    setLoading(false);
  }, [product?.id, option?.id]);

  /** Always POST to the EveStore AI Try-On route; model version lives on the product and is used server-side only. */
  const AI_TRY_ON_API_PATH = "/ai-try-on";
  const apiRouteDisplay = "/api/ai-try-on";
  const modelVersionLabel = product?.aiTryOnEndpoint
    ? String(product.aiTryOnEndpoint).length > 24
      ? `${String(product.aiTryOnEndpoint).slice(0, 12)}…${String(product.aiTryOnEndpoint).slice(-8)}`
      : product.aiTryOnEndpoint
    : "—";
  const providerLabel = option?.provider || product?.aiTryOnProvider || "Replicate";
  const resultImageUrl = result?.imageUrl || "";
  const downloadName = useMemo(
    () => `${product?.slug || product?.id || "ai-try-on"}-result`,
    [product?.id, product?.slug]
  );
  const canDownloadResult = Boolean(resultBlob);
  const resultActionLabel = canDownloadResult ? "Download result" : "View full result";

  useEffect(() => {
    setResultBlob(null);
    if (!resultImageUrl) {
      setResultDisplayUrl("");
      return undefined;
    }

    setResultDisplayUrl(resultImageUrl);
    const controller = new AbortController();

    (async () => {
      try {
        const response = await fetch(resultImageUrl, {
          mode: "cors",
          credentials: "omit",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error("fetch failed");
        }
        const blob = await response.blob();
        if (resultBlobUrlRef.current) {
          URL.revokeObjectURL(resultBlobUrlRef.current);
          resultBlobUrlRef.current = "";
        }
        const nextUrl = URL.createObjectURL(blob);
        resultBlobUrlRef.current = nextUrl;
        setResultBlob(blob);
        setResultDisplayUrl(nextUrl);
      } catch (fetchError) {
        if (fetchError?.name === "AbortError") {
          return;
        }
        setResultBlob(null);
        setResultDisplayUrl(resultImageUrl);
      }
    })();

    return () => {
      controller.abort();
      if (resultBlobUrlRef.current) {
        URL.revokeObjectURL(resultBlobUrlRef.current);
        resultBlobUrlRef.current = "";
      }
    };
  }, [resultImageUrl]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file.");
      setSelectedFile(null);
      setResult(null);
      if (event.target) {
        event.target.value = "";
      }
      return;
    }

    setError("");
    setSelectedFile(file);
    setResult(null);

    if (event.target) {
      event.target.value = "";
    }
  };

  const handleGenerate = async () => {
    if (!product?.id) {
      setError("This product is unavailable for AI try-on right now.");
      return;
    }

    if (!selectedFile) {
      setError("Please choose a photo before starting the AI try-on.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await requestAiTryOn({
        productId: product.id,
        file: selectedFile,
        endpoint: AI_TRY_ON_API_PATH,
      });
      setResult(response);
    } catch (requestError) {
      console.error("AI try-on request failed:", requestError);
      const apiError = requestError?.response?.data?.error || "";
      const retryGuidance = requestError?.response?.data?.retryGuidance || "";
      setError([apiError || "Unable to generate the AI try-on preview.", retryGuidance].filter(Boolean).join(" "));
    } finally {
      setLoading(false);
    }
  };

  const handleResultAction = () => {
    if (resultBlob) {
      const objectUrl = URL.createObjectURL(resultBlob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `${downloadName}${extensionForMime(resultBlob.type)}`;
      anchor.rel = "noopener";
      anchor.click();
      URL.revokeObjectURL(objectUrl);
      return;
    }
    if (resultDisplayUrl) {
      window.open(resultDisplayUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="immersive-ai">
      <div className="immersive-ai__card immersive-ai__card--interactive">
        <div className="immersive-ai__hero">
          <div>
            {onBack ? (
              <button type="button" className="immersive-ai__back" onClick={onBack}>
                <IoChevronBackOutline />
                <span>Back to 3D</span>
              </button>
            ) : null}
            <p className="immersive-ai__eyebrow">AI Try-On</p>
            <h3 className="immersive-ai__title">Preview {product?.title} on your photo</h3>
            <p className="immersive-ai__copy">
              Upload a clear selfie or portrait photo, then generate an AI image of you wearing
              this product.
            </p>
          </div>

          <div className="immersive-ai__status" role="status" aria-live="polite">
            <span className="immersive-ai__status-dot" aria-hidden="true" />
            <span>{loading ? "Generating try-on preview..." : "Ready for upload"}</span>
          </div>
        </div>

        <dl className="immersive-ai__details">
          <div className="immersive-ai__detail">
            <dt>Provider</dt>
            <dd>{providerLabel}</dd>
          </div>
          <div className="immersive-ai__detail">
            <dt>API</dt>
            <dd>{apiRouteDisplay}</dd>
          </div>
          <div className="immersive-ai__detail">
            <dt>Model version</dt>
            <dd title={product?.aiTryOnEndpoint || undefined}>{modelVersionLabel}</dd>
          </div>
          <div className="immersive-ai__detail">
            <dt>Mode</dt>
            <dd>Uploaded image try-on</dd>
          </div>
        </dl>

        <div className="immersive-ai__actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="immersive-ai__input"
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="immersive-ai__action"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
          >
            <IoImageOutline />
            <span>{selectedFile ? "Replace photo" : "Upload photo"}</span>
          </button>
          <button
            type="button"
            className="immersive-ai__generate"
            onClick={handleGenerate}
            disabled={loading || !selectedFile}
          >
            {loading ? (
              <>
                <IoSparklesOutline />
                <span>Generating...</span>
              </>
            ) : (
              <>
                <IoCloudUploadOutline />
                <span>Generate AI Try-On</span>
              </>
            )}
          </button>
        </div>

        {selectedFile ? (
          <div className="immersive-ai__selection">
            <span>Selected photo: {selectedFile.name}</span>
          </div>
        ) : null}

        {error ? <p className="immersive-ai__error">{error}</p> : null}

        <div className="immersive-ai__results immersive-ai__comparison">
          <div className="immersive-ai__preview-card">
            <p className="immersive-ai__preview-label">Your upload</p>
            <div className="immersive-ai__preview-card-image-wrap">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Selected try-on upload preview"
                  className="immersive-ai__preview-image"
                />
              ) : (
                <div className="immersive-ai__placeholder">
                  <IoImageOutline />
                  <span>Upload a photo to preview it here.</span>
                </div>
              )}
            </div>
            <div className="immersive-ai__preview-card-footer immersive-ai__preview-card-footer--spacer" aria-hidden="true" />
          </div>

          <div className="immersive-ai__preview-card">
            <p className="immersive-ai__preview-label">AI result</p>
            <div className="immersive-ai__preview-card-image-wrap">
              {resultImageUrl ? (
                <img
                  src={resultDisplayUrl || resultImageUrl}
                  alt={`AI try-on result for ${product?.title || "product"}`}
                  className="immersive-ai__preview-image"
                />
              ) : (
                <div className="immersive-ai__placeholder">
                  <IoSparklesOutline />
                  <span>The generated try-on preview will appear here.</span>
                </div>
              )}
            </div>
            <div className="immersive-ai__preview-card-footer">
              {resultImageUrl ? (
                <button
                  type="button"
                  className="immersive-ai__download"
                  onClick={handleResultAction}
                >
                  {canDownloadResult ? <IoDownloadOutline /> : <IoExpandOutline />}
                  <span>{resultActionLabel}</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {result?.message ? <p className="immersive-ai__helper">{result.message}</p> : null}
        {result?.warning ? <p className="immersive-ai__helper">{result.warning}</p> : null}
        {result?.retryGuidance ? <p className="immersive-ai__helper">{result.retryGuidance}</p> : null}
      </div>
    </div>
  );
}

export default AiTryOnExperience;
