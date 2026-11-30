import { Heart } from 'lucide-react';
import './Footer.scss';

const Footer = () => (
  <footer className="footer">
    Made with <Heart size={14} className="footer__heart" fill="currentColor" /> by Michelle Mah · ©{' '}
    {new Date().getFullYear()} BookMate
  </footer>
);

export default Footer;
