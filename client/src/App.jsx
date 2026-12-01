import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header/Header.jsx';
import Footer from './components/Footer/Footer.jsx';
import HomePage from './pages/HomePage/HomePage.jsx';
import GenreSelection from './pages/GenreSelection/GenreSelection.jsx';
import BookSwiper from './pages/BookSwiper/BookSwiper.jsx';
import Bookshelf from './pages/Bookshelf/Bookshelf.jsx';
import BookDetails from './pages/BookDetails/BookDetails.jsx';
import LoginPage from './pages/LoginPage/LoginPage.jsx';
import Community from './pages/Community/Community.jsx';

const App = () => (
  <BrowserRouter>
    <Header />
    <main>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/genres" element={<GenreSelection />} />
        <Route path="/browse" element={<BookSwiper />} />
        <Route path="/bookshelf" element={<Bookshelf />} />
        <Route path="/book/:id" element={<BookDetails />} />
        <Route path="/community" element={<Community />} />
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </main>
    <Footer />
  </BrowserRouter>
);

export default App;
