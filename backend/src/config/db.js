const mongoose = require(`mongoose`);

async function main()
{
    await mongoose.connect(process.env.DB_CONNNECTION_STRING);
    console.log("connected to DB");
}

module.exports=main;