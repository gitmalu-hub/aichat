import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            const { data } = await api.post('/auth/login', { email, password });
            login(data.user, data.token);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                {/* Left: Branding */}
                <div className="auth-brand">
                    <div className="auth-brand-blob-1"></div>
                    <div className="auth-brand-blob-2"></div>
                    <div className="auth-brand-logo">
                        <div className="auth-brand-icon">W</div>
                        <div className="auth-brand-name">WebRelief</div>
                    </div>
                    <p className="auth-brand-tagline">Building a healthier internet, together.</p>
                </div>

                {/* Right: Form */}
                <div className="auth-form-side">
                    <div className="auth-form-inner">
                        <h1 className="auth-title">Welcome back.</h1>
                        <p className="auth-subtitle">Sign in to your account</p>

                        {error && <div className="auth-error">{error}</div>}

                        <form className="auth-form" onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Email Address</label>
                                <input
                                    type="email"
                                    required
                                    className="form-input"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Password</label>
                                <input
                                    type="password"
                                    required
                                    className="form-input"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>

                            <div className="forgot-link">
                                <button type="button">Forgot Password?</button>
                            </div>

                            <button type="submit" disabled={isLoading} className="btn-submit">
                                {isLoading ? 'Signing in...' : 'Sign in'}
                            </button>
                        </form>

                        <div className="auth-footer">
                            Don't have an account? <Link to="/register">Sign up.</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
