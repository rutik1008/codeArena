import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import './Navbar.css';

export default function Navbar() {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <header className="navbar">
            <div className="container navbar-inner">
                <Link to="/" className="brand">
                    <span className="brand-dots">
                        <span className="dot dot-red" />
                        <span className="dot dot-amber" />
                        <span className="dot dot-green" />
                    </span>
                    <span className="brand-name">code<span className="brand-accent">arena</span></span>
                </Link>

                <nav className="navbar-links">
                    {user ? (
                        <>
                            <Link to="/" className="navlink">Problems</Link>
                            <Link to="/dashboard" className="navlink">Dashboard</Link>
                            <Link to="/verification" className="navlink">AI Verify</Link>
                            {user.role === 'admin' && (
                                <Link to="/admin" className="navlink">Manage</Link>
                            )}
                            <span className="navlink navlink-user">{user.firstName}</span>
                            <button
                                type="button"
                                className="theme-toggle"
                                onClick={toggleTheme}
                                aria-label="Toggle theme"
                                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                            >
                                {theme === 'dark' ? '☀' : '☾'}
                            </button>
                            <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                className="theme-toggle"
                                onClick={toggleTheme}
                                aria-label="Toggle theme"
                                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                            >
                                {theme === 'dark' ? '☀' : '☾'}
                            </button>
                            <Link to="/login" className="navlink">Log in</Link>
                            <Link to="/register" className="btn btn-accent">Sign up</Link>
                        </>
                    )}
                </nav>
            </div>
        </header>
    );
}
