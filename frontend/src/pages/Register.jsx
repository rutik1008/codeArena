import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

export default function Register() {
    const [firstName, setFirstName] = useState('');
    const [emailId, setEmailId] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await register(firstName, emailId, password);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || err.response?.data || 'Could not create your account. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-eyebrow">$ codearena register</div>
                <h1 className="auth-title">Create your account</h1>

                {error && <div className="auth-error">{typeof error === 'string' ? error : 'Something went wrong.'}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="field">
                        <label htmlFor="firstName">First name</label>
                        <input
                            id="firstName"
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            required
                            minLength={3}
                            maxLength={20}
                            autoComplete="given-name"
                        />
                    </div>
                    <div className="field">
                        <label htmlFor="emailId">Email</label>
                        <input
                            id="emailId"
                            type="email"
                            value={emailId}
                            onChange={(e) => setEmailId(e.target.value)}
                            required
                            autoComplete="email"
                        />
                    </div>
                    <div className="field">
                        <label htmlFor="password">Password</label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            autoComplete="new-password"
                        />
                        <div className="field-hint">At least 8 characters, with a mix of letters, numbers, and symbols.</div>
                    </div>
                    <button className="auth-submit" type="submit" disabled={submitting}>
                        {submitting ? 'Creating account…' : 'Create account'}
                    </button>
                </form>

                <div className="auth-switch">
                    Already have an account? <Link to="/login">Log in</Link>
                </div>
            </div>
        </div>
    );
}
