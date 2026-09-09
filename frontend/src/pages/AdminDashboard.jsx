import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DifficultyBadge from '../components/DifficultyBadge';
import './AdminDashboard.css';

export default function AdminDashboard() {
    const { user } = useAuth();
    const [problems, setProblems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [deletingId, setDeletingId] = useState(null);

    const load = () => {
        setLoading(true);
        api.get('/problem/', { params: { limit: 50 } })
            .then((res) => setProblems(res.data.problems))
            .catch(() => setError('Could not load problems.'))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        if (user?.role === 'admin') load();
    }, [user]);

    const handleDelete = async (id, title) => {
        if (!window.confirm(`Delete "${title}"? This can't be undone.`)) return;
        setDeletingId(id);
        try {
            await api.delete(`/problem/${id}`);
            setProblems((prev) => prev.filter((p) => p._id !== id));
        } catch (err) {
            setError('Could not delete that problem.');
        } finally {
            setDeletingId(null);
        }
    };

    if (!user || user.role !== 'admin') {
        return (
            <div className="admin-page container">
                <div className="cp-denied">Admins only.</div>
            </div>
        );
    }

    if (loading) return <div className="page-loading">Loading problems…</div>;

    return (
        <div className="admin-page container">
            <div className="admin-header">
                <div>
                    <div className="admin-eyebrow">$ admin ./manage-problems</div>
                    <h1 className="admin-title">Manage Problems</h1>
                </div>
                <Link to="/admin/create-problem" className="btn btn-accent">+ New Problem</Link>
            </div>

            {error && <div className="auth-error">{error}</div>}

            {problems.length === 0 ? (
                <div className="empty-state">No problems yet. Create the first one.</div>
            ) : (
                <div className="admin-table">
                    {problems.map((p) => (
                        <div className="admin-row" key={p._id}>
                            <span className="admin-row-title">{p.title}</span>
                            <DifficultyBadge level={p.difficulty} />
                            <span className="problem-tag" style={{ width: 'fit-content' }}>{p.tags}</span>
                            <div className="admin-row-actions">
                                <Link to={`/admin/edit-problem/${p._id}`} className="admin-action-btn">Edit</Link>
                                <button
                                    className="admin-action-btn danger"
                                    onClick={() => handleDelete(p._id, p.title)}
                                    disabled={deletingId === p._id}
                                >
                                    {deletingId === p._id ? 'Deleting…' : 'Delete'}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
