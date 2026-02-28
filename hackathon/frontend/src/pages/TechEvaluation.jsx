import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, User, Send, ChevronRight, Terminal, Award, AlertCircle, Globe, Plus } from 'lucide-react';
import { Sidebar } from './Dashboard';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TechEvaluation = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [messages, setMessages] = useState([
        { role: 'bot', content: "Hello! I am the WebRelief Tech Auditor. Submit your project description, and I'll evaluate your technical depth through a series of adaptive questions." }
    ]);
    const [inputValue, setInputValue] = useState('');
    const [evaluationId, setEvaluationId] = useState(null);
    const [step, setStep] = useState('project'); // 'project', 'questions', 'result'
    const [mode, setMode] = useState('description'); // 'description', 'full_project'
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [timeLeft, setTimeLeft] = useState(90);
    const [isTimerActive, setIsTimerActive] = useState(false);
    const [isPrivacyProtected, setIsPrivacyProtected] = useState(false);
    const chatEndRef = useRef(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        const handleFocus = () => setIsPrivacyProtected(false);
        const handleBlur = () => setIsPrivacyProtected(true);
        const handleVisibility = () => {
            if (document.hidden) setIsPrivacyProtected(true);
        };

        window.addEventListener('focus', handleFocus);
        window.addEventListener('blur', handleBlur);
        document.addEventListener('visibilitychange', handleVisibility);

        return () => {
            window.removeEventListener('focus', handleFocus);
            window.removeEventListener('blur', handleBlur);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        let timer;
        if (isTimerActive && timeLeft > 0) {
            timer = setInterval(() => {
                setTimeLeft(prev => prev - 1);
            }, 1000);
        } else if (timeLeft === 0 && isTimerActive) {
            handleAutoSubmit();
        }
        return () => clearInterval(timer);
    }, [isTimerActive, timeLeft]);

    const handleAutoSubmit = () => {
        setIsTimerActive(false);
        handleSend("TIME_EXPIRED");
    };

    const handleSend = async (overrideInput = null) => {
        const inputToUse = overrideInput || inputValue;
        if (mode === 'description' && step === 'project' && !inputToUse.trim()) return;
        if (mode === 'full_project' && step === 'project' && selectedFiles.length === 0) return;
        if (step === 'questions' && !inputToUse.trim()) return;
        if (loading) return;

        setIsTimerActive(false);
        const currentInput = inputToUse;
        setInputValue('');

        if (mode === 'full_project' && step === 'project') {
            setMessages(prev => [...prev, { role: 'user', content: `Analyzed codebase comprising ${selectedFiles.length} files.` }]);
        } else {
            setMessages(prev => [...prev, { role: 'user', content: currentInput }]);
        }

        setLoading(true);

        try {
            if (step === 'project') {
                let res;
                if (mode === 'full_project') {
                    const formData = new FormData();
                    selectedFiles.forEach(file => formData.append('files', file));
                    res = await api.post('/evaluate/project', formData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    });
                } else {
                    res = await api.post('/evaluate/start', { project_description: currentInput });
                }
                setEvaluationId(res.data.evaluation_id);
                setMessages(prev => [...prev, { role: 'bot', content: `Project analyzed. Here is my first technical question:\n\n**${res.data.question}**` }]);
                setStep('questions');
                setTimeLeft(res.data.timer || 60);
                setIsTimerActive(true);
            } else if (step === 'questions') {
                const res = await api.post('/evaluate/answer', { evaluation_id: evaluationId, user_answer: currentInput });

                const level = res.data.technical_level || res.data.classification;
                if (level && level !== 'pending') {
                    setMessages(prev => [...prev, {
                        role: 'bot',
                        content: `Technical Audit Complete!\n\n**Knowledge Level:** ${level}\n\n**Mentor Feedback:** ${res.data.reasoning}`,
                        isResult: true,
                        classification: level
                    }]);
                    setStep('result');
                } else if (res.data.questions && res.data.questions.length > 0) {
                    const nextQObj = res.data.questions[res.data.questions.length - 1];
                    const nextQ = nextQObj.question;
                    setMessages(prev => [...prev, { role: 'bot', content: nextQ }]);
                    setTimeLeft(nextQObj.timer || 90);
                    setIsTimerActive(true);
                }
            }
        } catch (err) {
            console.error(err);
            const errorMsg = err.response?.data?.message || "Sorry, I encountered an error. Please try again in a moment.";
            setMessages(prev => [...prev, { role: 'bot', content: errorMsg }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar current="evaluation" navigate={navigate} logout={logout} />

            <main className="main-area">
                <div className="main-container" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div className="main-header">
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <Bot size={28} color="#6366f1" />
                                <h1>WebRelief Tech Auditor</h1>
                            </div>
                            <p>Technical Proficiency Evaluator (Mentor Mode)</p>
                        </div>
                    </div>

                    <div className={`chat-container ${isPrivacyProtected ? 'privacy-shield' : ''}`} onContextMenu={(e) => e.preventDefault()}>
                        {isPrivacyProtected && (
                            <div className="privacy-overlay">
                                <AlertCircle size={48} color="#ef4444" />
                                <h2>Technical Audit In Progress</h2>
                                <p>Content is hidden for security. Please return to this tab to continue.</p>
                            </div>
                        )}
                        {step === 'project' && (
                            <div className="mode-selector">
                                <button className={`mode-btn ${mode === 'description' ? 'active' : ''}`} onClick={() => setMode('description')}>
                                    <Terminal size={16} /> <span>Description Mode</span>
                                </button>
                                <button className={`mode-btn ${mode === 'full_project' ? 'active' : ''}`} onClick={() => setMode('full_project')}>
                                    <Globe size={16} /> <span>Full Project Mode</span>
                                </button>
                            </div>
                        )}
                        <div className="messages-list">
                            {messages.map((msg, i) => (
                                <div key={i} className={`message-wrapper ${msg.role}`}>
                                    <div className="message-icon">
                                        {msg.role === 'bot' ? <Bot size={18} /> : <User size={18} />}
                                    </div>
                                    <div className={`message-bubble ${msg.isResult ? 'result-bubble' : ''}`}>
                                        {msg.isResult && (
                                            <div className="result-header">
                                                {msg.classification && msg.classification.includes('%') && parseInt(msg.classification) > 50 ? <Award color="#fbbf24" /> : <AlertCircle color="#6366f1" />}
                                                <span>{msg.classification} Knowledge Level Verified</span>
                                            </div>
                                        )}
                                        <div className="message-text">
                                            {msg.content.split('\n').map((line, j) => (
                                                <p key={j}>{line}</p>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {loading && (
                                <div className="message-wrapper bot">
                                    <div className="message-icon"><Bot size={18} /></div>
                                    <div className="message-bubble loading-bubble">
                                        <div className="dot-flashing"></div>
                                    </div>
                                </div>
                            )}
                            <div ref={chatEndRef} />
                        </div>

                        {step !== 'result' && (
                            <div className="chat-input-area">
                                {isTimerActive && (
                                    <div className={`timer-container ${timeLeft < 20 ? 'timer-danger' : ''}`}>
                                        <Terminal size={14} />
                                        <span>Response Window: <strong>{timeLeft}s</strong></span>
                                        <div className="timer-bar">
                                            {/* Note: In a real app we'd track initialTime to make the progress bar accurate, but for simplicity we'll just use a scale */}
                                            <div className="timer-progress" style={{ width: `${Math.min((timeLeft / 60) * 100, 100)}%` }}></div>
                                        </div>
                                    </div>
                                )}
                                {mode === 'full_project' && step === 'project' ? (
                                    <div className="file-upload-section">
                                        <div className="upload-options">
                                            <div className="upload-option">
                                                <input
                                                    type="file"
                                                    id="file-input"
                                                    multiple
                                                    style={{ display: 'none' }}
                                                    onChange={e => setSelectedFiles(Array.from(e.target.files))}
                                                />
                                                <label htmlFor="file-input" className="file-dropzone mini">
                                                    <Plus size={24} />
                                                    <div className="dropzone-text">
                                                        <strong>Select Files</strong>
                                                    </div>
                                                </label>
                                            </div>
                                            <div className="upload-option">
                                                <input
                                                    type="file"
                                                    id="folder-input"
                                                    webkitdirectory="true"
                                                    directory="true"
                                                    style={{ display: 'none' }}
                                                    onChange={e => setSelectedFiles(Array.from(e.target.files))}
                                                />
                                                <label htmlFor="folder-input" className="file-dropzone mini">
                                                    <Globe size={24} />
                                                    <div className="dropzone-text">
                                                        <strong>Select Folder</strong>
                                                    </div>
                                                </label>
                                            </div>
                                        </div>

                                        {selectedFiles.length > 0 && (
                                            <div className="selected-files-status">
                                                <Award size={16} color="#10b981" />
                                                <span>{selectedFiles.length} files staged for audit</span>
                                            </div>
                                        )}

                                        <button
                                            className="btn-primary full-width"
                                            onClick={handleSend}
                                            disabled={loading || selectedFiles.length === 0}
                                            style={{ marginTop: '0.5rem', justifyContent: 'center' }}
                                        >
                                            {loading ? 'Analyzing Codebase...' : 'Begin Technical Audit'}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="chat-input-wrapper">
                                        <textarea
                                            className="chat-input"
                                            placeholder={step === 'project' ? "Briefly describe your project's technology stack..." : "Enter your technical explanation..."}
                                            value={inputValue}
                                            onChange={e => setInputValue(e.target.value)}
                                            onKeyDown={e => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleSend();
                                                }
                                            }}
                                            rows={step === 'project' ? 4 : 1}
                                        />
                                        <button className="chat-send-btn" onClick={handleSend} disabled={loading || !inputValue.trim()}>
                                            <Send size={20} />
                                        </button>
                                    </div>
                                )}
                                {!(mode === 'full_project' && step === 'project') && (
                                    <div className="chat-hint">
                                        <Terminal size={12} />
                                        <span>Press Enter to submit</span>
                                    </div>
                                )}
                            </div>
                        )}

                        {step === 'result' && (
                            <div className="chat-result-actions">
                                <button className="btn-secondary" onClick={() => window.location.reload()}>Start New Evaluation</button>
                                <button className="btn-primary" onClick={() => navigate('/')}>Return to Dashboard</button>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <style>{`
                .chat-container {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    background: #ffffff;
                    border-radius: 1.25rem;
                    border: 1px solid #e2e8f0;
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05);
                    overflow: hidden;
                    margin-top: 1.5rem;
                    max-height: calc(100vh - 200px);
                }

                .mode-selector {
                    display: flex;
                    padding: 1rem;
                    gap: 0.5rem;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }

                .mode-btn {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 0.5rem;
                    padding: 0.75rem;
                    border-radius: 0.75rem;
                    border: 1px solid #e2e8f0;
                    background: white;
                    color: #64748b;
                    font-size: 0.85rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .mode-btn.active {
                    background: #6366f1;
                    color: white;
                    border-color: #6366f1;
                    box-shadow: 0 4px 6px -1px rgba(99, 102, 241, 0.2);
                }

                .file-upload-section {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }

                .upload-options {
                    display: flex;
                    gap: 1rem;
                    margin-bottom: 1rem;
                }

                .upload-option {
                    flex: 1;
                }

                .file-dropzone {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 2.5rem;
                    border: 2px dashed #e2e8f0;
                    border-radius: 1rem;
                    background: #f8fafc;
                    color: #64748b;
                    cursor: pointer;
                    transition: all 0.2s;
                    text-align: center;
                    gap: 1rem;
                }

                .file-dropzone.mini {
                    padding: 1.5rem 1rem;
                    gap: 0.5rem;
                }

                .file-dropzone:hover {
                    border-color: #6366f1;
                    background: #f1f5f9;
                    color: #475569;
                }

                .selected-files-status {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    padding: 0.75rem 1rem;
                    background: #ecfdf5;
                    border: 1px solid #d1fae5;
                    border-radius: 0.75rem;
                    color: #065f46;
                    font-size: 0.85rem;
                    font-weight: 600;
                    margin-bottom: 1rem;
                }

                .dropzone-text {
                    display: flex;
                    flex-direction: column;
                    gap: 0.25rem;
                }

                .dropzone-text strong {
                    font-size: 1rem;
                    color: #1e293b;
                }

                .dropzone-text span {
                    font-size: 0.8rem;
                }

                .full-width {
                    width: 100%;
                }

                .messages-list {
                    flex: 1;
                    padding: 2rem;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 1.5rem;
                    background: #f8fafc;
                }

                .message-wrapper {
                    display: flex;
                    gap: 1rem;
                    max-width: 85%;
                }

                .message-wrapper.user {
                    align-self: flex-end;
                    flex-direction: row-reverse;
                }

                .message-icon {
                    width: 36px;
                    height: 36px;
                    border-radius: 10px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }

                .bot .message-icon { background: #6366f1; color: white; }
                .user .message-icon { background: #1e293b; color: white; }

                .message-bubble {
                    padding: 1rem 1.25rem;
                    border-radius: 1rem;
                    font-size: 0.95rem;
                    line-height: 1.5;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                }

                .bot .message-bubble {
                    background: white;
                    color: #334155;
                    border: 1px solid #e2e8f0;
                    border-top-left-radius: 0;
                }

                .user .message-bubble {
                    background: #6366f1;
                    color: white;
                    border-top-right-radius: 0;
                }

                .bot .message-bubble {
                    user-select: none;
                }

                .timer-container {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    margin-bottom: 1rem;
                    padding: 0.5rem 1rem;
                    background: #f8fafc;
                    border-radius: 0.5rem;
                    border: 1px solid #e2e8f0;
                    font-size: 0.85rem;
                    color: #475569;
                }

                .timer-danger {
                    color: #ef4444;
                    border-color: #fee2e2;
                    background: #fef2f2;
                }

                .timer-bar {
                    flex: 1;
                    height: 4px;
                    background: #e2e8f0;
                    border-radius: 2px;
                    overflow: hidden;
                }

                .timer-progress {
                    height: 100%;
                    background: #6366f1;
                    transition: width 1s linear;
                }

                .timer-danger .timer-progress {
                    background: #ef4444;
                }

                .privacy-shield {
                    filter: blur(20px) !important;
                    pointer-events: none;
                }

                .privacy-overlay {
                    position: absolute;
                    inset: 0;
                    background: white;
                    z-index: 1000;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 1rem;
                    text-align: center;
                    padding: 2rem;
                }

                .privacy-overlay h2 {
                    color: #1e293b;
                    margin: 0;
                }

                .privacy-overlay p {
                    color: #64748b;
                }

                @media print {
                    body {
                        display: none !important;
                    }
                }

                .result-bubble {
                    border: 2px solid #fbbf24 !important;
                    background: #fffbeb !important;
                }

                .result-header {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    font-weight: 700;
                    color: #92400e;
                    margin-bottom: 0.75rem;
                    padding-bottom: 0.75rem;
                    border-bottom: 1px solid #fde68a;
                }

                .message-text p { margin-bottom: 0.5rem; }
                .message-text p:last-child { margin-bottom: 0; }

                .chat-input-area {
                    padding: 1.5rem 2rem;
                    background: white;
                    border-top: 1px solid #e2e8f0;
                }

                .chat-input-wrapper {
                    display: flex;
                    align-items: center;
                    background: #f1f5f9;
                    border-radius: 0.75rem;
                    padding: 0.5rem 1rem;
                    gap: 0.5rem;
                    border: 1px solid transparent;
                    transition: all 0.2s;
                }

                .chat-input-wrapper:focus-within {
                    background: white;
                    border-color: #6366f1;
                    box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1);
                }

                .chat-input {
                    flex: 1;
                    background: transparent;
                    border: none;
                    outline: none;
                    padding: 0.5rem 0;
                    font-size: 0.95rem;
                    resize: none;
                    font-family: inherit;
                    color: #1e293b;
                    max-height: 150px;
                    overflow-y: auto;
                }

                .chat-send-btn {
                    background: #6366f1;
                    color: white;
                    border: none;
                    width: 36px;
                    height: 36px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .chat-send-btn:hover { background: #4f46e5; transform: scale(1.05); }
                .chat-send-btn:disabled { background: #cbd5e1; cursor: not-allowed; transform: none; }

                .chat-hint {
                    display: flex;
                    align-items: center;
                    gap: 0.35rem;
                    font-size: 0.75rem;
                    color: #94a3b8;
                    margin-top: 0.5rem;
                    margin-left: 0.5rem;
                }

                .chat-result-actions {
                    padding: 2rem;
                    display: flex;
                    justify-content: center;
                    gap: 1rem;
                    background: #f8fafc;
                    border-top: 1px solid #e2e8f0;
                }

                .loading-bubble { display: flex; align-items: center; min-height: 48px; }
                .dot-flashing {
                    position: relative;
                    width: 8px;
                    height: 8px;
                    border-radius: 5px;
                    background-color: #6366f1;
                    color: #6366f1;
                    animation: dot-flashing 1s infinite linear alternate;
                    animation-delay: 0.5s;
                }
                .dot-flashing::before, .dot-flashing::after {
                    content: "";
                    display: inline-block;
                    position: absolute;
                    top: 0;
                }
                .dot-flashing::before {
                    left: -15px;
                    width: 8px;
                    height: 8px;
                    border-radius: 5px;
                    background-color: #6366f1;
                    animation: dot-flashing 1s infinite linear alternate;
                    animation-delay: 0s;
                }
                .dot-flashing::after {
                    left: 15px;
                    width: 8px;
                    height: 8px;
                    border-radius: 5px;
                    background-color: #6366f1;
                    animation: dot-flashing 1s infinite linear alternate;
                    animation-delay: 1s;
                }
                @keyframes dot-flashing {
                    0% { background-color: #6366f1; }
                    50%, 100% { background-color: rgba(99, 102, 241, 0.2); }
                }
            `}</style>
        </div>
    );
};

export default TechEvaluation;
