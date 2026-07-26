import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { trackArAnalyticsEvent } from "../api/productsService";

const DEFAULT_CANVAS_SIZE = 480;
const MODEL_FIT_SCALE = 1.45;
const MODEL_FIT_PADDING = 1.35;
const MODEL_ZOOM_STEP = 0.14;

const getContainerSize = (element) => {
  const width = Math.max(element?.clientWidth || 0, DEFAULT_CANVAS_SIZE);
  const height = Math.max(element?.clientHeight || 0, DEFAULT_CANVAS_SIZE);

  return { width, height };
};

function Product3DViewer({
  modelUrl,
  productTitle,
  cameraAction = null,
  cameraActions = [],
  productId = "",
}) {
  const stageRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const defaultViewRef = useRef(null);
  const frameRef = useRef(0);
  const resizeObserverRef = useRef(null);
  const loadStartRef = useRef(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isAutoRotateEnabled, setIsAutoRotateEnabled] = useState(true);
  const resolvedCameraActions = useMemo(() => {
    if (Array.isArray(cameraActions) && cameraActions.length) {
      return cameraActions;
    }

    return cameraAction ? [cameraAction] : [];
  }, [cameraAction, cameraActions]);

  useEffect(() => {
    loadStartRef.current = window.performance?.now?.() || Date.now();
    setIsLoading(Boolean(modelUrl));
    setHasError(false);
    setLoadingProgress(0);
    setIsAutoRotateEnabled(true);
    defaultViewRef.current = null;
  }, [modelUrl]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = isAutoRotateEnabled;
    }
  }, [isAutoRotateEnabled]);

  const handleZoom = useCallback((direction) => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;

    if (!controls || !camera) {
      return;
    }

    const offset = camera.position.clone().sub(controls.target);
    const currentDistance = offset.length();
    const zoomAmount = Math.max(currentDistance * MODEL_ZOOM_STEP, 0.18);
    const nextDistance = THREE.MathUtils.clamp(
      currentDistance + direction * zoomAmount,
      controls.minDistance,
      controls.maxDistance
    );

    camera.position.copy(controls.target).add(offset.setLength(nextDistance));
    controls.update();
  }, []);

  const handleResetView = useCallback(() => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    const defaultView = defaultViewRef.current;

    if (!controls || !camera || !defaultView) {
      return;
    }

    camera.position.copy(defaultView.position);
    controls.target.copy(defaultView.target);
    controls.update();
  }, []);

  useEffect(() => {
    const stageElement = stageRef.current;

    if (!stageElement || !modelUrl) {
      return undefined;
    }

    let isMounted = true;
    let currentModel = null;

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.2, 3.3);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    stageElement.innerHTML = "";
    stageElement.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 1.5;
    controls.maxDistance = 6.5;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.8;
    controlsRef.current = controls;

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.8);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    const fillLight = new THREE.DirectionalLight(0xfff1ec, 1.5);
    const rimLight = new THREE.DirectionalLight(0xf0e4ff, 1.2);

    keyLight.position.set(3.5, 4.5, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    fillLight.position.set(-3, 2.2, 3);
    rimLight.position.set(-2.4, 1.5, -4);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(3.8, 64),
      new THREE.ShadowMaterial({ color: 0x6f0004, opacity: 0.14 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.05;
    floor.receiveShadow = true;

    scene.add(ambientLight, keyLight, fillLight, rimLight, floor);

    const resizeRenderer = () => {
      const { width, height } = getContainerSize(stageElement);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    resizeRenderer();

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (!isMounted) {
          return;
        }

        currentModel = gltf.scene;
        currentModel.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        const boundingBox = new THREE.Box3().setFromObject(currentModel);
        const size = boundingBox.getSize(new THREE.Vector3());
        const center = boundingBox.getCenter(new THREE.Vector3());
        const largestDimension = Math.max(size.x, size.y, size.z, 0.001);
        const scaleFactor = MODEL_FIT_SCALE / largestDimension;

        currentModel.scale.setScalar(scaleFactor);
        currentModel.position.sub(center.multiplyScalar(scaleFactor));

        scene.add(currentModel);

        const scaledBox = new THREE.Box3().setFromObject(currentModel);
        const scaledSize = scaledBox.getSize(new THREE.Vector3());
        const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
        const verticalFov = THREE.MathUtils.degToRad(camera.fov);
        const fitHeightDistance =
          scaledSize.y / Math.max(2 * Math.tan(verticalFov / 2), 0.001);
        const fitWidthDistance =
          scaledSize.x / Math.max(2 * camera.aspect * Math.tan(verticalFov / 2), 0.001);
        const fitDepthDistance = scaledSize.z * 1.85;
        const distance =
          Math.max(fitHeightDistance, fitWidthDistance, fitDepthDistance, 2.5) *
          MODEL_FIT_PADDING;

        controls.target.copy(scaledCenter);
        controls.minDistance = Math.max(distance * 0.5, 1.2);
        controls.maxDistance = Math.max(distance * 1.85, controls.minDistance + 1);
        camera.position.set(
          scaledCenter.x + scaledSize.x * 0.04,
          scaledCenter.y + scaledSize.y * 0.12,
          scaledCenter.z + distance
        );
        camera.lookAt(scaledCenter);
        controls.update();
        defaultViewRef.current = {
          position: camera.position.clone(),
          target: controls.target.clone(),
        };

        setHasError(false);
        setIsLoading(false);
        setLoadingProgress(100);
        void trackArAnalyticsEvent({
          productId,
          type: "model",
          loadTime: Math.max(
            0,
            Math.round((window.performance?.now?.() || Date.now()) - loadStartRef.current)
          ),
        });
      },
      (event) => {
        if (!isMounted) {
          return;
        }

        if (!event.total) {
          setLoadingProgress(60);
          return;
        }

        setLoadingProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      },
      () => {
        if (!isMounted) {
          return;
        }

        setHasError(true);
        setIsLoading(false);
      }
    );

    const animate = () => {
      controls.update();
      renderer.render(scene, camera);
      frameRef.current = window.requestAnimationFrame(animate);
    };

    animate();

    if (typeof ResizeObserver === "function") {
      const resizeObserver = new ResizeObserver(() => resizeRenderer());
      resizeObserver.observe(stageElement);
      resizeObserverRef.current = resizeObserver;
    } else {
      window.addEventListener("resize", resizeRenderer);
    }

    return () => {
      isMounted = false;

      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
        resizeObserverRef.current = null;
      } else {
        window.removeEventListener("resize", resizeRenderer);
      }

      window.cancelAnimationFrame(frameRef.current);
      controls.dispose();
      renderer.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      defaultViewRef.current = null;

      if (currentModel) {
        scene.remove(currentModel);
      }

      stageElement.innerHTML = "";
    };
  }, [modelUrl, productId]);

  if (!modelUrl) {
    return (
      <div className="immersive-viewer immersive-viewer--empty" role="status">
        <p className="immersive-viewer__fallback-title">3D preview unavailable for this product.</p>
        <p className="immersive-viewer__fallback-copy">
          There is no 3D model URL configured for this item yet.
        </p>
      </div>
    );
  }

  return (
    <div className="immersive-viewer">
      <div className="immersive-viewer__stage">
        <div className="immersive-viewer__stage-controls">
          <button
            type="button"
            className="immersive-viewer__toggle"
            onClick={() => handleZoom(1)}
            aria-label="Zoom out 3D model"
          >
            Zoom out
          </button>
          <button
            type="button"
            className="immersive-viewer__toggle"
            onClick={handleResetView}
            aria-label="Reset 3D model view"
          >
            Reset
          </button>
          <button
            type="button"
            className="immersive-viewer__toggle"
            onClick={() => handleZoom(-1)}
            aria-label="Zoom in 3D model"
          >
            Zoom in
          </button>
          <button
            type="button"
            className={`immersive-viewer__toggle ${isAutoRotateEnabled ? "is-active" : ""}`.trim()}
            onClick={() => setIsAutoRotateEnabled((previousValue) => !previousValue)}
            aria-pressed={isAutoRotateEnabled}
          >
            Auto-rotate
          </button>
        </div>
        <div className="immersive-viewer__stage-footer">
          <div className="immersive-viewer__stage-hint">Drag to rotate</div>
          {resolvedCameraActions.length ? (
            <div className="immersive-viewer__camera-actions">
              {resolvedCameraActions.map((action) => {
                const Icon = action.icon;

                return (
                  <button
                    key={action.id || action.label}
                    type="button"
                    className="immersive-viewer__camera-action"
                    onClick={action.onClick}
                  >
                    {Icon ? <Icon /> : null}
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
        <div
          ref={stageRef}
          className="immersive-viewer__canvas"
          aria-label={`3D preview of ${productTitle}`}
          role="img"
        />

        {isLoading ? (
          <div className="immersive-viewer__overlay" role="status" aria-live="polite">
            <p className="immersive-viewer__overlay-title">Loading 3D model</p>
            <p className="immersive-viewer__overlay-copy">{loadingProgress}%</p>
          </div>
        ) : null}

        {hasError ? (
          <div className="immersive-viewer__overlay immersive-viewer__overlay--error" role="alert">
            <p className="immersive-viewer__overlay-title">3D preview unavailable for this product.</p>
            <p className="immersive-viewer__overlay-copy">
              The model file could not be loaded (check your connection, or that the file is served from the
              API host). Try again later or use another preview option.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default Product3DViewer;
