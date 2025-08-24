import mongoose from "mongoose";
import { ApiErrorResponse } from "../utils/apiErrorResponse.js";

const errorHandler= (err, req, res, next) => {
    let error=err;

    if(!(error instanceof ApiErrorResponse)){ //which instance of error they are
        const statusCode=error.statusCode || error instanceof mongoose.Error?400:500; //if mongoose error, status code is 400, else 500

        const message=error.message || "Something went wrong"; //if message not there, default is something went wrong
        error= new ApiErrorResponse(statusCode, message, error?.errors||[], err.stack); //stack- track traces, errors can be many
    } 

    //will destructure error  in response.
    const response={
        ...error,
        message: error.message,
        ...(process.env.NODE_ENV!=="development"?{stack: error.stack}:{}) //if not development, show stack(destructure it), else dont show stack(empty object)
    }

    return res.status(error.statusCode).json(response);
}

export {errorHandler}; 
//middleware dont automatically work, have to inject thwm somewhere