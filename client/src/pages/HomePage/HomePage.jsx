import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Heart, Library } from 'lucide-react';
import logo from '../../assets/images/logo.png';
import './HomePage.scss';

const STEPS = [
  { icon: Compass, title: 'Pick a genre', text: 'Eight genres, thousands of books.' },
  { icon: Heart, title: 'Swipe', text: 'Like it or skip it, five picks per round.' },
  { icon: Library, title: 'Build your shelf', text: 'Rate and review what you read.' },
];

const HomePage = () => (
  <section className="home">
    <div className="home__content">
      <img className="home__logo" src={logo} alt="" />
      <h1 className="home__title">BookMate</h1>
      <p className="home__description">A dating app for bookworms… but with books.</p>
      <Link to="/genres" className="home__button">
        Start matching <ArrowRight size={18} />
      </Link>

      <ol className="home__steps">
        {STEPS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="home__step">
            <span className="home__step-icon"><Icon size={20} /></span>
            <strong>{title}</strong>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

export default HomePage;
