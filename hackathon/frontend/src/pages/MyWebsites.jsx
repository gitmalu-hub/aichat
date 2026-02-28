import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Trash2, ExternalLink, Plus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Sidebar } from './Dashboard';
import api from '../services/api';

const MyWebsites = () => {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [websites, setWebsites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newUrl, setNewUrl] = useState('');
    const [newEmail, setNewEmail] = useState('');

    useEffect(() => { fetchWebsites(); }, []);

    const fetchWebsites = async () => {
        try {
            const res = await api.get('/websites');
            setWebsites(res.data);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const addWebsite = async (e) => {
        e.preventDefault();
        if (!newUrl) return;
        try {
            await api.post('/websites', { url: newUrl, contact_email: newEmail });
            setNewUrl(''); setNewEmail(''); setIsModalOpen(false);
            fetchWebsites();
        } catch (err) { alert(err.response?.data?.message || 'Error'); }
    };

    const deleteWebsite = async (id) => {
        if (!confirm('Remove this website?')) return;
        try {
            await api.delete(`/websites/${id}`);
            fetchWebsites();
        } catch (err) { alert('Error removing website'); }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar current="websites" navigate={navigate} logout={logout} />
            <main className="main-area">
                <div className="main-container">
                    <div className="main-header">
                        <div>
                            <h1>My Websites</h1>
                            <p>Manage and monitor all your registered websites.</p>
                        </div>
                        <div className="header-actions">
                            <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
                                <Plus size={18} /><span>Add Website</span>
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="empty-state">Loading...</div>
                    ) : websites.length === 0 ? (
                        <div className="empty-state">
                            <Globe size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                            <h3>No websites registered</h3>
                            <p>Add your first website to start monitoring.</p>
                            <button className="btn-primary" style={{ marginTop: '1rem' }} onClick={() => setIsModalOpen(true)}>
                                <Plus size={18} /><span>Add Website</span>
                            </button>
                        </div>
                    ) : (
                        <div className="website-grid">
                            {websites.map(site => (
                                <div className="website-card" key={site.id}>
                                    <div className="website-card-header">
                                        <div className="website-card-icon">
                                            <Globe size={20} />
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <h3 className="website-card-url">{site.url}</h3>
                                            <p className="website-card-email">{site.contact_email}</p>
                                        </div>
                                        <span className="status-badge">{site.status}</span>
                                    </div>
                                    <div className="website-card-stats">
                                        <div>
                                            <span className="website-stat-label">Performance</span>
                                            <span className="website-stat-value">{site.performance_score}%</span>
                                        </div>
                                        <div>
                                            <span className="website-stat-label">Issues</span>
                                            <span className="website-stat-value">{site.issues_found}</span>
                                        </div>
                                    </div>
                                    <div className="website-card-actions">
                                        <button className="btn-icon" title="Visit site">
                                            <ExternalLink size={16} />
                                        </button>
                                        <button className="btn-icon btn-danger" onClick={() => deleteWebsite(site.id)} title="Remove">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>

            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Add Website</h3>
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
                                <button type="submit" className="btn-primary">Add & Scan</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MyWebsites;
