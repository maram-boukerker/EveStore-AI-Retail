import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  IoChevronDownOutline,
  IoCloseOutline,
  IoFilterOutline,
  IoSearchOutline,
} from "react-icons/io5";
import ProductCard from "../components/ProductCard";
import {
  getCategories,
  getCollections,
  getProductSuggestions,
  getProducts,
} from "../api/productsService";

const SEARCH_HISTORY_KEY = "eve_shop_recent_searches_v1";
const MAX_RECENT_SEARCHES = 8;

const toDisplayCase = (value) =>
  String(value || "")
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");

const readRecentSearches = () => {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(SEARCH_HISTORY_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed)
      ? parsed
          .map((item) => String(item).trim())
          .filter(Boolean)
          .slice(0, MAX_RECENT_SEARCHES)
      : [];
  } catch (error) {
    return [];
  }
};

const parseListQueryParam = (value) =>
  String(value || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

const buildShopQueryString = ({
  searchQuery,
  selectedCategories,
  selectedCollection,
  selectedColors,
  selectedSizes,
  priceRange,
  arAvailability,
  sortBy,
}) => {
  const params = new URLSearchParams();
  const trimmedSearch = String(searchQuery || "").trim();

  if (trimmedSearch) {
    params.set("q", trimmedSearch);
  }

  if (selectedCategories.length > 0) {
    params.set("category", selectedCategories.join(","));
  }

  if (selectedCollection) {
    params.set("collection", selectedCollection);
  }

  if (selectedColors.length > 0) {
    params.set("color", selectedColors.join(","));
  }

  if (selectedSizes.length > 0) {
    params.set("size", selectedSizes.join(","));
  }

  if (priceRange !== "all") {
    params.set("price", priceRange);
  }

  if (arAvailability === "available") {
    params.set("ar", "true");
  }

  if (sortBy && sortBy !== "date") {
    params.set("sort", sortBy);
  }

  return params.toString();
};

function Shop() {
  const navigate = useNavigate();
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [selectedColors, setSelectedColors] = useState([]);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [priceRange, setPriceRange] = useState("all");
  const [arAvailability, setArAvailability] = useState("all");
  const [draftSelectedCategories, setDraftSelectedCategories] = useState([]);
  const [draftSelectedCollection, setDraftSelectedCollection] = useState(null);
  const [draftSelectedColors, setDraftSelectedColors] = useState([]);
  const [draftSelectedSizes, setDraftSelectedSizes] = useState([]);
  const [draftPriceRange, setDraftPriceRange] = useState("all");
  const [draftArAvailability, setDraftArAvailability] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [draftSortBy, setDraftSortBy] = useState("date");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInputValue, setSearchInputValue] = useState("");
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const [hasSuggestionSelection, setHasSuggestionSelection] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window === "undefined" ? false : window.innerWidth <= 1024
  );
  const [isFiltersOpen, setIsFiltersOpen] = useState(() =>
    typeof window === "undefined" ? true : window.innerWidth > 1024
  );
  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasHydratedFilters, setHasHydratedFilters] = useState(false);
  const searchContainerRef = useRef(null);
  const mobileFiltersRef = useRef(null);
  const trimmedSearchQuery = searchQuery.trim();
  const trimmedSearchInput = searchInputValue.trim();

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const nextCategories = parseListQueryParam(queryParams.get("category"));
    const nextCollection = queryParams.get("collection") || null;
    const nextColors = parseListQueryParam(queryParams.get("color")).map((value) =>
      value.toLowerCase()
    );
    const nextSizes = parseListQueryParam(queryParams.get("size"));
    const nextPriceRange = queryParams.get("price") || "all";
    const nextSortBy = queryParams.get("sort") || "date";
    const nextSearchQuery = queryParams.get("q") || "";
    const nextArAvailability = queryParams.get("ar") === "true" ? "available" : "all";

    setSelectedCategories(nextCategories);
    setSelectedCollection(nextCollection);
    setSelectedColors(nextColors);
    setSelectedSizes(nextSizes);
    setPriceRange(nextPriceRange);
    setArAvailability(nextArAvailability);
    setSortBy(nextSortBy);
    setSearchQuery(nextSearchQuery);
    setSearchInputValue(nextSearchQuery);
    setDraftSelectedCategories(nextCategories);
    setDraftSelectedCollection(nextCollection);
    setDraftSelectedColors(nextColors);
    setDraftSelectedSizes(nextSizes);
    setDraftPriceRange(nextPriceRange);
    setDraftArAvailability(nextArAvailability);
    setDraftSortBy(nextSortBy);
    setHasHydratedFilters(true);
  }, [location.search]);

  useEffect(() => {
    const fetchShopMeta = async () => {
      try {
        const [categoriesData, collectionsData] = await Promise.all([getCategories(), getCollections()]);

        const normalizedCategories = categoriesData.map((category) => ({
          ...category,
          id: category.id,
          title: category.title || category.name || "",
        }));

        const normalizedCollections = collectionsData.map((collection) => ({
          ...collection,
          id: collection.id,
          title: collection.title || collection.name || "",
        }));

        setCategories(normalizedCategories);
        setCollections(normalizedCollections);
      } catch (fetchError) {
        setError("Unable to load products right now.");
      }
    };

    fetchShopMeta();
  }, []);

  useEffect(() => {
    if (!hasHydratedFilters) {
      return undefined;
    }

    const fetchProductsForQuery = async () => {
      setIsLoading(true);
      setError("");

      try {
        const params = {
          limit: 60,
          sort: sortBy,
        };

        if (selectedCategories.length > 0) {
          params.category = selectedCategories.join(",");
        }

        if (selectedCollection) {
          params.collection = selectedCollection;
        }

        if (selectedColors.length > 0) {
          params.color = selectedColors.join(",");
        }

        if (selectedSizes.length > 0) {
          params.size = selectedSizes.join(",");
        }

        if (priceRange === "low") {
          params.maxPrice = 3000;
        } else if (priceRange === "mid") {
          params.minPrice = 3001;
          params.maxPrice = 6000;
        } else if (priceRange === "high") {
          params.minPrice = 6001;
        }

        if (arAvailability === "available") {
          params.arAvailability = true;
        }

        if (trimmedSearchQuery) {
          params.search = trimmedSearchQuery;
        }

        const productsData = await getProducts(params);
        setProducts(productsData);
      } catch (fetchError) {
        setError("Unable to load products right now.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProductsForQuery();
  }, [
    arAvailability,
    hasHydratedFilters,
    priceRange,
    selectedCategories,
    selectedCollection,
    selectedColors,
    selectedSizes,
    sortBy,
    trimmedSearchQuery,
  ]);

  useEffect(() => {
    if (!hasHydratedFilters) {
      return;
    }

    const nextQueryString = buildShopQueryString({
      searchQuery,
      selectedCategories,
      selectedCollection,
      selectedColors,
      selectedSizes,
      priceRange,
      arAvailability,
      sortBy,
    });
    const currentQueryString = location.search.startsWith("?")
      ? location.search.slice(1)
      : location.search;

    if (nextQueryString === currentQueryString) {
      return;
    }

    navigate(
      {
        pathname: "/shop",
        search: nextQueryString ? `?${nextQueryString}` : "",
      },
      { replace: true }
    );
  }, [
    arAvailability,
    hasHydratedFilters,
    location.search,
    navigate,
    priceRange,
    searchQuery,
    selectedCategories,
    selectedCollection,
    selectedColors,
    selectedSizes,
    sortBy,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const mediaQuery = window.matchMedia("(max-width: 1024px)");
    const syncViewportState = (matches) => {
      setIsCompactViewport(matches);
      if (matches) {
        setIsFiltersOpen(false);
      } else {
        setIsFiltersOpen(true);
      }
    };

    syncViewportState(mediaQuery.matches);
    const handleBreakpointChange = (event) => syncViewportState(event.matches);
    mediaQuery.addEventListener("change", handleBreakpointChange);
    return () => mediaQuery.removeEventListener("change", handleBreakpointChange);
  }, []);

  useEffect(() => {
    if (!isCompactViewport) {
      return undefined;
    }

    const onDocumentPointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }

      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener("pointerdown", onDocumentPointerDown);
    return () => document.removeEventListener("pointerdown", onDocumentPointerDown);
  }, [isCompactViewport]);

  const isMobileFiltersOpen = isCompactViewport && isFiltersOpen;

  useEffect(() => {
    if (!isMobileFiltersOpen) {
      return undefined;
    }

    const onEscape = (event) => {
      if (event.key === "Escape") {
        setIsFiltersOpen(false);
      }
    };

    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [isMobileFiltersOpen]);

  useEffect(() => {
    if (!isMobileFiltersOpen) {
      return undefined;
    }

    setDraftSelectedCategories(selectedCategories);
    setDraftSelectedCollection(selectedCollection);
    setDraftSelectedColors(selectedColors);
    setDraftSelectedSizes(selectedSizes);
    setDraftPriceRange(priceRange);
    setDraftArAvailability(arAvailability);
    setDraftSortBy(sortBy);
    return undefined;
  }, [
    arAvailability,
    isMobileFiltersOpen,
    priceRange,
    selectedCategories,
    selectedCollection,
    selectedColors,
    selectedSizes,
    sortBy,
  ]);

  useEffect(() => {
    if (typeof document === "undefined") {
      return undefined;
    }

    document.body.classList.toggle("is-shop-filters-open", isMobileFiltersOpen);
    return () => document.body.classList.remove("is-shop-filters-open");
  }, [isMobileFiltersOpen]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(
      SEARCH_HISTORY_KEY,
      JSON.stringify(recentSearches.slice(0, MAX_RECENT_SEARCHES))
    );
  }, [recentSearches]);

  const availableColors = useMemo(() => {
    const colorSet = new Set();
    products.forEach((product) => {
      if (Array.isArray(product.colors)) {
        product.colors.forEach((color) => colorSet.add(String(color).toLowerCase()));
      }
    });
    return [...colorSet];
  }, [products]);

  const availableSizes = useMemo(() => {
    const sizeSet = new Set();
    products.forEach((product) => {
      if (Array.isArray(product.sizes)) {
        product.sizes.forEach((sizeValue) => sizeSet.add(String(sizeValue)));
      }
    });
    selectedSizes.forEach((sizeValue) => sizeSet.add(String(sizeValue)));
    draftSelectedSizes.forEach((sizeValue) => sizeSet.add(String(sizeValue)));
    return [...sizeSet].sort((left, right) => left.localeCompare(right));
  }, [draftSelectedSizes, products, selectedSizes]);

  useEffect(() => {
    if (!isSearchOpen) {
      return undefined;
    }

    if (!trimmedSearchInput) {
      setSearchSuggestions([]);
      setIsSuggestionsLoading(false);
      return undefined;
    }

    let isCancelled = false;
    setIsSuggestionsLoading(true);

    const timeoutId = window.setTimeout(async () => {
      try {
        const suggestions = await getProductSuggestions(trimmedSearchInput);
        if (!isCancelled) {
          setSearchSuggestions(Array.isArray(suggestions) ? suggestions : []);
        }
      } catch (suggestionError) {
        if (!isCancelled) {
          setSearchSuggestions([]);
        }
      } finally {
        if (!isCancelled) {
          setIsSuggestionsLoading(false);
        }
      }
    }, 300);

    return () => {
      isCancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [isSearchOpen, trimmedSearchInput]);

  const activeCollection = useMemo(
    () => collections.find((collection) => collection.id === selectedCollection) ?? null,
    [collections, selectedCollection]
  );

  const activeSuggestionItems = useMemo(() => {
    if (trimmedSearchInput) {
      return searchSuggestions.map((suggestion) => ({
        key: `${suggestion.type}-${suggestion.value}`,
        label: suggestion.label,
        value: suggestion.value,
        type: toDisplayCase(suggestion.type),
        rawType: suggestion.type,
        suggestion,
      }));
    }

    return recentSearches.map((term) => ({
      key: `recent-${term}`,
      label: term,
      value: term,
      type: "Recent",
      rawType: "recent",
      suggestion: null,
    }));
  }, [trimmedSearchInput, searchSuggestions, recentSearches]);

  useEffect(() => {
    setActiveSuggestionIndex(0);
    setHasSuggestionSelection(false);
  }, [isSearchOpen, searchInputValue]);

  const addRecentSearch = (value) => {
    const normalized = String(value || "").trim();
    if (!normalized) {
      return;
    }

    setRecentSearches((previous) => {
      const deduped = previous.filter(
        (item) => item.toLowerCase() !== normalized.toLowerCase()
      );
      return [normalized, ...deduped].slice(0, MAX_RECENT_SEARCHES);
    });
  };

  const applySearch = (value, { shouldSave = true } = {}) => {
    const normalized = String(value || "").trim();
    setSearchInputValue(normalized);
    setSearchQuery(normalized);
    if (shouldSave) {
      addRecentSearch(normalized);
    }
    setIsSearchOpen(false);
  };

  const highlightSuggestionMatch = (label) => {
    if (!trimmedSearchInput) {
      return label;
    }

    const lowerLabel = String(label).toLowerCase();
    const lowerQuery = trimmedSearchInput.toLowerCase();
    const matchIndex = lowerLabel.indexOf(lowerQuery);

    if (matchIndex === -1) {
      return label;
    }

    const start = String(label).slice(0, matchIndex);
    const match = String(label).slice(matchIndex, matchIndex + trimmedSearchInput.length);
    const end = String(label).slice(matchIndex + trimmedSearchInput.length);

    return (
      <>
        {start}
        <mark className="shop__suggestion-mark">{match}</mark>
        {end}
      </>
    );
  };

  const filteredProducts = useMemo(() => products, [products]);

  const toggleSelection = (value, values, setState) => {
    setState(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  };

  const resetFilters = () => {
    setSelectedCategories([]);
    setSelectedCollection(null);
    setSelectedColors([]);
    setSelectedSizes([]);
    setPriceRange("all");
    setArAvailability("all");
    setSearchQuery("");
    setSearchInputValue("");
    setSearchSuggestions([]);
    setDraftSelectedCategories([]);
    setDraftSelectedCollection(null);
    setDraftSelectedColors([]);
    setDraftSelectedSizes([]);
    setDraftPriceRange("all");
    setDraftArAvailability("all");
    setSortBy("date");
    setDraftSortBy("date");
    setIsSearchOpen(false);
    setIsFiltersOpen(false);
  };

  const applyMobileFilters = () => {
    setSelectedCategories(draftSelectedCategories);
    setSelectedCollection(draftSelectedCollection);
    setSelectedColors(draftSelectedColors);
    setSelectedSizes(draftSelectedSizes);
    setPriceRange(draftPriceRange);
    setArAvailability(draftArAvailability);
    setSortBy(draftSortBy);
    setIsFiltersOpen(false);
  };

  const resetMobileFilters = () => {
    setSelectedCategories([]);
    setSelectedCollection(null);
    setSelectedColors([]);
    setSelectedSizes([]);
    setPriceRange("all");
    setArAvailability("all");
    setSearchQuery("");
    setSearchInputValue("");
    setSearchSuggestions([]);
    setDraftSelectedCategories([]);
    setDraftSelectedCollection(null);
    setDraftSelectedColors([]);
    setDraftSelectedSizes([]);
    setDraftPriceRange("all");
    setDraftArAvailability("all");
    setSortBy("date");
    setDraftSortBy("date");
    setIsSearchOpen(false);
    setIsFiltersOpen(false);
  };

  const filtersPanelId = isCompactViewport ? "shop-filters-panel-mobile" : "shop-filters-panel-desktop";

  const renderFiltersContent = ({
    categoriesSelection,
    setCategoriesSelection,
    collectionSelection,
    setCollectionSelection,
    colorsSelection,
    setColorsSelection,
    sizesSelection,
    setSizesSelection,
    priceSelection,
    setPriceSelection,
    arSelection,
    setArSelection,
    showResetButton,
  }) => (
    <>
      <h2 className="shop__filters-title">Filter by</h2>
      <div className="shop__filter-group">
        <h3 className="shop__group-title">Category</h3>
        {categories.map((category) => (
          <label key={category.id} className="shop__check">
            <input
              type="checkbox"
              checked={categoriesSelection.includes(category.id)}
              onChange={() =>
                toggleSelection(category.id, categoriesSelection, setCategoriesSelection)
              }
            />
            <span>{category.title}</span>
          </label>
        ))}
      </div>

      <div className="shop__filter-group">
        <h3 className="shop__group-title">Collections</h3>
        <label className="shop__check">
          <input
            type="radio"
            name="collection"
            checked={collectionSelection === null}
            onChange={() => setCollectionSelection(null)}
          />
          <span>All collections</span>
        </label>
        {collections.map((collection) => (
          <label key={collection.id} className="shop__check">
            <input
              type="radio"
              name="collection"
              checked={collectionSelection === collection.id}
              onChange={() => setCollectionSelection(collection.id)}
            />
            <span>{collection.title}</span>
          </label>
        ))}
      </div>

      <div className="shop__filter-group">
        <h3 className="shop__group-title">Color</h3>
        {availableColors.map((color) => (
          <label key={color} className="shop__check">
            <input
              type="checkbox"
              checked={colorsSelection.includes(color)}
              onChange={() => toggleSelection(color, colorsSelection, setColorsSelection)}
            />
            <span>{color.charAt(0).toUpperCase() + color.slice(1)}</span>
          </label>
        ))}
      </div>

      <div className="shop__filter-group">
        <h3 className="shop__group-title">Size</h3>
        {availableSizes.length === 0 ? (
          <p className="shop__helper-text">Sizes will appear as products load.</p>
        ) : (
          availableSizes.map((sizeValue) => (
            <label key={sizeValue} className="shop__check">
              <input
                type="checkbox"
                checked={sizesSelection.includes(sizeValue)}
                onChange={() => toggleSelection(sizeValue, sizesSelection, setSizesSelection)}
              />
              <span>{sizeValue}</span>
            </label>
          ))
        )}
      </div>

      <div className="shop__filter-group">
        <h3 className="shop__group-title">Price</h3>
        <label className="shop__check">
          <input
            type="radio"
            name="price"
            checked={priceSelection === "all"}
            onChange={() => setPriceSelection("all")}
          />
          <span>All</span>
        </label>
        <label className="shop__check">
          <input
            type="radio"
            name="price"
            checked={priceSelection === "low"}
            onChange={() => setPriceSelection("low")}
          />
          <span>Up to 3000 DA</span>
        </label>
        <label className="shop__check">
          <input
            type="radio"
            name="price"
            checked={priceSelection === "mid"}
            onChange={() => setPriceSelection("mid")}
          />
          <span>3001 to 6000 DA</span>
        </label>
        <label className="shop__check">
          <input
            type="radio"
            name="price"
            checked={priceSelection === "high"}
            onChange={() => setPriceSelection("high")}
          />
          <span>Over 6000 DA</span>
        </label>
      </div>

      <div className="shop__filter-group">
        <h3 className="shop__group-title">AR availability</h3>
        <label className="shop__check">
          <input
            type="radio"
            name="arAvailability"
            checked={arSelection === "all"}
            onChange={() => setArSelection("all")}
          />
          <span>All products</span>
        </label>
        <label className="shop__check">
          <input
            type="radio"
            name="arAvailability"
            checked={arSelection === "available"}
            onChange={() => setArSelection("available")}
          />
          <span>AR available</span>
        </label>
      </div>

      {showResetButton ? (
        <button type="button" className="shop__button" onClick={resetFilters}>
          Reset Filters
        </button>
      ) : null}
    </>
  );

  if (isLoading) {
    return <section className="page page--centered">Loading shop...</section>;
  }

  if (error) {
    return <section className="page page--centered">{error}</section>;
  }

  return (
    <section className="shop page shop--load">
      {activeCollection ? (
        <section className="shop__collection-hero" key={activeCollection.id}>
          <img
            src={activeCollection.image}
            alt={activeCollection.title}
            className="shop__collection-hero-image"
            onError={(event) => {
              event.currentTarget.src = "/images/gigi.jpg";
            }}
          />
          <div className="shop__collection-hero-veil" />
          <div className="shop__collection-hero-content">
            <h2 className="shop__collection-hero-title">{activeCollection.title}</h2>
          </div>
        </section>
      ) : null}

      <div className="shop__controls">
        <div className="shop__search" ref={searchContainerRef}>
          <IoSearchOutline className="shop__search-icon" />
          <input
            type="text"
            className="shop__search-input"
            placeholder="Search by keyword, category, color, or occasion..."
            value={searchInputValue}
            onChange={(event) => {
              setSearchInputValue(event.target.value);
              setIsSearchOpen(true);
              setActiveSuggestionIndex(0);
              setHasSuggestionSelection(false);
            }}
            onFocus={() => {
              setIsSearchOpen(true);
              setActiveSuggestionIndex(0);
              setHasSuggestionSelection(false);
            }}
            onKeyDown={(event) => {
              if ((event.key === "ArrowDown" || event.key === "ArrowUp") && activeSuggestionItems.length) {
                event.preventDefault();
                const direction = event.key === "ArrowDown" ? 1 : -1;
                setIsSearchOpen(true);
                setHasSuggestionSelection(true);
                setActiveSuggestionIndex((previous) => {
                  const nextIndex = previous + direction;
                  if (nextIndex < 0) {
                    return activeSuggestionItems.length - 1;
                  }
                  if (nextIndex >= activeSuggestionItems.length) {
                    return 0;
                  }
                  return nextIndex;
                });
                return;
              }

              if (event.key === "Enter") {
                event.preventDefault();
                if (
                  isSearchOpen &&
                  hasSuggestionSelection &&
                  activeSuggestionItems[activeSuggestionIndex]
                ) {
                  const selectedItem = activeSuggestionItems[activeSuggestionIndex];
                  applySearch(selectedItem.value, {
                    shouldSave: selectedItem.rawType !== "recent",
                  });
                } else {
                  applySearch(searchInputValue);
                }
              }

              if (event.key === "Escape") {
                setIsSearchOpen(false);
              }
            }}
            onBlur={() => {
              window.setTimeout(() => setIsSearchOpen(false), 120);
            }}
            role="combobox"
            aria-label="Search products"
            aria-autocomplete="list"
            aria-expanded={
              isSearchOpen &&
              (activeSuggestionItems.length > 0 || isSuggestionsLoading)
            }
            aria-controls="shop-search-suggestions"
          />
          {isSearchOpen && (activeSuggestionItems.length > 0 || isSuggestionsLoading) ? (
            <div className="shop__suggestions" id="shop-search-suggestions" role="listbox">
              {trimmedSearchInput ? (
                isSuggestionsLoading ? (
                  <p className="shop__suggestions-title">Looking for matches…</p>
                ) : activeSuggestionItems.length > 0 ? (
                  activeSuggestionItems.map((option, index) => (
                    <button
                      key={option.key}
                      type="button"
                      className={`shop__suggestion ${
                        activeSuggestionIndex === index ? "is-active" : ""
                      }`.trim()}
                      onMouseDown={() => {
                        applySearch(option.value);
                      }}
                      onMouseEnter={() => {
                        setActiveSuggestionIndex(index);
                        setHasSuggestionSelection(true);
                      }}
                      role="option"
                      aria-selected={activeSuggestionIndex === index}
                    >
                      <span>{highlightSuggestionMatch(option.label)}</span>
                      <small>{option.type}</small>
                    </button>
                  ))
                ) : (
                  <p className="shop__suggestions-title">No matching suggestions yet</p>
                )
              ) : (
                <>
                  <p className="shop__suggestions-title">Recent searches</p>
                  {activeSuggestionItems.map((option, index) => (
                    <button
                      key={option.key}
                      type="button"
                      className={`shop__suggestion shop__suggestion--recent ${
                        activeSuggestionIndex === index ? "is-active" : ""
                      }`.trim()}
                      onMouseDown={() => {
                        applySearch(option.value, { shouldSave: false });
                      }}
                      onMouseEnter={() => {
                        setActiveSuggestionIndex(index);
                        setHasSuggestionSelection(true);
                      }}
                      role="option"
                      aria-selected={activeSuggestionIndex === index}
                    >
                      <span>{option.label}</span>
                      <small>Recent</small>
                    </button>
                  ))}
                </>
              )}
            </div>
          ) : null}

          {recentSearches.length > 0 ? (
            <div className="shop__recent-searches">
              <span className="shop__recent-title">Recent:</span>
              <div className="shop__recent-list">
                {recentSearches.slice(0, 4).map((term) => (
                  <button
                    key={`recent-inline-${term}`}
                    type="button"
                    className="shop__recent-item"
                    onClick={() => applySearch(term, { shouldSave: false })}
                  >
                    {term}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="shop__recent-clear"
                onClick={() => setRecentSearches([])}
              >
                Clear
              </button>
            </div>
          ) : null}
        </div>

        <div className="shop__controls-right">
          <button
            type="button"
            className="shop__filters-toggle"
            aria-expanded={isFiltersOpen}
            aria-controls={filtersPanelId}
            aria-label={isFiltersOpen ? "Hide filters" : "Show filters"}
            onClick={() => {
              setIsSearchOpen(false);
              setIsFiltersOpen((previous) => !previous);
            }}
          >
            <IoFilterOutline />
            <span>{isFiltersOpen ? "Hide Filters" : "Show Filters"}</span>
          </button>

          <div className="shop__sort">
            <label htmlFor="sort-products" className="shop__label">
              Sort by:
            </label>
            <div className="shop__select-wrap">
              <select
                id="sort-products"
                className="shop__select"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                aria-label="Sort products"
              >
                <option value="date">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="popularity">Most Popular</option>
                <option value="rating">Top Rated</option>
              </select>
              <IoChevronDownOutline className="shop__select-icon" />
            </div>
          </div>
        </div>
      </div>

      {isMobileFiltersOpen ? (
        <div className="shop__filters-mobile-modal" role="presentation">
          <button
            type="button"
            className="shop__filters-mobile-backdrop"
            onClick={() => setIsFiltersOpen(false)}
            aria-label="Close filters"
          />
          <aside
            id={filtersPanelId}
            className="shop__filters shop__filters--mobile is-open"
            ref={mobileFiltersRef}
            role="dialog"
            aria-modal="true"
            aria-label="Shop filters"
          >
            <header className="shop__filters-mobile-head">
              <p>Filters</p>
              <button
                type="button"
                className="shop__filters-mobile-close"
                onClick={() => setIsFiltersOpen(false)}
                aria-label="Close filters panel"
              >
                <IoCloseOutline />
              </button>
            </header>
            <div className="shop__filters-mobile-body">
              <div className="shop__filter-group">
                <h3 className="shop__group-title">Sort by</h3>
                <label className="shop__check">
                  <input
                    type="radio"
                    name="mobile-sort"
                    checked={draftSortBy === "date"}
                    onChange={() => setDraftSortBy("date")}
                  />
                  <span>Newest</span>
                </label>
                <label className="shop__check">
                  <input
                    type="radio"
                    name="mobile-sort"
                    checked={draftSortBy === "price_asc"}
                    onChange={() => setDraftSortBy("price_asc")}
                  />
                  <span>Price: Low to High</span>
                </label>
                <label className="shop__check">
                  <input
                    type="radio"
                    name="mobile-sort"
                    checked={draftSortBy === "price_desc"}
                    onChange={() => setDraftSortBy("price_desc")}
                  />
                  <span>Price: High to Low</span>
                </label>
                <label className="shop__check">
                  <input
                    type="radio"
                    name="mobile-sort"
                    checked={draftSortBy === "popularity"}
                    onChange={() => setDraftSortBy("popularity")}
                  />
                  <span>Most Popular</span>
                </label>
                <label className="shop__check">
                  <input
                    type="radio"
                    name="mobile-sort"
                    checked={draftSortBy === "rating"}
                    onChange={() => setDraftSortBy("rating")}
                  />
                  <span>Top Rated</span>
                </label>
              </div>
              {renderFiltersContent({
                categoriesSelection: draftSelectedCategories,
                setCategoriesSelection: setDraftSelectedCategories,
                collectionSelection: draftSelectedCollection,
                setCollectionSelection: setDraftSelectedCollection,
                colorsSelection: draftSelectedColors,
                setColorsSelection: setDraftSelectedColors,
                sizesSelection: draftSelectedSizes,
                setSizesSelection: setDraftSelectedSizes,
                priceSelection: draftPriceRange,
                setPriceSelection: setDraftPriceRange,
                arSelection: draftArAvailability,
                setArSelection: setDraftArAvailability,
                showResetButton: false,
              })}
            </div>
            <div className="shop__filters-mobile-actions">
              <button type="button" className="shop__button shop__button--ghost" onClick={resetMobileFilters}>
                Reset
              </button>
              <button type="button" className="shop__button" onClick={applyMobileFilters}>
                Apply Filters
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="shop__layout">
        {!isCompactViewport ? (
          <aside id={filtersPanelId} className="shop__filters shop__filters--desktop is-open">
            {renderFiltersContent({
              categoriesSelection: selectedCategories,
              setCategoriesSelection: setSelectedCategories,
              collectionSelection: selectedCollection,
              setCollectionSelection: setSelectedCollection,
              colorsSelection: selectedColors,
              setColorsSelection: setSelectedColors,
              sizesSelection: selectedSizes,
              setSizesSelection: setSelectedSizes,
              priceSelection: priceRange,
              setPriceSelection: setPriceRange,
              arSelection: arAvailability,
              setArSelection: setArAvailability,
              showResetButton: true,
            })}
          </aside>
        ) : null}

        <div className="shop__products">
          <p className="shop__results-meta">
            {filteredProducts.length} result{filteredProducts.length === 1 ? "" : "s"}
            {trimmedSearchQuery ? ` for "${trimmedSearchQuery}"` : ""}
          </p>
          {filteredProducts.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state__text">No products match your filters.</p>
              <button type="button" className="shop__button" onClick={resetFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="shop__grid">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  className="product-card--shop"
                  onClick={() => navigate(`/product/${product.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default Shop;
