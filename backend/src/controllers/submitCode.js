const Problem = require("../models/problem");
const Submission = require("../models/submission");
const User = require("../models/userSchema");
const { getLanguageById, submitBatch, submitToken } = require("../utils/problemUtility");

// POST /submission/submit/:id
const submitCode = async (req, res) => {
    try {
        const userId = req.result._id;
        const problemId = req.params.id;
        const { code, language } = req.body;

        if (!code || !language) {
            return res.status(400).send("Code and language are required");
        }

        const problem = await Problem.findById(problemId);
        if (!problem) {
            return res.status(404).send("Problem not found");
        }

        const languageId = getLanguageById(language);
        if (!languageId) {
            return res.status(400).send("Unsupported language");
        }

        // Create a placeholder submission
        const submittedResult = await Submission.create({
            userId,
            problemId,
            code,
            language,
            status: 'pending',
            testCasesTotal: problem.hiddenTestCases.length
        });

        const submissions = problem.hiddenTestCases.map((testcase) => ({
            source_code: code,
            language_id: languageId,
            stdin: testcase.input,
            expected_output: testcase.output
        }));

        const submitResult = await submitBatch(submissions);
        const resultToken = submitResult.map((value) => value.token);
        const testResults = await submitToken(resultToken);

        let testCasesPassed = 0;
        let runtime = 0;
        let memory = 0;
        let status = 'accepted';
        let errorMessage = '';

        for (const test of testResults) {
            if (test.status_id === 3) {
                testCasesPassed++;
                runtime += parseFloat(test.time || 0);
                memory = Math.max(memory, test.memory || 0);
            } else {
                if (test.status_id === 4) {
                    status = 'wrong';
                } else {
                    status = 'error';
                    errorMessage = test.stderr || test.compile_output || 'Runtime error';
                }
            }
        }

        submittedResult.status = status;
        submittedResult.testCasesPassed = testCasesPassed;
        submittedResult.errorMessage = errorMessage;
        submittedResult.runtime = runtime;
        submittedResult.memory = memory;
        await submittedResult.save();

        // Track solved problems on the user (avoid duplicates)
        if (status === 'accepted' && !req.result.problemSolved.some(p => p.toString() === problemId)) {
            req.result.problemSolved.push(problemId);
            await req.result.save();
        }

        res.status(201).json({
            status: submittedResult.status,
            testCasesPassed,
            testCasesTotal: problem.hiddenTestCases.length,
            runtime,
            memory,
            errorMessage
        });
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

// POST /submission/run/:id  -- run against visible test cases only, no DB record
const runCode = async (req, res) => {
    try {
        const problemId = req.params.id;
        const { code, language } = req.body;

        if (!code || !language) {
            return res.status(400).send("Code and language are required");
        }

        const problem = await Problem.findById(problemId);
        if (!problem) {
            return res.status(404).send("Problem not found");
        }

        const languageId = getLanguageById(language);
        if (!languageId) {
            return res.status(400).send("Unsupported language");
        }

        const submissions = problem.visibleTestCases.map((testcase) => ({
            source_code: code,
            language_id: languageId,
            stdin: testcase.input,
            expected_output: testcase.output
        }));

        const submitResult = await submitBatch(submissions);
        const resultToken = submitResult.map((value) => value.token);
        const testResults = await submitToken(resultToken);

        const results = testResults.map((test, i) => ({
            input: problem.visibleTestCases[i].input,
            expectedOutput: problem.visibleTestCases[i].output,
            actualOutput: test.stdout,
            passed: test.status_id === 3,
            error: test.stderr || test.compile_output || null
        }));

        res.status(200).json({ results });
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

// GET /submission/my
const getMySubmissions = async (req, res) => {
    try {
        const userId = req.result._id;
        const submissions = await Submission.find({ userId })
            .populate('problemId', 'title difficulty')
            .sort({ createdAt: -1 })
            .limit(50);

        res.status(200).json(submissions);
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

// GET /submission/problem/:id -- current user's submissions for a single problem
const getSubmissionsForProblem = async (req, res) => {
    try {
        const userId = req.result._id;
        const problemId = req.params.id;

        const submissions = await Submission.find({ userId, problemId })
            .sort({ createdAt: -1 })
            .limit(20);

        res.status(200).json(submissions);
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

module.exports = { submitCode, runCode, getMySubmissions, getSubmissionsForProblem };
