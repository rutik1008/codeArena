import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

export default function Dashboard() {
    const { user } = useAuth();
    const [problems, setProblems] = useState([]);
    const [solved, setSolved] = useState([]);
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const load = async () => {
            try {
                const [problemsRes, solvedRes, subsRes] = await Promise.all([
                    api.get('/problem/', { params: { limit: 50 } }),
                    api.get('/problem/user'),
                    api.get('/submission/my')
                ]);
                setProblems(problemsRes.data.problems);
                setSolved(solvedRes.data);
                setSubmissions(subsRes.data);
            } catch (err) {
                setError('Could not load your dashboard data.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const countByDifficulty = (list, level) =>
        list.filter((p) => p.difficulty?.toLowerCase() === level).length;

    const totalByDifficulty = (level) => countByDifficulty(problems, level);
    const solvedByDifficulty = (level) => countByDifficulty(solved, level);

    if (loading) return <div className="page-loading">Loading dashboard…</div>;

    return (
        <div className="dash-page container">
            <div className="dash-header">
                <div className="dash-eyebrow">$ whoami</div>
                <h1 className="dash-title">{user?.firstName}'s Dashboard</h1>
            </div>

            {error && <div className="auth-error">{error}</div>}

            <Link to="/verification" className="verify-cta">
                <span className="verify-cta-eyebrow">$ verify --repo</span>
                <span className="verify-cta-title">AI Code Verification</span>
                <span className="verify-cta-desc">Link your GitHub repo and answer questions only you could answer →</span>
            </Link>

            <div className="dash-stats">
                <div className="stat-card">
                    <div className="stat-label">Total solved</div>
                    <div className="stat-value">{solved.length} / {problems.length}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Easy</div>
                    <div className="stat-value easy">{solvedByDifficulty('easy')} / {totalByDifficulty('easy')}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Medium</div>
                    <div className="stat-value medium">{solvedByDifficulty('medium')} / {totalByDifficulty('medium')}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Hard</div>
                    <div className="stat-value hard">{solvedByDifficulty('hard')} / {totalByDifficulty('hard')}</div>
                </div>
            </div>

            <h2 className="dash-section-title">Recent submissions</h2>

            {submissions.length === 0 ? (
                <div className="empty-state">No submissions yet. Go solve something.</div>
            ) : (
                <div className="sub-table">
                    {submissions.map((s) => (
                        <Link
                            to={s.problemId ? `/problem/${s.problemId._id}` : '#'}
                            key={s._id}
                            className="sub-row"
                        >
                            <span className="sub-problem-title">
                                {s.problemId ? s.problemId.title : '(problem deleted)'}
                            </span>
                            <span className="sub-lang">{s.language}</span>
                            <span className={`sub-status ${s.status}`}>{s.status}</span>
                            <span className="sub-date">{new Date(s.createdAt).toLocaleString()}</span>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
