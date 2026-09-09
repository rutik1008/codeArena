const express = require('express');
const authRouter = express.Router();

const { register, login, logout, getProfile } = require('../controllers/userAuth');
const userMiddleware = require('../middleware/userMiddleware');

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/logout', userMiddleware, logout);
authRouter.get('/getProfile', userMiddleware, getProfile);

module.exports = authRouter;
