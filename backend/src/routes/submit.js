const express = require('express');
const submitRouter = express.Router();

const userMiddleware = require('../middleware/userMiddleware');
const { submitCode, runCode, getMySubmissions, getSubmissionsForProblem } = require('../controllers/submitCode');

submitRouter.post('/submit/:id', userMiddleware, submitCode);
submitRouter.post('/run/:id', userMiddleware, runCode);
submitRouter.get('/my', userMiddleware, getMySubmissions);
submitRouter.get('/problem/:id', userMiddleware, getSubmissionsForProblem);

module.exports = submitRouter;
