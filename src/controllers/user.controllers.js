import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiErrorResponse } from "../utils/apiErrorResponse.js";
import { User } from "../models/user.models.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { deleteOnCloudinary } from "../utils/cloudinary.js";
import jwt from "jsonwebtoken"

const generateAccessAndReferenceTokens=async (userId)=>{
    try {
        const user= await User.findById(userId);
    
        if(!user){
            throw new ApiErrorResponse(404,"User not found");
        }
        const accessToken= user.generateAccessToken();
        const refreshToken= user.generateRefreshToken();
    
        user.refreshToken= refreshToken;
        await user.save({validateBeforeSave:false});
    
        return {accessToken,refreshToken};
    } catch (error) {
        throw new ApiErrorResponse(500,"Something went wrong while generating access and refresh tokens");
    }
}

const registerUser = asyncHandler(async (req, res, next) => {
    //destructure (accept data from user)

    const { fullName, email, username, password } = req.body;

    //validation
    if ([fullName, username, email, password].some((field) => field?.trim() === "")) {
        throw new ApiErrorResponse(400, "All fields are required");
    }

    //does user already  exist
    const existedUser = await User.findOne({   //we can find user based on email or username only simply
        $or: [{ username }, { email }] //mondoDB operator
    })

    if (existedUser) {
        throw new ApiErrorResponse(409, "User with email or username already exists");
    }

    //handle images
    // console.log(req.files);
    const avatarLocalPath = req.files?.avatar?.[0]?.path; //?:optional chaining
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    // if(!avatarLocalPath){
    //     throw new ApiErrorResponse(400,"Avatar is missing. It is required");
    // }
    // const avatar= await uploadOnCloudinary(avatarLocalPath);
    // let coverImage="";
    // if(coverImageLocalPath){
    //     coverImage= await uploadOnCloudinary(coverImageLocalPath);
    // }
    let avatar;
    try {
        avatar = await uploadOnCloudinary(avatarLocalPath);
        // console.log("Avatar uploaded on cloudinary, File src: ", avatar);

    } catch (error) {
        console.log("Error uploading avatar: ", error);
        throw new ApiErrorResponse(500, "Something went wrong while uploading avatar");
    }

    let coverImage;

    try {
        coverImage = await uploadOnCloudinary(coverImageLocalPath);
        // console.log("Cover image uploaded on cloudinary, File src: ", coverImage);

    } catch (error) {
        console.log("Error uploading cover image: ", error);
        throw new ApiErrorResponse(500, "Something went wrong while uploading cover image");
    }


    //create user , like creating a new record (mongoose/mongodb)  /wrap everything in trycatch, there may be errors like db conn lost etc
    try {
        const user = await User.create({
            fullName,
            avatar: avatar.url,
            coverImage: coverImage?.url || "",
            email,
            password,
            username: username.toLowerCase()
        })
    
        //verify if it was created or not
        const createdUser = await User.findById(user._id).select( //quering from DB
            "-password -refreshToken" //i dont want password and refresh token
        )
        if (!createdUser) {
            throw new ApiErrorResponse(500, "Something went wrong while registering user");
        }
    
        return res
            .status(201)
            .json(new ApiResponse(201, createdUser, "User registered successfully"));
    } catch (error) {
        console.log("User creation failed: ", error);

        if(avatar)
            await deleteOnCloudinary(avatar.public_id);
        if(coverImage)
            await deleteOnCloudinary(coverImage.public_id);
        throw new ApiErrorResponse(500, "Something went wrong while registering user and images were deleted");
        
    }


});

const loginUser = asyncHandler(async (req, res, next) => {
    //get data from body
    const { email,username, password } = req.body;

    //validation
    if ([email, username, password].some((field) => field?.trim() === "")) {
        throw new ApiErrorResponse(400, "All fields are required");
    }

    //check if user exists
    const user = await User.findOne({
        $or: [{ username }, { email }] //mondoDB operator
    })

    if (!user) {
        throw new ApiErrorResponse(404, "User not found");
    }

    //check if password is correct
    const isPasswordCorrect = await user.isPasswordCorrect(password);
    if (!isPasswordCorrect) {
        throw new ApiErrorResponse(401, "Password is incorrect");
    }

    const {accessToken,refreshToken}= await generateAccessAndReferenceTokens(user._id);

    //grab loggedin user (token saved) thorugh query, option 2 add tokens to existing

    const loggedInUser= await User.findById(user._id)
        .select(-password -refreshToken) //exclude password,rt from query
    
    if(!loggedInUser){
        throw new ApiErrorResponse(500,"Something went wrong while logging in");
    }

    const options= {
        httpOnly: true, //makes cookie non modifieable
        secure: process.env.NODE_ENV === "production", //for https
    }
    return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(new ApiResponse(
            200,
            {
                user: loggedInUser,
                accessToken,
                refreshToken
            },
            "User Logged in successfully"
        ));
});

const logoutUser = asyncHandler(async (req, res, next) => {
    await User.findByIdAndUpdate(
        //use middleware
        req.user._id,
        {
            $set: {
                refreshToken: undefined,
            }  
        },
        { new: true }
    )

    const options= {
        httpOnly: true, //makes cookie non modifieable
        secure: process.env.NODE_ENV === "production", //for https
    }
    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(new ApiResponse(200, {}, "User logged out successfully"));
})

const refreshAccessToken= asyncHandler(async (req,res)=>{
    const incomingRefreshToken=req.cookies.refreshToken || req.body.refreshToken

    if(!incomingRefreshToken){
        throw new ApiErrorResponse(401,"Refresh token not found");
    }

    try {
        const decodedToken=jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        );
        const user= await User.findById(decodedToken?._id);

        if(!user){
            throw new ApiErrorResponse(401,"Invalid Refresh Token");
        }

        //check if refresh token is valid thorugh db
        if(incomingRefreshToken!==user?.refreshToken){
            throw new ApiErrorResponse(401,"Invalid Refresh Token or expired");
        }

        const options= {
            httpOnly: true, //makes cookie non modifieable
            secure: process.env.NODE_ENV === "production", //for https
        } //cookie options
        const newAccessToken= user.generateAccessToken();

        const {accessToken,refreshToken: newRefreshToken}= await generateAccessAndReferenceTokens(user._id);

        return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", newRefreshToken, options)
        .json(new ApiResponse(
            200,
            {
                accessToken,
                refreshToken: newRefreshToken
            },
            "Access token refreshed successfully"
        ));

    } catch (error) {
        throw new ApiErrorResponse(500,"Something went wrong while refreshing access token");
    }
    
})

const changeCurrentPassword=asyncHandler(async (req,res)=>{
    const {oldPassword,newPassword}= req.body;

    const user= await User.findById(req.user?._id);

    const isPasswordVaild=await user.isPasswordCorrect(oldPassword);

    if(!isPasswordVaild){
        throw new ApiErrorResponse(401,"Old password is incorrect");
    }

    user.password=newPassword; //doing it directly, preHook(in user model) will act as middleware and encrypt that before saving,because it is being modified
    await user.save(validateBeforeSave=false);

    return res
    .status(200)
    .json(new ApiResponse(
        200,
        {},
        "Password changed successfully"
    ));
})

const getCurrentUser=asyncHandler(async (req,res)=>{
    return res
    .status(200)
    .json(new ApiResponse(
        200,
        req.user,
        "User fetched successfully"
    ));
})

const updateAccountDetails=asyncHandler(async (req,res)=>{
    //depends what fields are you allowing user to update
    const {fullName,email}= req.body;

    if(!fullName || !email){
        throw new ApiErrorResponse(400,"Please provide fields to update");
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        {
            $set: {
                fullName,
                email
            }
        },
        {new: true}
    ).select("-password -refreshToken");

    return res
    .status(200)
    .json(new ApiResponse(
        200,
        user,
        "Account details updated successfully"
    ));
})

const updateUserAvatar=asyncHandler(async (req,res)=>{
    const avatarLocalPath= req.file?.path; //only want 1 file
    if(!avatarLocalPath){
        throw new ApiErrorResponse(400,"Please provide avatar to update");
    }

    const avatarOnCloudinary= await uploadOnCloudinary(avatarLocalPath); //avatarOnCloudinary is an object

    if(!avatarOnCloudinary.url){
        throw new ApiErrorResponse(500,"Something went wrong while uploading avatar");
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        {
            $set: { //$set is used to update the document, it is a mongodb operator/command
                avatar: avatarOnCloudinary.url
            }
        },
        {new: true} //this will return the updated document
    ).select("-password -refreshToken");

    return res
    .status(200)
    .json(new ApiResponse(
        200,
        user,
        "Avatar updated successfully"
    ));
})

const updateUserCoverImage=asyncHandler(async (req,res)=>{
    const coverImageLocalPath= req.file?.path; //only want 1 file
    if(!coverImageLocalPath){
        throw new ApiErrorResponse(400,"Please provide cover image to update");
    }

    const coverImageOnCloudinary= await uploadOnCloudinary(coverImageLocalPath); 

    if(!coverImageOnCloudinary.url){
        throw new ApiErrorResponse(500,"Something went wrong while uploading cover image");
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        {
            $set: {
                coverImage: coverImageOnCloudinary.url
            }
        },
        {new: true}
    ).select("-password -refreshToken");

    return res
    .status(200)
    .json(new ApiResponse(
        200,
        user,
        "Cover image updated successfully"
    ))  
})
export {
    registerUser,
    loginUser,
    refreshAccessToken,
    logoutUser,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage
};