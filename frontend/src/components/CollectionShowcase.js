import { useEffect, useMemo, useRef, useState } from "react";

const COLLECTION_SHOWCASE_AUTOPLAY_MS = 1500;

function CollectionShowcase({ id, collections, onViewCollection, isAutoPlayEnabled = true }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInView, setIsInView] = useState(true);
  const showcaseRef = useRef(null);

  const orderedCollections = useMemo(
    () => [...collections].sort((a, b) => a.id - b.id),
    [collections]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [orderedCollections.length]);

  useEffect(() => {
    const node = showcaseRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      {
        threshold: 0.2,
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (
      orderedCollections.length <= 1 ||
      prefersReducedMotion ||
      !isAutoPlayEnabled ||
      !isInView
    ) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      if (document.hidden) {
        return;
      }
      setActiveIndex((previous) => (previous + 1) % orderedCollections.length);
    }, COLLECTION_SHOWCASE_AUTOPLAY_MS);

    return () => window.clearInterval(intervalId);
  }, [orderedCollections.length, isAutoPlayEnabled, isInView]);

  if (!orderedCollections.length) {
    return null;
  }

  const activeCollection = orderedCollections[activeIndex];

  return (
    <section
      id={id}
      className="home-exact__collections"
      aria-label="Featured collections"
      ref={showcaseRef}
    >
      <div className="home-exact__collections-stage">
        {orderedCollections.map((collection, index) => (
          <article
            key={collection.id}
            className={`home-exact__collection-slide ${
              index === activeIndex ? "home-exact__collection-slide--active" : ""
            }`.trim()}
          >
            <img
              src={collection.image}
              alt={collection.title}
              className="home-exact__collection-image"
              loading={index === activeIndex ? "eager" : "lazy"}
              decoding="async"
              sizes="100vw"
              onError={(event) => {
                event.currentTarget.src = "/images/gigi.jpg";
              }}
            />
            <div className="home-exact__collection-veil" />
          </article>
        ))}

        <div className="home-exact__collection-content">
          <h2 className="home-exact__collection-title">{activeCollection.title}</h2>
          <button
            type="button"
            className="home-exact__collection-button"
            onClick={() => onViewCollection?.(activeCollection)}
          >
            View Collection
          </button>
        </div>
      </div>

      <div className="home-exact__collection-dots" role="tablist" aria-label="Choose collection">
        {orderedCollections.map((collection, index) => (
          <button
            key={collection.id}
            type="button"
            className={`home-exact__collection-dot ${
              index === activeIndex ? "home-exact__collection-dot--active" : ""
            }`.trim()}
            aria-label={`Show ${collection.title}`}
            aria-pressed={index === activeIndex}
            onClick={() => setActiveIndex(index)}
          />
        ))}
      </div>
    </section>
  );
}

export default CollectionShowcase;
