// Run with: node src/scripts/seedAdmin.js
// Reads ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME from .env, creates the user
// if it doesn't exist, and makes sure its role is 'admin'.

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/userSchema');

const run = async () => {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    const firstName = process.env.ADMIN_NAME || 'Admin';

    if (!email || !password) {
        console.log('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before running this script.');
        process.exit(1);
    }

    await mongoose.connect(process.env.DB_CONNNECTION_STRING);

    let user = await User.findOne({ emailId: email });

    if (user) {
        user.role = 'admin';
        await user.save();
        console.log(`Existing user ${email} promoted to admin.`);
    } else {
        const hashedPassword = await bcrypt.hash(password, 10);
        user = await User.create({
            firstName,
            emailId: email,
            password: hashedPassword,
            role: 'admin'
        });
        console.log(`Admin user ${email} created.`);
    }

    await mongoose.disconnect();
    process.exit(0);
};

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
