const Verification = require('../models/verification');
const { fetchRepoSourceFiles } = require('../utils/githubUtility');
const { generateVerificationQuestions, scoreAnswer } = require('../utils/llmUtility');

// POST /verification/generate   { repoFullName: "owner/repo" }
// Step 1 + 2: ingest the student's repo and generate verification questions.
const generateForRepo = async (req, res) => {
    try {
        const { repoFullName } = req.body;
        if (!repoFullName || !repoFullName.includes('/')) {
            return res.status(400).json({ message: "repoFullName must look like 'owner/repo'" });
        }
        const [owner, repo] = repoFullName.split('/');

        const files = await fetchRepoSourceFiles(owner, repo);
        if (files.length === 0) {
            return res.status(422).json({ message: 'No recognizable source files found in this repository' });
        }

        const questions = await generateVerificationQuestions(files);

        const verification = await Verification.create({
            userId: req.result._id,
            repoFullName,
            repoUrl: `https://github.com/${repoFullName}`,
            status: 'awaiting_answers',
            qaPairs: questions.map((q) => ({
                question: q.question,
                codeSnippet: q.codeSnippet,
                filePath: q.filePath
            })),
            generatedAt: new Date()
        });

        res.status(201).json(verification);
    } catch (err) {
        res.status(400).send('Error: ' + err.message);
    }
};

// POST /verification/:id/answers   { answers: [{ index, answer }] }
// Step 3 + 4: student submits answers, each gets scored on two axes.
const submitAnswers = async (req, res) => {
    try {
        const { id } = req.params;
        const { answers } = req.body;

        const verification = await Verification.findById(id);
        if (!verification) return res.status(404).json({ message: 'Verification not found' });
        if (verification.userId.toString() !== req.result._id.toString()) {
            return res.status(403).json({ message: 'Not your verification record' });
        }

        for (const { index, answer } of answers) {
            if (verification.qaPairs[index]) {
                verification.qaPairs[index].studentAnswer = answer;
            }
        }

        for (const pair of verification.qaPairs) {
            if (pair.studentAnswer) {
                try {
                    const { codeUnderstandingScore, fundamentalsScore } = await scoreAnswer({
                        question: pair.question,
                        codeSnippet: pair.codeSnippet,
                        studentAnswer: pair.studentAnswer
                    });
                    pair.codeUnderstandingScore = codeUnderstandingScore;
                    pair.fundamentalsScore = fundamentalsScore;
                } catch (scoreErr) {
                    console.warn('[verification] scoring failed for one answer:', scoreErr.message);
                }
            }
        }

        const scored = verification.qaPairs.filter((p) => typeof p.codeUnderstandingScore === 'number');
        verification.overallConfidence = scored.length
            ? Math.round(
                scored.reduce((sum, p) => sum + (p.codeUnderstandingScore + p.fundamentalsScore) / 2, 0) / scored.length
              )
            : undefined;

        verification.status = 'evaluated';
        verification.evaluatedAt = new Date();
        await verification.save();

        res.status(200).json(verification);
    } catch (err) {
        res.status(400).send('Error: ' + err.message);
    }
};

// GET /verification/my
// A student's own verification history.
const getMyVerifications = async (req, res) => {
    try {
        const records = await Verification.find({ userId: req.result._id }).sort({ createdAt: -1 });
        res.status(200).json(records);
    } catch (err) {
        res.status(400).send('Error: ' + err.message);
    }
};

// GET /verification/user/:userId  (admin only, for now — stands in for a future recruiter role)
const getForUser = async (req, res) => {
    try {
        const records = await Verification.find({ userId: req.params.userId }).sort({ createdAt: -1 });
        res.status(200).json(records);
    } catch (err) {
        res.status(400).send('Error: ' + err.message);
    }
};

module.exports = { generateForRepo, submitAnswers, getMyVerifications, getForUser };
