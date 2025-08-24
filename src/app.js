//keep index file just for listening etc.
import express from "express"; 
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middlewares/error.middlewares.js";

const app = express(); //express () is a function
//common middlewares
app.use(
    cors({
        origin: process.env.CORS_ORIGIN,
        credentials: true
    })
)
app.use(express.json({limit: "16kb"})); //all json data is allowed to come in with limit
app.use(express.urlencoded({ extended: true, limit: "16kb" })); //data to be come at urlencoded, extended:latest version
app.use(express.static("public")); //i want to serve static files like images, with security
app.use(cookieParser()); //for cookies


//import routes
import healthcheckRouter from "./routes/healthcheck.routes.js";
import userRouter from "./routes/user.routes.js";


//routes
app.use("/api/v1/healthcheck", healthcheckRouter); //v1-version , '// - home path
app.use("/api/v1/users", userRouter);


app.use(errorHandler);
export { app };
