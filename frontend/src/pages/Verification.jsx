import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './Verification.css';

export default function Verification() {
    const { user, updateGithubUsername } = useAuth();
    const [githubUsername, setGithubUsername] = useState(user?.githubUsername || '');
    const [savingGithub, setSavingGithub] = useState(false);

    const [repoFullName, setRepoFullName] = useState('');
    const [verification, setVerification] = useState(null);
    const [answers, setAnswers] = useState({});
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get('/verification/my')
            .then((res) => setHistory(res.data))
            .catch(() => {});
    }, [verification]);

    const extractError = (err) =>
        err.response?.data?.message || (typeof err.response?.data === 'string' ? err.response.data : 'Something went wrong.');

    const handleSaveGithub = async (e) => {
        e.preventDefault();
        setSavingGithub(true);
        setError('');
        try {
            await updateGithubUsername(githubUsername);
        } catch (err) {
            setError(extractError(err));
        } finally {
            setSavingGithub(false);
        }
    };

    const handleGenerate = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        setVerification(null);
        try {
            const res = await api.post('/verification/generate', { repoFullName });
            setVerification(res.data);
        } catch (err) {
            setError(extractError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitAnswers = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const payload = { answers: verification.qaPairs.map((_, index) => ({ index, answer: answers[index] || '' })) };
            const res = await api.post(`/verification/${verification._id}/answers`, payload);
            setVerification(res.data);
        } catch (err) {
            setError(extractError(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="verify-page container">
            <div className="verify-header">
                <div className="dash-eyebrow">$ verify --repo</div>
                <h1 className="dash-title">AI Code Verification</h1>
                <p className="verify-subtitle">
                    Link a repository you actually wrote. You'll be asked specific questions about your own code —
                    this becomes evidence a recruiter can weigh, not an automated pass/fail.
                </p>
            </div>

            {error && <div className="auth-error">{error}</div>}

            {!user?.githubUsername && (
                <form onSubmit={handleSaveGithub} className="verify-inline-form">
                    <div className="field" style={{ flex: 1, marginBottom: 0 }}>
                        <label htmlFor="githubUsername">Your GitHub username</label>
                        <input
                            id="githubUsername"
                            value={githubUsername}
                            onChange={(e) => setGithubUsername(e.target.value)}
                            placeholder="e.g. rutik1008"
                            required
                        />
                    </div>
                    <button className="btn btn-accent" type="submit" disabled={savingGithub}>
                        {savingGithub ? 'Saving…' : 'Save'}
                    </button>
                </form>
            )}

            {user?.githubUsername && !verification && (
                <form onSubmit={handleGenerate} className="verify-inline-form">
                    <div className="field" style={{ flex: 1, marginBottom: 0 }}>
                        <label htmlFor="repoFullName">Repository</label>
                        <input
                            id="repoFullName"
                            value={repoFullName}
                            onChange={(e) => setRepoFullName(e.target.value)}
                            placeholder={`${user.githubUsername}/codeArena`}
                            required
                        />
                    </div>
                    <button className="btn btn-accent" type="submit" disabled={loading}>
                        {loading ? 'Reading repository…' : 'Generate Questions'}
                    </button>
                </form>
            )}

            {verification && verification.status !== 'evaluated' && (
                <form onSubmit={handleSubmitAnswers}>
                    {verification.qaPairs.map((qa, index) => (
                        <div key={index} className="qa-block">
                            <div className="qa-file mono">{qa.filePath}</div>
                            <div className="qa-question">{qa.question}</div>
                            <textarea
                                placeholder="Your answer…"
                                value={answers[index] || ''}
                                onChange={(e) => setAnswers((a) => ({ ...a, [index]: e.target.value }))}
                                required
                            />
                        </div>
                    ))}
                    <button className="btn btn-accent" type="submit" disabled={loading}>
                        {loading ? 'Submitting…' : 'Submit Answers'}
                    </button>
                </form>
            )}

            {verification && verification.status === 'evaluated' && (
                <div className="verify-report">
                    <div className="dash-stats" style={{ marginBottom: 20 }}>
                        <div className="stat-card">
                            <div className="stat-label">Overall confidence</div>
                            <div className="stat-value">{verification.overallConfidence ?? '—'}%</div>
                        </div>
                    </div>
                    {verification.qaPairs.map((qa, index) => (
                        <div key={index} className="qa-block">
                            <div className="qa-file mono">{qa.filePath}</div>
                            <div className="qa-question">{qa.question}</div>
                            <pre className="qa-code mono">{qa.codeSnippet}</pre>
                            <div className="qa-answer">Your answer: {qa.studentAnswer}</div>
                            {typeof qa.codeUnderstandingScore === 'number' && (
                                <div className="qa-scores">
                                    <span className="score-pill">Code understanding: {qa.codeUnderstandingScore}%</span>
                                    <span className="score-pill">Fundamentals: {qa.fundamentalsScore}%</span>
                                </div>
                            )}
                        </div>
                    ))}
                    <button className="btn btn-ghost" onClick={() => setVerification(null)}>Verify another repo</button>
                </div>
            )}

            {history.length > 0 && !verification && (
                <>
                    <h2 className="dash-section-title" style={{ marginTop: 32 }}>Past verifications</h2>
                    <div className="sub-table">
                        {history.map((h) => (
                            <div key={h._id} className="sub-row verify-history-row" onClick={() => setVerification(h)}>
                                <span className="sub-problem-title">{h.repoFullName}</span>
                                <span className={`sub-status ${h.status === 'evaluated' ? 'accepted' : 'pending'}`}>{h.status}</span>
                                <span className="sub-date">{h.overallConfidence != null ? `${h.overallConfidence}%` : '—'}</span>
                                <span className="sub-date">{new Date(h.createdAt).toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
