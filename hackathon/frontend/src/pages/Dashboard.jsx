import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    LayoutDashboard, Globe, CreditCard, HelpCircle,
    User, Plus, MoreHorizontal, X, TrendingUp, Bot
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const Dashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [websites, setWebsites] = useState([]);
    const [stats, setStats] = useState({ monitored: 0, performance: 0, resolved: 0 });
    const [newUrl, setNewUrl] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        try {
            const [sitesRes, statsRes] = await Promise.all([
                api.get('/websites'),
                api.get('/websites/stats')
            ]);
            setWebsites(sitesRes.data);
            setStats(statsRes.data);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const addWebsite = async (e) => {
        e.preventDefault();
        if (!newUrl) return;
        try {
            await api.post('/websites', { url: newUrl, contact_email: newEmail });
            setNewUrl(''); setNewEmail(''); setIsModalOpen(false);
            fetchData();
        } catch (err) { alert(err.response?.data?.message || 'Error adding website'); }
    };

    const timeAgo = (dateStr) => {
        const diff = Date.now() - new Date(dateStr).getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        return `${Math.floor(hrs / 24)}d ago`;
    };

    return (
        <div className="dashboard-layout">
            <Sidebar current="dashboard" navigate={navigate} logout={logout} />

            <main className="main-area">
                <div className="main-container">
                    <div className="main-header">
                        <div>
                            <h1>Dashboard</h1>
                            <p>Welcome back, {user?.username || 'User'}.</p>
                        </div>
                        <div className="header-actions">
                            <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
                                <Plus size={18} /><span>Add Website</span>
                            </button>
                        </div>
                    </div>

                    <div className="stat-grid">
                        <div className="stat-card">
                            <div className="stat-label">Monitored</div>
                            <div className="stat-value">{stats.monitored}</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-label">Avg. Performance</div>
                            <div className="stat-value">{stats.performance}%</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-label">Issues Resolved</div>
                            <div className="stat-value">{stats.resolved}</div>
                        </div>
                    </div>

                    <div className="table-card">
                        <div className="table-card-header">My Monitored Websites</div>
                        {loading ? (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading...</div>
                        ) : websites.length === 0 ? (
                            <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                                <Globe size={40} style={{ marginBottom: '1rem', opacity: 0.4 }} />
                                <p style={{ fontWeight: 600 }}>No websites yet</p>
                                <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>Click "Add Website" to get started</p>
                            </div>
                        ) : (
                            <table className="data-table">
                                <thead><tr><th>URL</th><th>Last Scan</th><th>Performance</th><th>Status</th></tr></thead>
                                <tbody>
                                    {websites.map(site => (
                                        <tr key={site.id}>
                                            <td style={{ fontWeight: 700, color: '#1e293b' }}>{site.url}</td>
                                            <td>{timeAgo(site.last_scan)}</td>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                    <TrendingUp size={14} color="#22c55e" />
                                                    <span>{site.performance_score}%</span>
                                                </div>
                                            </td>
                                            <td><span className="status-badge">{site.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </main>

            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Register Your Website</h3>
                            <button className="modal-close" onClick={() => setIsModalOpen(false)}><X size={22} /></button>
                        </div>
                        <form className="auth-form" onSubmit={addWebsite}>
                            <div className="form-group">
                                <label className="form-label">Website URL</label>
                                <input className="form-input" placeholder="example.com" value={newUrl} onChange={e => setNewUrl(e.target.value)} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Contact Email</label>
                                <input className="form-input" type="email" placeholder="admin@example.com" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-cancel" onClick={() => setIsModalOpen(false)}>Cancel</button>
                                <button type="submit" className="btn-primary">Register & Scan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

// ===== Shared Sidebar =====
export const Sidebar = ({ current, navigate, logout }) => (
    <aside className="sidebar">
        <div className="sidebar-logo">
            <div className="sidebar-logo-icon">W</div>
            <div className="sidebar-logo-text">WebRelief</div>
        </div>
        <nav className="sidebar-nav">
            <div className={`sidebar-link ${current === 'dashboard' ? 'active' : ''}`} onClick={() => navigate('/')}>
                <LayoutDashboard size={20} /><span>Dashboard</span>
            </div>
            <div className={`sidebar-link ${current === 'websites' ? 'active' : ''}`} onClick={() => navigate('/websites')}>
                <Globe size={20} /><span>My Websites</span>
            </div>
            <div className={`sidebar-link ${current === 'billing' ? 'active' : ''}`} onClick={() => navigate('/billing')}>
                <CreditCard size={20} /><span>Billing</span>
            </div>
            <div className={`sidebar-link ${current === 'support' ? 'active' : ''}`} onClick={() => navigate('/support')}>
                <HelpCircle size={20} /><span>Support</span>
            </div>
            <div className={`sidebar-link ${current === 'evaluation' ? 'active' : ''}`} onClick={() => navigate('/evaluation')}>
                <Bot size={20} /><span>Tech Evaluation</span>
            </div>
        </nav>
        <div className="sidebar-bottom">
            <div className="sidebar-link" onClick={logout} style={{ cursor: 'pointer' }}>
                <User size={20} /><span>Sign Out</span>
            </div>
        </div>
    </aside>
);

export default Dashboard;
