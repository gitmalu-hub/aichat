import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const Register = () => {
    const [formData, setFormData] = useState({ username: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            // Register the user
            await api.post('/auth/register', formData);
            // Auto-login and go straight to Dashboard
            const { data } = await api.post('/auth/login', { email: formData.email, password: formData.password });
            login(data.user, data.token);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed');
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
                        <h1 className="auth-title">Create account.</h1>
                        <p className="auth-subtitle">Join the ecosystem of repair</p>

                        {error && <div className="auth-error">{error}</div>}

                        <form className="auth-form" onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Username</label>
                                <input
                                    type="text"
                                    required
                                    className="form-input"
                                    placeholder="your_name"
                                    value={formData.username}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Email Address</label>
                                <input
                                    type="email"
                                    required
                                    className="form-input"
                                    placeholder="you@example.com"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Password</label>
                                <input
                                    type="password"
                                    required
                                    className="form-input"
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                />
                            </div>

                            <button type="submit" disabled={isLoading} className="btn-submit">
                                {isLoading ? 'Creating account...' : 'Sign up'}
                            </button>
                        </form>

                        <div className="auth-footer">
                            Already have an account? <Link to="/login">Sign in.</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
