const express = require('express');
const verificationRouter = express.Router();

const { generateForRepo, submitAnswers, getMyVerifications, getForUser } = require('../controllers/verification');
const userMiddleware = require('../middleware/userMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// Student kicks off verification against one of their own repos, and answers it.
verificationRouter.post('/generate', userMiddleware, generateForRepo);
verificationRouter.post('/:id/answers', userMiddleware, submitAnswers);
verificationRouter.get('/my', userMiddleware, getMyVerifications);

// Viewing someone else's report is gated behind admin for now, standing in
// for a future recruiter role until the app has one.
verificationRouter.get('/user/:userId', adminMiddleware, getForUser);

module.exports = verificationRouter;
