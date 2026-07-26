import { Link } from "react-router-dom";
import { IoHeartDislikeOutline, IoSparklesOutline } from "react-icons/io5";
import useCart from "../hooks/useCart";

function Wishlist() {
  const { wishlistItems, removeFromWishlist, moveWishlistItemToCart } = useCart();

  return (
    <section className="wishlist-page page page--footer-tease">
      <header className="wishlist-page__header">
        <h1 className="wishlist-page__title">Your Wishlist</h1>
        <p className="wishlist-page__subtitle">Saved pieces, ready for your next order.</p>
      </header>

      {wishlistItems.length === 0 ? (
        <div className="empty-state empty-state--soft">
          <p className="empty-state__text">Your wishlist is empty for now.</p>
          <Link to="/shop" className="empty-state__link">
            Explore products
          </Link>
        </div>
      ) : (
        <div className="wishlist-page__list">
          {wishlistItems.map((item) => (
            <article key={item.id} className="wishlist-page__item wishlist-page__item--luxury">
              <img
                src={item.image}
                alt={item.title}
                className="wishlist-page__image"
                loading="lazy"
                decoding="async"
                sizes="(max-width: 760px) 84px, 120px"
                onError={(event) => {
                  event.currentTarget.src = "/images/gigi.jpg";
                }}
              />
              <div className="wishlist-page__content">
                <h3 className="wishlist-page__name">{item.title}</h3>
                <p className="wishlist-page__price">{item.price} DA</p>
                <div className="wishlist-page__actions">
                  <button type="button" className="wishlist-page__move" onClick={() => moveWishlistItemToCart(item.id)}>
                    <IoSparklesOutline />
                    <span>Move To Cart</span>
                  </button>
                  <Link to={`/product/${item.slug || item.id}`} className="wishlist-page__view">
                    View product
                  </Link>
                </div>
              </div>
              <button
                type="button"
                className="wishlist-page__remove"
                onClick={() => removeFromWishlist(item.id)}
                aria-label={`Remove ${item.title} from wishlist`}
              >
                <IoHeartDislikeOutline />
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default Wishlist;
