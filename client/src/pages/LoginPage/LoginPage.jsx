import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BookHeart, LoaderCircle } from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext.jsx';
import './LoginPage.scss';

const LoginPage = () => {
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/bookshelf';
  const { user, ready, logIn, signUp } = useLibrary();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (ready && user) return <Navigate to={from} replace />;

  const isSignup = mode === 'signup';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await (isSignup ? signUp : logIn)(username.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setMode(isSignup ? 'login' : 'signup');
    setError('');
  };

  return (
    <div className="login">
      <form className="login__card" onSubmit={handleSubmit}>
        <span className="login__icon"><BookHeart size={24} /></span>
        <h1 className="login__title">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="login__subtitle">
          {isSignup
            ? 'Save your bookshelf and reviews so they follow you to any device.'
            : 'Log in to see your bookshelf.'}
        </p>

        <label className="login__field">
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
        </label>

        <label className="login__field">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={isSignup ? 8 : undefined}
            required
          />
          {isSignup && <span className="login__hint">At least 8 characters.</span>}
        </label>

        {error && <p className="login__error" role="alert">{error}</p>}

        <button className="login__submit" type="submit" disabled={submitting}>
          {submitting && <LoaderCircle size={18} className="login__spinner" />}
          {isSignup ? 'Create account' : 'Log in'}
        </button>

        <p className="login__switch">
          {isSignup ? 'Already have an account?' : 'New to BookMate?'}{' '}
          <button type="button" onClick={switchMode}>{isSignup ? 'Log in' : 'Create an account'}</button>
        </p>
      </form>
    </div>
  );
};

export default LoginPage;
