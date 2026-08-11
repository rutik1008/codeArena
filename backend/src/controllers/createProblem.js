const { getLanguageById, submitBatch, submitToken } = require("../utils/problemUtility");
const Problem = require("../models/problem");
const User = require("../models/userSchema");

const createProblem = async (req, res) => {
    const { title, description, difficulty, tags, visibleTestCases, hiddenTestCases, startCode, referenceSolution } = req.body;

    try {
        for (const { language, code } of referenceSolution) {
            const languageId = getLanguageById(language);

            const submissions = visibleTestCases.map((testcase) => ({
                source_code: code,
                language_id: languageId,
                stdin: testcase.input,
                expected_output: testcase.output
            }));

            const submitResult = await submitBatch(submissions);
            const resultToken = submitResult.map((value) => value.token);
            const testResult = await submitToken(resultToken);

            for (const test of testResult) {
                if (test.status_id != 3) {
                    return res.status(400).send("Error Occurred: reference solution failed on visible test cases");
                }
            }
        }

        const userProblem = await Problem.create({
            ...req.body,
            problemCreator: req.result._id
        });

        res.status(201).send("Problem Saved Successfully");
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

const updateProblem = async (req, res) => {
    const { id } = req.params;
    const { referenceSolution, visibleTestCases } = req.body;

    try {
        if (!id) {
            return res.status(400).send("Missing ID field");
        }

        const isProblemPresent = await Problem.findById(id);
        if (!isProblemPresent) {
            return res.status(404).send("Problem not found");
        }

        if (referenceSolution && visibleTestCases) {
            for (const { language, code } of referenceSolution) {
                const languageId = getLanguageById(language);

                const submissions = visibleTestCases.map((testcase) => ({
                    source_code: code,
                    language_id: languageId,
                    stdin: testcase.input,
                    expected_output: testcase.output
                }));

                const submitResult = await submitBatch(submissions);
                const resultToken = submitResult.map((value) => value.token);
                const testResult = await submitToken(resultToken);

                for (const test of testResult) {
                    if (test.status_id != 3) {
                        return res.status(400).send("Error Occurred: reference solution failed on visible test cases");
                    }
                }
            }
        }

        const updatedProblem = await Problem.findByIdAndUpdate(id, { ...req.body }, { runValidators: true, new: true });

        res.status(200).send(updatedProblem);
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

const deleteProblem = async (req, res) => {
    const { id } = req.params;
    try {
        if (!id) {
            return res.status(400).send("Missing ID field");
        }

        const deletedProblem = await Problem.findByIdAndDelete(id);

        if (!deletedProblem) {
            return res.status(404).send("Problem not found");
        }

        res.status(200).send("Problem deleted successfully");
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

const getProblemById = async (req, res) => {
    const { id } = req.params;
    try {
        if (!id) {
            return res.status(400).send("Missing ID field");
        }

        const getProblem = await Problem.findById(id);

        if (!getProblem) {
            return res.status(404).send("Problem not found");
        }

        res.status(200).send(getProblem);
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

const getAllProblem = async (req, res) => {
    try {
        const problems = await Problem.find({});
        res.status(200).send(problems);
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

const solvedAllProblembyUser = async (req, res) => {
    try {
        const userId = req.result._id;
        const user = await User.findById(userId).populate({
            path: "problemSolved",
            select: "title difficulty tags"
        });

        res.status(200).send(user.problemSolved);
    } catch (err) {
        res.status(400).send("Error: " + err.message);
    }
};

module.exports = { createProblem, updateProblem, deleteProblem, getProblemById, getAllProblem, solvedAllProblembyUser };
