const express = require(`express`);
const cookieParser = require(`cookie-parser`)
const cors = require('cors')
const app = express();
const dns = require('dns');
dns.setServers(['1.1.1.1', '8.8.8.8']); // Cloudflare and Google DNS

require('dotenv').config()

const main = require(`./config/db`);
const redisClient = require('./config/redis');
const authRouter = require('./routes/auth')
const problemRouter = require('./routes/problemCreator')
const submitRouter = require('./routes/submit')
const verificationRouter = require('./routes/verification')

app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());

app.use('/user', authRouter);
app.use('/problem', problemRouter);
app.use('/submission', submitRouter);
app.use('/verification', verificationRouter);

const PORT = process.env.PORT || 3000;

const InitializeConnection = async () => {
    try {
        await Promise.all([main(), redisClient.connect()]);
        console.log("Connected to DB and Redis");

        app.listen(PORT, () => {
            console.log(`Listening at port ${PORT}`);
        });
    } catch (err) {
        console.log("Error: " + err);
    }
};

InitializeConnection();
