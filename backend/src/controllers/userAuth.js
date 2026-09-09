const User = require('../models/userSchema')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const validator = require('validator')
const redisClient = require('../config/redis')

// Helper
const generateToken = (id, emailId) => {
  return jwt.sign(
    { _id: id, emailId },
    process.env.JWT_KEY,
    { expiresIn: '7d' }
  )
}

// POST /user/register
const register = async (req, res) => {
  try {
    const { firstName, emailId, password } = req.body

    // 1. Check all fields
    if (!firstName || !emailId || !password) {
      return res.status(400).json({ message: 'All fields are required' })
    }

    // 2. Validate email format
    if (!validator.isEmail(emailId)) {
      return res.status(400).json({ message: 'Please enter a valid email' })
    }

    // 3. Check if user already exists
    const userExists = await User.findOne({ emailId })
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' })
    }

    // 4. Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // 5. Create user
    const user = await User.create({
      firstName,
      emailId,
      password: hashedPassword,
    })

    // 6. Generate token and send response
    const token = generateToken(user._id, user.emailId)
    res.cookie('token', token, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true })
    res.status(201).json({
      _id: user._id,
      firstName: user.firstName,
      emailId: user.emailId,
      token,
    })
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

// POST /user/login
const login = async (req, res) => {
  try {
    const { emailId, password } = req.body

    // 1. Check all fields
    if (!emailId || !password) {
      return res.status(400).json({ message: 'All fields are required' })
    }

    // 2. Validate email format
    if (!validator.isEmail(emailId)) {
      return res.status(400).json({ message: 'Please enter a valid email' })
    }

    // 3. Find user
    const user = await User.findOne({ emailId })
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    // 4. Compare password
    const match = await bcrypt.compare(password, user.password)
    if (!match) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    // 5. Generate token and send response
    const token = generateToken(user._id, user.emailId)
    res.cookie('token', token, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true })
    res.status(200).json({
      _id: user._id,
      firstName: user.firstName,
      emailId: user.emailId,
      token,
    })
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

// POST /user/logout  (must run after userMiddleware, needs req.cookies.token)
const logout = async (req, res) => {
  try {
    const { token } = req.cookies
    if (!token) {
      return res.status(400).json({ message: 'Token is not present' })
    }

    const payload = jwt.decode(token)

    // blacklist the token until it would have naturally expired
    await redisClient.set(`token:${token}`, 'Blocked')
    await redisClient.expireAt(`token:${token}`, payload.exp)

    res.cookie('token', null, { expires: new Date(Date.now()) })
    res.status(200).json({ message: 'Logged out successfully' })
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

// GET /user/getProfile  (must run after userMiddleware, needs req.result)
const getProfile = async (req, res) => {
  try {
    const { _id, firstName, lastName, emailId, role, problemSolved, githubUsername, createdAt } = req.result
    res.status(200).json({ _id, firstName, lastName, emailId, role, problemSolved, githubUsername, createdAt })
  } catch (e) {
    res.status(400).json({ message: e.message })
  }
}

// PATCH /user/github  (must run after userMiddleware)  { githubUsername }
// Lets a student link the GitHub account AI Code Verification reads from.
const updateGithubUsername = async (req, res) => {
  try {
    const { githubUsername } = req.body
    if (!githubUsername) {
      return res.status(400).json({ message: 'githubUsername is required' })
    }
    req.result.githubUsername = githubUsername.trim()
    await req.result.save()
    res.status(200).json({ githubUsername: req.result.githubUsername })
  } catch (e) {
    res.status(400).json({ message: e.message })
  }
}

module.exports = { register, login, logout, getProfile, updateGithubUsername }