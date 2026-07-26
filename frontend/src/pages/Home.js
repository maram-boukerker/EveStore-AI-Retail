import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IoChevronBack, IoChevronForward } from "react-icons/io5";
import CollectionShowcase from "../components/CollectionShowcase";
import CategoryCard from "../components/CategoryCard";
import ProductCard from "../components/ProductCard";
import {
  getBestSellerProducts,
  getCategories,
  getCollections,
  getFeaturedProducts,
} from "../api/productsService";

const HOME_PRODUCTS_AUTOPLAY_MS = 1800;
const HOME_CATEGORIES_AUTOPLAY_MS = 1600;

function Home() {
  const navigate = useNavigate();
  const categoriesRef = useRef(null);
  const productsRef = useRef(null);
  const productsSectionRef = useRef(null);
  const collectionsSectionRef = useRef(null);
  const categoriesSectionRef = useRef(null);
  const lastHeroMotionRef = useRef({
    backgroundOffset: 0,
    foregroundOffset: 0,
    sectionLift: 0,
    overlayProgress: 0,
  });
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isProductsPaused, setIsProductsPaused] = useState(false);
  const [activeAutoSection, setActiveAutoSection] = useState(null);
  const [heroMotion, setHeroMotion] = useState({
    backgroundOffset: 0,
    foregroundOffset: 0,
    sectionLift: 0,
    overlayProgress: 0,
  });

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [featuredProductsData, categoriesData, collectionsData] = await Promise.all([
          getFeaturedProducts(6),
          getCategories(),
          getCollections(),
        ]);
        const homepageProducts = featuredProductsData.length
          ? featuredProductsData
          : await getBestSellerProducts(6);
        setProducts(homepageProducts);
        setCategories(categoriesData);
        setCollections(collectionsData);
      } catch (fetchError) {
        setError("Unable to load store data right now.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  useEffect(() => {
    let frameId = null;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hasMeaningfulMotionChange = (nextMotion) => {
      const previousMotion = lastHeroMotionRef.current;
      return (
        Math.abs(previousMotion.backgroundOffset - nextMotion.backgroundOffset) > 0.25 ||
        Math.abs(previousMotion.foregroundOffset - nextMotion.foregroundOffset) > 0.25 ||
        Math.abs(previousMotion.sectionLift - nextMotion.sectionLift) > 0.25 ||
        Math.abs(previousMotion.overlayProgress - nextMotion.overlayProgress) > 0.003
      );
    };

    const applyHeroMotion = (nextMotion) => {
      if (!hasMeaningfulMotionChange(nextMotion)) {
        return;
      }

      lastHeroMotionRef.current = nextMotion;
      setHeroMotion(nextMotion);
    };

    const onScroll = () => {
      if (frameId) {
        return;
      }

      frameId = window.requestAnimationFrame(() => {
        if (reducedMotionQuery.matches) {
          applyHeroMotion({
            backgroundOffset: 0,
            foregroundOffset: 0,
            sectionLift: 0,
            overlayProgress: 0,
          });
          frameId = null;
          return;
        }

        const viewportHeight = Math.max(window.innerHeight, 1);
        const isMobile = window.innerWidth <= 760;
        const maxTrackedScroll = viewportHeight * 0.96;
        const scrollY = Math.min(Math.max(window.scrollY, 0), maxTrackedScroll);
        const progress = scrollY / maxTrackedScroll;

        /* 
          Background moves down slightly while the page scrolls up:
          this makes it visually slower than foreground content (parallax).
        */
        const backgroundOffset = Math.min(scrollY * (isMobile ? 0.16 : 0.22), isMobile ? 70 : 108);

        /*
          Foreground content gets a stronger upward drift so it separates
          from the background and reinforces the cinematic depth.
        */
        const foregroundOffset = Math.min(scrollY * (isMobile ? 0.14 : 0.19), isMobile ? 76 : 118);

        /*
          The next section gradually lifts to overlap the hero.
          This creates the requested layered slide-over transition.
        */
        const sectionLift = Math.min(progress * (isMobile ? 88 : 138), isMobile ? 88 : 138);

        applyHeroMotion({
          backgroundOffset,
          foregroundOffset,
          sectionLift,
          overlayProgress: progress,
        });
        frameId = null;
      });
    };

    const onReducedMotionChanged = () => {
      onScroll();
    };

    const bindReducedMotionListener = () => {
      if (typeof reducedMotionQuery.addEventListener === "function") {
        reducedMotionQuery.addEventListener("change", onReducedMotionChanged);
        return () => reducedMotionQuery.removeEventListener("change", onReducedMotionChanged);
      }

      reducedMotionQuery.addListener(onReducedMotionChanged);
      return () => reducedMotionQuery.removeListener(onReducedMotionChanged);
    };

    const detachReducedMotionListener = bindReducedMotionListener();

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      detachReducedMotionListener();
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, []);

  const homeCategories = [...categories].sort((a, b) => a.id - b.id);
  const homeCollections = [...collections].sort((a, b) => a.id - b.id);
  const featuredProducts = [...products];
  const productsSectionTitle = featuredProducts.some((product) => product.featured)
    ? "Curated for You"
    : "Best sellers";

  const slideCategories = (direction) => {
    const track = categoriesRef.current;
    if (!track) {
      return;
    }

    const firstCard = track.querySelector(".category-card--home");
    const gap = 14;
    const step = firstCard
      ? firstCard.getBoundingClientRect().width + gap
      : track.clientWidth * 0.85;
    const maxScroll = track.scrollWidth - track.clientWidth;

    if (direction > 0 && track.scrollLeft >= maxScroll - 2) {
      track.scrollTo({
        left: 0,
        behavior: "smooth",
      });
      return;
    }

    if (direction < 0 && track.scrollLeft <= 2) {
      track.scrollTo({
        left: maxScroll,
        behavior: "smooth",
      });
      return;
    }

    track.scrollBy({
      left: direction * step,
      behavior: "smooth",
    });
  };

  const slideProducts = (direction) => {
    const track = productsRef.current;
    if (!track) {
      return;
    }

    const firstCard = track.querySelector(".product-card--featured");
    const gap = 14;
    const step = firstCard
      ? firstCard.getBoundingClientRect().width + gap
      : track.clientWidth * 0.8;
    const maxScroll = track.scrollWidth - track.clientWidth;

    if (direction > 0 && track.scrollLeft + step >= maxScroll - 2) {
      track.scrollTo({
        left: 0,
        behavior: "smooth",
      });
      return;
    }

    if (direction < 0 && track.scrollLeft <= 2) {
      track.scrollTo({
        left: maxScroll,
        behavior: "smooth",
      });
      return;
    }

    track.scrollBy({
      left: direction * step,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const sections = [
      { key: "products", ref: productsSectionRef },
      { key: "collections", ref: collectionsSectionRef },
      { key: "categories", ref: categoriesSectionRef },
    ];

    let frameId = null;
    const pickActiveSection = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }

      const viewportMiddle = window.innerHeight / 2;
      let bestMatch = null;

      sections.forEach((section) => {
        const node = section.ref.current;
        if (!node) {
          return;
        }

        const bounds = node.getBoundingClientRect();
        const isVisible = bounds.bottom > 0 && bounds.top < window.innerHeight;
        if (!isVisible) {
          return;
        }

        const sectionMiddle = bounds.top + bounds.height / 2;
        const distance = Math.abs(sectionMiddle - viewportMiddle);
        if (!bestMatch || distance < bestMatch.distance) {
          bestMatch = { key: section.key, distance };
        }
      });

      setActiveAutoSection(bestMatch?.key ?? null);
    };

    const onViewportChange = () => {
      if (frameId) {
        return;
      }
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        pickActiveSection();
      });
    };

    pickActiveSection();
    window.addEventListener("scroll", onViewportChange, { passive: true });
    window.addEventListener("resize", onViewportChange);

    return () => {
      window.removeEventListener("scroll", onViewportChange);
      window.removeEventListener("resize", onViewportChange);
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (
      featuredProducts.length <= 3 ||
      isProductsPaused ||
      prefersReducedMotion ||
      activeAutoSection !== "products"
    ) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      if (document.hidden) {
        return;
      }
      slideProducts(1);
    }, HOME_PRODUCTS_AUTOPLAY_MS);

    return () => window.clearInterval(intervalId);
  }, [featuredProducts.length, isProductsPaused, activeAutoSection]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (homeCategories.length <= 3 || prefersReducedMotion || activeAutoSection !== "categories") {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      if (document.hidden) {
        return;
      }
      slideCategories(1);
    }, HOME_CATEGORIES_AUTOPLAY_MS);

    return () => window.clearInterval(intervalId);
  }, [homeCategories.length, activeAutoSection]);

  if (isLoading) {
    return <section className="page page--centered">Loading store...</section>;
  }

  if (error) {
    return <section className="page page--centered">{error}</section>;
  }

  return (
    <div
      className="home home-exact"
      style={{
        "--hero-bg-offset": `${heroMotion.backgroundOffset}px`,
        "--hero-fg-offset": `${heroMotion.foregroundOffset}px`,
        "--hero-section-lift": `${heroMotion.sectionLift}px`,
        "--hero-overlay-progress": heroMotion.overlayProgress,
      }}
    >
      <section className="home-exact__hero">
        <video
          className="home-exact__hero-bg"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/images/gigi.jpg"
          aria-label="Eve luxury collection video"
        >
          <source src="/images/herovideo.mp4" type="video/mp4" />
        </video>
        <div className="home-exact__hero-veil" />
        <div className="home-exact__hero-content">
          <h1 className="home-exact__hero-logo">Eve</h1>
          <p className="home-exact__hero-subtitle">Elevate her</p>
          <a href="#best-sellers" className="home-exact__hero-cta">
            Shop Now
          </a>
        </div>
      </section>
      <div className="home-exact__post-hero">
        <section
          className="home-exact__section home-exact__section--products"
          id="best-sellers"
          ref={productsSectionRef}
        >
          <div className="home-exact__products-header">
            <h2 className="home-exact__section-title home-exact__section-title--left">{productsSectionTitle}</h2>
            <button
              type="button"
              className="home-exact__see-all home-exact__see-all--inline"
              onClick={() => navigate("/shop")}
            >
              See All
            </button>
          </div>
          <div className="home-exact__carousel home-exact__carousel--products">
            <button
              type="button"
              className="home-exact__arrow"
              onClick={() => slideProducts(-1)}
              aria-label="Previous products"
            >
              <IoChevronBack />
            </button>
            <div
              className="home-exact__products-slider"
              ref={productsRef}
              onMouseEnter={() => setIsProductsPaused(true)}
              onMouseLeave={() => setIsProductsPaused(false)}
              onFocusCapture={() => setIsProductsPaused(true)}
              onBlurCapture={() => setIsProductsPaused(false)}
            >
              {featuredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  className="product-card--home product-card--featured"
                  showColors={false}
                  showRating
                  onClick={() => navigate(`/product/${product.slug || product.id}`)}
                />
              ))}
            </div>
            <button
              type="button"
              className="home-exact__arrow"
              onClick={() => slideProducts(1)}
              aria-label="Next products"
            >
              <IoChevronForward />
            </button>
          </div>
        </section>

        <div ref={collectionsSectionRef}>
          <CollectionShowcase
            id="collections"
            collections={homeCollections}
            isAutoPlayEnabled={activeAutoSection === "collections"}
            onViewCollection={(collection) => navigate(`/shop?collection=${collection.id}`)}
          />
        </div>

        <section
          className="home-exact__section home-exact__section--categories"
          ref={categoriesSectionRef}
        >
          <div className="home-exact__section-header">
            <h2 className="home-exact__section-title">categories</h2>
          </div>
          <div className="home-exact__carousel">
            <button
              type="button"
              className="home-exact__arrow"
              onClick={() => slideCategories(-1)}
              aria-label="Previous categories"
            >
              <IoChevronBack />
            </button>
            <div className="home-exact__categories-grid" ref={categoriesRef}>
              {homeCategories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  className="category-card--home"
                  onClick={() => navigate(`/shop?category=${category.id}`)}
                />
              ))}
            </div>
            <button
              type="button"
              className="home-exact__arrow"
              onClick={() => slideCategories(1)}
              aria-label="Next categories"
            >
              <IoChevronForward />
            </button>
          </div>
        </section>

        <section className="home-exact__about" id="story">
          <div className="home-exact__about-inner">
            <h2 className="home-exact__about-logo">Eve</h2>
            <p className="home-exact__about-subtitle">Elevate her</p>
            <p className="home-exact__about-text">
              Eve is more than a store—it is an experience of timeless elegance. Inspired by the
              grace of old-money fashion, Eve curates clothing, jewelry, and accessories that embody
              quiet luxury and refined sophistication. Every piece is chosen with the woman of taste
              in mind—one who values quality, heritage, and effortless style. From tailored classics
              to modern femininity, it is not just fashion—it is a lifestyle of elegance, designed
              for her.
            </p>
            <button type="button" className="home-exact__about-button" onClick={() => navigate("/shop")}>
              Learn more
            </button>
          </div>
        </section>

        <section className="home-exact__services">
          <article className="home-exact__service">
            <h3 className="home-exact__service-title">Virtual try-on</h3>
            <p className="home-exact__service-text">
              Experience AI technology to see how pieces look on you.
            </p>
          </article>
          <article className="home-exact__service">
            <h3 className="home-exact__service-title">Personal styling</h3>
            <p className="home-exact__service-text">
              Chat with our AI assistant for personalized recommendations.
            </p>
          </article>
          <article className="home-exact__service">
            <h3 className="home-exact__service-title">Premium quality</h3>
            <p className="home-exact__service-text">
              Curated selection of the finest material and craftsmanship.
            </p>
          </article>
        </section>
      </div>
    </div>
  );
}

export default Home;
