import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './CreateProblem.css';

const LANGUAGES = ['javascript', 'c++', 'java'];
const TAGS = ['array', 'linkedList', 'graph', 'dp'];

const emptyVisibleCase = { input: '', output: '', explanation: '' };
const emptyHiddenCase = { input: '', output: '' };

export default function CreateProblem() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = Boolean(id);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [difficulty, setDifficulty] = useState('easy');
    const [tags, setTags] = useState('array');

    const [visibleCases, setVisibleCases] = useState([{ ...emptyVisibleCase }]);
    const [hiddenCases, setHiddenCases] = useState([{ ...emptyHiddenCase }]);

    const [startCode, setStartCode] = useState(
        Object.fromEntries(LANGUAGES.map((l) => [l, '']))
    );
    const [referenceSolution, setReferenceSolution] = useState(
        Object.fromEntries(LANGUAGES.map((l) => [l, '']))
    );
    const [activeLang, setActiveLang] = useState('javascript');

    const [submitting, setSubmitting] = useState(false);
    const [status, setStatus] = useState(null); // { ok: bool, message: string }
    const [loadingExisting, setLoadingExisting] = useState(isEditMode);

    useEffect(() => {
        if (!isEditMode) return;

        api.get(`/problem/${id}`)
            .then((res) => {
                const p = res.data;
                setTitle(p.title || '');
                setDescription(p.description || '');
                setDifficulty(p.difficulty || 'easy');
                setTags(p.tags || 'array');
                setVisibleCases(p.visibleTestCases?.length ? p.visibleTestCases : [{ ...emptyVisibleCase }]);
                setHiddenCases(p.hiddenTestCases?.length ? p.hiddenTestCases : [{ ...emptyHiddenCase }]);

                const sc = Object.fromEntries(LANGUAGES.map((l) => [l, '']));
                p.startCode?.forEach((s) => { sc[s.language] = s.initialCode; });
                setStartCode(sc);

                const rs = Object.fromEntries(LANGUAGES.map((l) => [l, '']));
                p.referenceSolution?.forEach((s) => { rs[s.language] = s.code; });
                setReferenceSolution(rs);
            })
            .catch(() => setStatus({ ok: false, message: 'Could not load this problem for editing.' }))
            .finally(() => setLoadingExisting(false));
    }, [id, isEditMode]);

    if (!user || user.role !== 'admin') {
        return (
            <div className="cp-page container">
                <div className="cp-denied">
                    Admins only. Log in with an admin account to create problems.
                </div>
            </div>
        );
    }

    const updateVisibleCase = (i, field, value) => {
        setVisibleCases((prev) => prev.map((c, idx) => (idx === i ? { ...c, [field]: value } : c)));
    };
    const updateHiddenCase = (i, field, value) => {
        setHiddenCases((prev) => prev.map((c, idx) => (idx === i ? { ...c, [field]: value } : c)));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus(null);

        // Starter code is required for every language, since that's what populates
        // the language dropdown users see on the problem page.
        const missingStartCode = LANGUAGES.find((l) => !startCode[l].trim());
        if (missingStartCode) {
            setStatus({ ok: false, message: `Fill in starter code for ${missingStartCode} — it's needed so users can pick that language.` });
            setActiveLang(missingStartCode);
            return;
        }

        // Reference solution only needs to exist for at least one language — it's
        // just used once, at creation time, to sanity-check your test case outputs.
        // It doesn't gate which languages users can submit in.
        const filledRefLangs = LANGUAGES.filter((l) => referenceSolution[l].trim());
        if (filledRefLangs.length === 0) {
            setStatus({ ok: false, message: 'Provide a reference solution in at least one language, so your test cases can be verified.' });
            return;
        }

        const startCodePayload = LANGUAGES.map((l) => ({ language: l, initialCode: startCode[l] }));
        const referenceSolutionPayload = filledRefLangs.map((l) => ({ language: l, code: referenceSolution[l] }));

        setSubmitting(true);
        try {
            const payload = {
                title,
                description,
                difficulty,
                tags,
                visibleTestCases: visibleCases,
                hiddenTestCases: hiddenCases,
                startCode: startCodePayload,
                referenceSolution: referenceSolutionPayload
            };

            const res = isEditMode
                ? await api.patch(`/problem/${id}`, payload)
                : await api.post('/problem/create', payload);

            setStatus({ ok: true, message: isEditMode ? 'Problem updated successfully.' : (typeof res.data === 'string' ? res.data : 'Problem saved successfully.') });
            setTimeout(() => navigate('/admin'), 1200);
        } catch (err) {
            const msg = err.response?.data;
            setStatus({ ok: false, message: typeof msg === 'string' ? msg : 'Something went wrong creating the problem.' });
        } finally {
            setSubmitting(false);
        }
    };

    if (loadingExisting) {
        return <div className="page-loading">Loading problem…</div>;
    }

    return (
        <div className="cp-page container">
            <div className="cp-header">
                <div className="cp-eyebrow">$ admin ./{isEditMode ? 'edit-problem' : 'create-problem'}</div>
                <h1 className="cp-title">{isEditMode ? 'Edit Problem' : 'New Problem'}</h1>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="cp-section">
                    <h2>Basics</h2>
                    <div className="cp-section-hint">Title, description, and how it's classified.</div>

                    <div className="cp-field">
                        <label htmlFor="title">Title</label>
                        <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
                    </div>

                    <div className="cp-field">
                        <label htmlFor="description">Description</label>
                        <textarea
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            required
                            rows={6}
                            placeholder="Include input/output format and an example, same as visible test cases."
                        />
                    </div>

                    <div className="cp-row">
                        <div className="cp-field">
                            <label htmlFor="difficulty">Difficulty</label>
                            <select id="difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                            </select>
                        </div>
                        <div className="cp-field">
                            <label htmlFor="tags">Tag</label>
                            <select id="tags" value={tags} onChange={(e) => setTags(e.target.value)}>
                                {TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                <div className="cp-section">
                    <h2>Visible test cases</h2>
                    <div className="cp-section-hint">Shown to users on the problem page. Used by "Run".</div>

                    {visibleCases.map((c, i) => (
                        <div className="cp-case-block" key={i}>
                            {visibleCases.length > 1 && (
                                <button
                                    type="button"
                                    className="cp-case-remove"
                                    onClick={() => setVisibleCases((prev) => prev.filter((_, idx) => idx !== i))}
                                >
                                    Remove
                                </button>
                            )}
                            <div className="cp-field mono">
                                <label>Input</label>
                                <textarea rows={2} value={c.input} onChange={(e) => updateVisibleCase(i, 'input', e.target.value)} required />
                            </div>
                            <div className="cp-field mono">
                                <label>Output</label>
                                <textarea rows={2} value={c.output} onChange={(e) => updateVisibleCase(i, 'output', e.target.value)} required />
                            </div>
                            <div className="cp-field">
                                <label>Explanation</label>
                                <textarea rows={2} value={c.explanation} onChange={(e) => updateVisibleCase(i, 'explanation', e.target.value)} required />
                            </div>
                        </div>
                    ))}

                    <button
                        type="button"
                        className="cp-add-btn"
                        onClick={() => setVisibleCases((prev) => [...prev, { ...emptyVisibleCase }])}
                    >
                        + Add visible test case
                    </button>
                </div>

                <div className="cp-section">
                    <h2>Hidden test cases</h2>
                    <div className="cp-section-hint">Not shown to users. Used by "Submit" to compute the verdict.</div>

                    {hiddenCases.map((c, i) => (
                        <div className="cp-case-block" key={i}>
                            {hiddenCases.length > 1 && (
                                <button
                                    type="button"
                                    className="cp-case-remove"
                                    onClick={() => setHiddenCases((prev) => prev.filter((_, idx) => idx !== i))}
                                >
                                    Remove
                                </button>
                            )}
                            <div className="cp-field mono">
                                <label>Input</label>
                                <textarea rows={2} value={c.input} onChange={(e) => updateHiddenCase(i, 'input', e.target.value)} required />
                            </div>
                            <div className="cp-field mono">
                                <label>Output</label>
                                <textarea rows={2} value={c.output} onChange={(e) => updateHiddenCase(i, 'output', e.target.value)} required />
                            </div>
                        </div>
                    ))}

                    <button
                        type="button"
                        className="cp-add-btn"
                        onClick={() => setHiddenCases((prev) => [...prev, { ...emptyHiddenCase }])}
                    >
                        + Add hidden test case
                    </button>
                </div>

                <div className="cp-section">
                    <h2>Starter code &amp; reference solution</h2>
                    <div className="cp-section-hint">
                        Starter code is required for all three languages — that's what users see and pick from.
                        Reference solution only needs one language filled in; it's just run once against your
                        visible test cases to catch mistakes before saving, and doesn't affect what users can submit in.
                    </div>

                    <div className="cp-lang-tabs">
                        {LANGUAGES.map((l) => (
                            <button
                                type="button"
                                key={l}
                                className={`cp-lang-tab ${activeLang === l ? 'active' : ''}`}
                                onClick={() => setActiveLang(l)}
                            >
                                {l}
                            </button>
                        ))}
                    </div>

                    <div className="cp-field mono">
                        <label>Starter code shown to the user ({activeLang}) — required</label>
                        <textarea
                            rows={8}
                            value={startCode[activeLang]}
                            onChange={(e) => setStartCode((prev) => ({ ...prev, [activeLang]: e.target.value }))}
                        />
                    </div>

                    <div className="cp-field mono">
                        <label>Reference solution ({activeLang}) — optional, need at least one language across all three</label>
                        <textarea
                            rows={10}
                            value={referenceSolution[activeLang]}
                            onChange={(e) => setReferenceSolution((prev) => ({ ...prev, [activeLang]: e.target.value }))}
                        />
                    </div>
                </div>

                <div className="cp-submit-row">
                    <button className="cp-submit" type="submit" disabled={submitting}>
                        {submitting ? 'Verifying against Judge0…' : (isEditMode ? 'Save changes' : 'Create problem')}
                    </button>
                    {status && (
                        <span className={`cp-status ${status.ok ? 'ok' : 'err'}`}>{status.message}</span>
                    )}
                </div>
            </form>
        </div>
    );
}
