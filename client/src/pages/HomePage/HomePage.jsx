import { Link } from 'react-router-dom';
import logo from '../../assets/images/logo.png';
import './HomePage.scss';

const HomePage = () => (
  <div className="home">
    <img className="home__logo" src={logo} alt="BookMate logo" />
    <h1 className="home__title">BookMate</h1>
    <p className="home__description">A dating app for bookworms...but with books!</p>
    <Link to="/genres" className="home__button">Start Matching</Link>
  </div>
);

export default HomePage;
