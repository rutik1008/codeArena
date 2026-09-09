const express = require('express');
const authRouter = express.Router();

const { register, login, logout, getProfile, updateGithubUsername } = require('../controllers/userAuth');
const userMiddleware = require('../middleware/userMiddleware');

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/logout', userMiddleware, logout);
authRouter.get('/getProfile', userMiddleware, getProfile);
authRouter.patch('/github', userMiddleware, updateGithubUsername);

module.exports = authRouter;
