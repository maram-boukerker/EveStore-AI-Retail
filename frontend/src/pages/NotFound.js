import { Link } from "react-router-dom";

function NotFound() {
  return (
    <section className="page page--footer-tease">
      <div className="empty-state empty-state--soft">
        <p className="empty-state__text">The page you’re looking for doesn’t exist.</p>
        <Link to="/" className="empty-state__link">
          Go back home
        </Link>
      </div>
    </section>
  );
}

export default NotFound;
