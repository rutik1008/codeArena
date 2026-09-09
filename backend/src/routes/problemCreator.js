const express = require('express');

const problemRouter = express.Router();
const adminMiddleware = require("../middleware/adminMiddleware")
const userMiddleware = require("../middleware/userMiddleware")
const { createProblem, updateProblem, deleteProblem, getProblemById, getAllProblem, solvedAllProblembyUser } = require(`../controllers/createProblem`)

// Create / update / delete (admin only)
problemRouter.post("/create", adminMiddleware, createProblem);
problemRouter.patch("/:id", adminMiddleware, updateProblem);
problemRouter.delete("/:id", adminMiddleware, deleteProblem);

// Fetch (order matters: specific paths before /:id)
problemRouter.get("/user", userMiddleware, solvedAllProblembyUser);
problemRouter.get("/", userMiddleware, getAllProblem);
problemRouter.get("/:id", userMiddleware, getProblemById);

module.exports = problemRouter;
