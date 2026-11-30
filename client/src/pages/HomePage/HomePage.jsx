import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import logo from '../../assets/images/logo.png';
import './HomePage.scss';

const HomePage = () => (
  <section className="home">
    <div className="home__content">
      <img className="home__logo" src={logo} alt="" />
      <h1 className="home__title">BookMate</h1>
      <p className="home__description">A dating app for bookworms… but with books.</p>
      <p className="home__pitch">
        Pick a genre, meet five books, swipe right on the ones you&apos;d take home.
      </p>
      <Link to="/genres" className="home__button">
        Start matching <ArrowRight size={18} />
      </Link>
    </div>
  </section>
);

export default HomePage;
