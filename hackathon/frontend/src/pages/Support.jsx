import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, MessageCircle, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Sidebar } from './Dashboard';
import api from '../services/api';

const Support = () => {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [tickets, setTickets] = useState([]);
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);

    useEffect(() => { fetchTickets(); }, []);

    const fetchTickets = async () => {
        try {
            const res = await api.get('/support');
            setTickets(res.data);
        } catch (err) { console.error(err); }
    };

    const submitTicket = async (e) => {
        e.preventDefault();
        if (!subject || !message) return;
        setSending(true);
        try {
            await api.post('/support', { subject, message });
            setSubject(''); setMessage('');
            fetchTickets();
        } catch (err) { alert('Error submitting ticket'); }
        finally { setSending(false); }
    };

    const faqs = [
        { q: 'How does website scanning work?', a: 'WebRelief performs automated scans of your registered websites, checking performance metrics, accessibility compliance, and security vulnerabilities.' },
        { q: 'How often are websites scanned?', a: 'Free plan: daily scans. Pro plan: hourly scans. Enterprise: real-time monitoring.' },
        { q: 'Can I remove a website from monitoring?', a: 'Yes! Go to "My Websites" and click the trash icon next to any website you want to remove.' },
        { q: 'How is the performance score calculated?', a: 'Performance scores are based on page load time, resource optimization, and Core Web Vitals metrics.' },
    ];

    return (
        <div className="dashboard-layout">
            <Sidebar current="support" navigate={navigate} logout={logout} />
            <main className="main-area">
                <div className="main-container">
                    <div className="main-header">
                        <div>
                            <h1>Support</h1>
                            <p>Get help or submit a support ticket.</p>
                        </div>
                    </div>

                    <div className="support-layout">
                        {/* FAQ Section */}
                        <div className="faq-section">
                            <h2 className="section-title">Frequently Asked Questions</h2>
                            <div className="faq-list">
                                {faqs.map((faq, i) => (
                                    <div className="faq-item" key={i}>
                                        <h4 className="faq-question">{faq.q}</h4>
                                        <p className="faq-answer">{faq.a}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Ticket Form */}
                        <div className="ticket-section">
                            <h2 className="section-title">Submit a Ticket</h2>
                            <form className="auth-form" onSubmit={submitTicket}>
                                <div className="form-group">
                                    <label className="form-label">Subject</label>
                                    <input className="form-input" placeholder="Brief description" value={subject} onChange={e => setSubject(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Message</label>
                                    <textarea className="form-input form-textarea" placeholder="Describe your issue..." rows={4} value={message} onChange={e => setMessage(e.target.value)} required />
                                </div>
                                <button type="submit" className="btn-primary" disabled={sending} style={{ width: '100%', justifyContent: 'center' }}>
                                    <Send size={16} /><span>{sending ? 'Sending...' : 'Submit Ticket'}</span>
                                </button>
                            </form>

                            {tickets.length > 0 && (
                                <div style={{ marginTop: '2rem' }}>
                                    <h3 className="section-title" style={{ fontSize: '1rem' }}>Your Tickets</h3>
                                    <div className="ticket-list">
                                        {tickets.map(t => (
                                            <div className="ticket-item" key={t.id}>
                                                <div className="ticket-item-header">
                                                    <MessageCircle size={16} />
                                                    <span className="ticket-subject">{t.subject}</span>
                                                    <span className={`ticket-status ticket-status-${t.status}`}>{t.status}</span>
                                                </div>
                                                <p className="ticket-message">{t.message}</p>
                                                <div className="ticket-meta">
                                                    <Clock size={12} />
                                                    <span>{new Date(t.created_at).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Support;
