import { createClient } from 'redis';

const redisClient = createClient({
    username: 'default',
    password: 'uE5Nlz2y26Ef6jIH2QJ8jGoArCF0O9jh',
    socket: {
        host: 'redis-19263.c275.us-east-1-4.ec2.redns.redis-cloud.com',
        port: 19263
    }
});




module.exports = redisClient;