const express= require(`express`);
const cookieParser= require(`cookie-parser`)
const app = express();
require('dotenv').config()
const main= require(`./config/db`);
const authRouter = require('./routes/auth')


app.use(express.json());
app.use(cookieParser());
app.use('/user',authRouter);

main()
.then(()=>
    app.listen(process.env.PORT,()=>
{
    console.log(`listening at ${process.env.PORT} port`)
})
)
.catch(err=>console.log("error:"+err))
