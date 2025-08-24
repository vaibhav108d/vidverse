import jwt from "jsonwebtoken";
import {User} from "../models/user.models.js";
import {ApiErrorResponse} from "../utils/apiErrorResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const verifyJWT= asyncHandler(async (req, _, next) => {
    const token=req.cookies.accessToken||req.header("Authorization")?.replace("Bearer ",""); //get token from cookie or header

    if(!token){
        throw new ApiErrorResponse(401,"Unauthorized");
    }

    try {
        const decodedToken= jwt.verify(token,process.env.ACCESS_TOKEN_SECRET); //verify token
        const user= await User.findById(decodedToken._id).select("-password -refreshToken"); //find user by id

        if(!user){
            throw new ApiErrorResponse(401,"Unauthorized");
        }
        req.user=user; //attach user to request object
        next();

    } catch (error) {
        throw new ApiErrorResponse(401,error?.message||"Invalid Access Token");
    }
})