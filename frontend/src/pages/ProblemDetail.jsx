import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import api from '../api/axios';
import DifficultyBadge from '../components/DifficultyBadge';
import { useTheme } from '../context/ThemeContext';
import './ProblemDetail.css';

const MONACO_LANG = {
    'c++': 'cpp',
    java: 'java',
    javascript: 'javascript',
    python:'python'
};

const TABS = ['Description', 'Test Cases', 'My Submissions'];

const codeStorageKey = (problemId, lang) => `codearena:code:${problemId}:${lang}`;

export default function ProblemDetail() {
    const { id } = useParams();
    const { theme } = useTheme();
    const [problem, setProblem] = useState(null);
    const [error, setError] = useState('');
    const [tab, setTab] = useState('Description');

    const [language, setLanguage] = useState('javascript');
    const [code, setCode] = useState('');

    const [running, setRunning] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [runResult, setRunResult] = useState(null);
    const [submitResult, setSubmitResult] = useState(null);

    const [mySubmissions, setMySubmissions] = useState([]);
    const [loadingSubmissions, setLoadingSubmissions] = useState(false);

    useEffect(() => {
        api.get(`/problem/${id}`)
            .then((res) => {
                setProblem(res.data);
                const defaultLang = res.data.startCode?.[0]?.language || 'javascript';
                setLanguage(defaultLang);
                setCode(loadSavedOrDefault(res.data, defaultLang));
            })
            .catch(() => setError('Could not load this problem.'));
    }, [id]);

    // Load submission history lazily, only when that tab is opened
    useEffect(() => {
        if (tab !== 'My Submissions' || !id) return;
        setLoadingSubmissions(true);
        api.get(`/submission/problem/${id}`)
            .then((res) => setMySubmissions(res.data))
            .catch(() => setMySubmissions([]))
            .finally(() => setLoadingSubmissions(false));
    }, [tab, id]);

    const loadSavedOrDefault = (problemData, lang) => {
        try {
            const saved = localStorage.getItem(codeStorageKey(id, lang));
            if (saved !== null) return saved;
        } catch {
            // localStorage unavailable (private mode, etc.) - fall through
        }
        const match = problemData?.startCode?.find((s) => s.language === lang);
        return match ? match.initialCode : '';
    };

    const handleLanguageChange = (lang) => {
        setLanguage(lang);
        setCode(loadSavedOrDefault(problem, lang));
        setRunResult(null);
        setSubmitResult(null);
    };

    const handleCodeChange = (value) => {
        const next = value ?? '';
        setCode(next);
        try {
            localStorage.setItem(codeStorageKey(id, language), next);
        } catch {
            // ignore storage errors
        }
    };

    const handleRun = async () => {
        setRunning(true);
        setRunResult(null);
        setSubmitResult(null);
        try {
            const res = await api.post(`/submission/run/${id}`, { code, language });
            setRunResult(res.data.results);
        } catch (err) {
            setRunResult({ error: err.response?.data || 'Run failed' });
        } finally {
            setRunning(false);
        }
    };

    const handleSubmit = async () => {
        setSubmitting(true);
        setRunResult(null);
        setSubmitResult(null);
        try {
            const res = await api.post(`/submission/submit/${id}`, { code, language });
            setSubmitResult(res.data);
        } catch (err) {
            setSubmitResult({ status: 'error', errorMessage: err.response?.data || 'Submission failed' });
        } finally {
            setSubmitting(false);
        }
    };

    const handleLoadSubmission = (sub) => {
        setLanguage(sub.language);
        setCode(sub.code);
        try {
            localStorage.setItem(codeStorageKey(id, sub.language), sub.code);
        } catch {
            // ignore
        }
        setTab('Description');
    };

    const monacoLang = useMemo(() => MONACO_LANG[language] || 'javascript', [language]);

    if (error) return <div className="page-loading">{error}</div>;
    if (!problem) return <div className="page-loading">Loading problem…</div>;

    return (
        <div className="detail-page">
            <div className="detail-left">
                <div className="detail-head">
                    <h1 className="detail-title">{problem.title}</h1>
                    <DifficultyBadge level={problem.difficulty} />
                    {typeof problem.solvedPercent === 'number' && (
                        <span className="solved-percent">Solved by {problem.solvedPercent}% of users</span>
                    )}
                </div>

                <div className="detail-tabs">
                    {TABS.map((t) => (
                        <button
                            key={t}
                            className={`detail-tab ${tab === t ? 'active' : ''}`}
                            onClick={() => setTab(t)}
                        >
                            {t}
                        </button>
                    ))}
                </div>

                {tab === 'Description' && (
                    <div className="description-body">{problem.description}</div>
                )}

                {tab === 'Test Cases' && (
                    <div>
                        {problem.visibleTestCases?.map((tc, i) => (
                            <div className="testcase-block" key={i}>
                                <div className="testcase-label">Input</div>
                                <div className="testcase-value">{tc.input}</div>
                                <div className="testcase-label" style={{ marginTop: 10 }}>Output</div>
                                <div className="testcase-value">{tc.output}</div>
                                {tc.explanation && (
                                    <>
                                        <div className="testcase-label" style={{ marginTop: 10 }}>Explanation</div>
                                        <div className="testcase-value">{tc.explanation}</div>
                                    </>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {tab === 'My Submissions' && (
                    <div>
                        {loadingSubmissions && <div className="page-loading">Loading submissions…</div>}
                        {!loadingSubmissions && mySubmissions.length === 0 && (
                            <div className="empty-state">No submissions for this problem yet.</div>
                        )}
                        {!loadingSubmissions && mySubmissions.map((s) => (
                            <div className="testcase-block submission-item" key={s._id}>
                                <div className="submission-item-head">
                                    <span className={`sub-status ${s.status}`}>{s.status}</span>
                                    <span className="sub-lang">{s.language}</span>
                                    <span className="sub-date">{new Date(s.createdAt).toLocaleString()}</span>
                                </div>
                                <div className="result-meta">
                                    {s.testCasesPassed} / {s.testCasesTotal} test cases passed
                                </div>
                                <button
                                    type="button"
                                    className="btn-run"
                                    style={{ marginTop: 10 }}
                                    onClick={() => handleLoadSubmission(s)}
                                >
                                    Load this code into editor
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="detail-right">
                <div className="editor-toolbar">
                    <select
                        className="lang-select"
                        value={language}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                    >
                        {problem.startCode?.map((s) => (
                            <option key={s.language} value={s.language}>{s.language}</option>
                        ))}
                    </select>

                    <div className="editor-actions">
                        <button className="btn-run" onClick={handleRun} disabled={running || submitting}>
                            {running ? 'Running…' : 'Run'}
                        </button>
                        <button className="btn-submit" onClick={handleSubmit} disabled={running || submitting}>
                            {submitting ? 'Submitting…' : 'Submit'}
                        </button>
                    </div>
                </div>

                <div className="editor-wrap">
                    <Editor
                        height="100%"
                        theme={theme === 'dark' ? 'vs-dark' : 'light'}
                        language={monacoLang}
                        value={code}
                        onChange={handleCodeChange}
                        options={{
                            fontSize: 13,
                            fontFamily: 'JetBrains Mono, monospace',
                            minimap: { enabled: false },
                            scrollBeyondLastLine: false
                        }}
                    />
                </div>

                {(runResult || submitResult) && (
                    <div className="result-panel">
                        {runResult && Array.isArray(runResult) && (
                            <>
                                <div className="verdict verdict-pending">Run results</div>
                                {runResult.map((r, i) => (
                                    <div className="result-case" key={i}>
                                        <div className={`result-case-header ${r.passed ? 'result-pass' : 'result-fail'}`}>
                                            <span>Case {i + 1}</span>
                                            <span>{r.passed ? 'Passed' : 'Failed'}</span>
                                        </div>
                                        <div className="result-line">Input: {r.input}</div>
                                        <div className="result-line">Expected: {r.expectedOutput}</div>
                                        <div className="result-line">Got: {r.actualOutput ?? '—'}</div>
                                        {r.error && <div className="result-line" style={{ color: 'var(--bad)' }}>{r.error}</div>}
                                    </div>
                                ))}
                            </>
                        )}

                        {runResult && !Array.isArray(runResult) && (
                            <div className="verdict verdict-error">Run failed — {String(runResult.error)}</div>
                        )}

                        {submitResult && (
                            <>
                                <div className={`verdict verdict-${submitResult.status}`}>
                                    {submitResult.status === 'accepted' && 'Accepted ✓'}
                                    {submitResult.status === 'wrong' && 'Wrong Answer'}
                                    {submitResult.status === 'error' && 'Runtime Error'}
                                    {!submitResult.status && 'Error'}
                                </div>
                                {submitResult.testCasesTotal != null && (
                                    <div className="result-meta">
                                        {submitResult.testCasesPassed} / {submitResult.testCasesTotal} test cases passed
                                        {submitResult.runtime ? ` · ${submitResult.runtime.toFixed(3)}s` : ''}
                                        {submitResult.memory ? ` · ${submitResult.memory} KB` : ''}
                                    </div>
                                )}
                                {submitResult.errorMessage && (
                                    <div className="result-line" style={{ color: 'var(--bad)' }}>
                                        {String(submitResult.errorMessage)}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
