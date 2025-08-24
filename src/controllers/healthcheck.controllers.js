//can also be in app.js
import { ApiResponse }  from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

//if i would without asyncHandler, have to write try catches
const healthcheck= asyncHandler(async (req, res, next) => {
    return res
        .status(200)
        // .json({message:"test ok"}); //not standard response
        .json(new ApiResponse(200,"OK","Health Check Passed"));//using constructor of that class
})
export {healthcheck};