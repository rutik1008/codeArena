import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DifficultyBadge from '../components/DifficultyBadge';
import './ProblemList.css';

const FILTERS = ['All', 'Easy', 'Medium', 'Hard'];
const PAGE_SIZE = 10;

export default function ProblemList() {
    const [problems, setProblems] = useState([]);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [filter, setFilter] = useState('All');

    const [solvedIds, setSolvedIds] = useState(new Set());
    const [solvedTotal, setSolvedTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { user } = useAuth();

    // Debounce search input so we're not hitting the API on every keystroke
    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    useEffect(() => {
        setPage(1);
    }, [filter]);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const params = { page, limit: PAGE_SIZE };
                if (debouncedSearch) params.search = debouncedSearch;
                if (filter !== 'All') params.difficulty = filter.toLowerCase();

                const res = await api.get('/problem/', { params });
                setProblems(res.data.problems);
                setTotalPages(res.data.totalPages);
                setTotal(res.data.total);
            } catch (err) {
                setError('Could not load problems. Is the backend running?');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [page, debouncedSearch, filter]);

    useEffect(() => {
        if (!user) return;
        api.get('/problem/user')
            .then((res) => {
                setSolvedIds(new Set(res.data.map((p) => p._id)));
                setSolvedTotal(res.data.length);
            })
            .catch(() => {});
    }, [user]);

    return (
        <div className="list-page container">
            <div className="list-header">
                <div>
                    <div className="list-eyebrow">$ ls ./problems</div>
                    <h1 className="list-title">Problems</h1>
                </div>
                {user && (
                    <div className="list-stat">
                        <b>{solvedTotal}</b> solved
                    </div>
                )}
            </div>

            <div className="list-controls">
                <input
                    className="search-input"
                    type="text"
                    placeholder="Search by title…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <div className="filter-row">
                    {FILTERS.map((f) => (
                        <button
                            key={f}
                            className={`filter-chip ${filter === f ? 'active' : ''}`}
                            onClick={() => setFilter(f)}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            {error && <div className="auth-error">{error}</div>}

            {loading ? (
                <div className="page-loading">Loading problems…</div>
            ) : (
                <>
                    {problems.length === 0 ? (
                        <div className="empty-state">No problems match your search.</div>
                    ) : (
                        <div className="problem-table">
                            {problems.map((p) => (
                                <Link to={`/problem/${p._id}`} key={p._id} className="problem-row">
                                    <span className="problem-solved-mark">{solvedIds.has(p._id) ? '✓' : ''}</span>
                                    <div>
                                        <div className="problem-title">{p.title}</div>
                                        <div className="problem-tags">
                                            {p.tags && <span className="problem-tag">{p.tags}</span>}
                                        </div>
                                    </div>
                                    <DifficultyBadge level={p.difficulty} />
                                    <span />
                                </Link>
                            ))}
                        </div>
                    )}

                    {totalPages > 1 && (
                        <div className="pagination">
                            <button
                                className="page-btn"
                                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                                disabled={page === 1}
                            >
                                ← Prev
                            </button>
                            <span className="page-info">
                                Page {page} of {totalPages} · {total} problem{total !== 1 ? 's' : ''}
                            </span>
                            <button
                                className="page-btn"
                                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                                disabled={page === totalPages}
                            >
                                Next →
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
