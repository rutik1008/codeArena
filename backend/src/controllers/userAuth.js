const User = require('../models/User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const validator = require('validator')

// Helper
const generateToken = (id, emailId) => {
  return jwt.sign(
    { _id: id, emailId },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
}

// POST /api/auth/signup
const signUp = async (req, res) => {
  try {
    const { username, emailId, password } = req.body

    // 1. Check all fields
    if (!username || !emailId || !password) {
      return res.status(400).json({ message: 'All fields are required' })
    }

    // 2. Validate email format
    if (!validator.isEmail(emailId)) {
      return res.status(400).json({ message: 'Please enter a valid email' })
    }

    // 3. Check if user already exists
    const userExists = await User.findOne({
      $or: [{ emailId }, { username }],
    })
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' })
    }

    // 4. Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // 5. Create user
    const user = await User.create({
      username,
      emailId,
      password: hashedPassword,
    })

    // 6. Generate token and send response
    const token = generateToken(user._id, user.emailId)
    res.cookie('token', token, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true })
    res.status(201).json({
      _id: user._id,
      username: user.username,
      emailId: user.emailId,
      token,
    })
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

// POST /api/auth/login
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

    // 4. Compare password — plain first, hash second
    const match = await bcrypt.compare(password, user.password)
    if (!match) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    // 5. Generate token and send response
    const token = generateToken(user._id, user.emailId)
    res.cookie('token', token, { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true })
    res.status(200).json({
      _id: user._id,
      username: user.username,
      emailId: user.emailId,
      token,
    })
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

module.exports = { signUp, login }