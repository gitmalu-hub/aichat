import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Zap, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Sidebar } from './Dashboard';

const Billing = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const currentPlan = user?.plan || 'free';

    const plans = [
        {
            name: 'Free',
            key: 'free',
            price: '$0',
            period: '/month',
            icon: <Zap size={24} />,
            features: ['3 Websites', 'Daily Scans', 'Basic Reports', 'Email Alerts'],
        },
        {
            name: 'Pro',
            key: 'pro',
            price: '$29',
            period: '/month',
            icon: <Shield size={24} />,
            features: ['25 Websites', 'Hourly Scans', 'Advanced Reports', 'Priority Support', 'API Access'],
            popular: true,
        },
        {
            name: 'Enterprise',
            key: 'enterprise',
            price: '$99',
            period: '/month',
            icon: <Shield size={24} />,
            features: ['Unlimited Websites', 'Real-time Scans', 'Custom Reports', 'Dedicated Support', 'SLA Guarantee', 'White-label'],
        },
    ];

    const updatePlan = async (planKey) => {
        if (planKey === currentPlan) return;
        try {
            const res = await api.put('/api/user/plan', { plan: planKey });
            // Update local storage and auth context user
            const updatedUser = { ...user, plan: planKey };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            // Note: Since AuthContext doesn't have an 'updateUser' method, 
            // the user might need to refresh or we'd need to add one.
            // For now, let's just alert success and refresh.
            alert('Plan upgraded successfully!');
            window.location.reload();
        } catch (err) {
            console.error(err);
            alert('Error upgrading plan');
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar current="billing" navigate={navigate} logout={logout} />
            <main className="main-area">
                <div className="main-container">
                    <div className="main-header">
                        <div>
                            <h1>Billing & Plans</h1>
                            <p>Manage your subscription and payment methods.</p>
                        </div>
                    </div>

                    <div className="plans-grid">
                        {plans.map(plan => (
                            <div className={`plan-card ${plan.key === currentPlan ? 'plan-active' : ''} ${plan.popular ? 'plan-popular' : ''}`} key={plan.key}>
                                {plan.popular && <div className="plan-badge">Most Popular</div>}
                                <div className="plan-icon">{plan.icon}</div>
                                <h3 className="plan-name">{plan.name}</h3>
                                <div className="plan-price">
                                    <span className="plan-amount">{plan.price}</span>
                                    <span className="plan-period">{plan.period}</span>
                                </div>
                                <ul className="plan-features">
                                    {plan.features.map((f, i) => (
                                        <li key={i}><Check size={16} /><span>{f}</span></li>
                                    ))}
                                </ul>
                                <button
                                    className={`plan-btn ${plan.key === currentPlan ? 'plan-btn-current' : ''}`}
                                    onClick={() => updatePlan(plan.key)}
                                    disabled={plan.key === currentPlan}
                                >
                                    {plan.key === currentPlan ? 'Current Plan' : 'Upgrade'}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Billing;
