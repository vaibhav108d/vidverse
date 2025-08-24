import { Router } from "express"; //Router is a class provided by express
import { registerUser , logoutUser} from "../controllers/user.controllers.js";
import {upload} from "../middlewares/multer.middlewares.js"; //we need some to get file from user
import { verifyJWT } from "../middlewares/auth.middlewares.js";

const router = Router();

router.route("/register").post(
    upload.fields([  //we can upload multiple files otherwise we can use single, using []
        {
            name: "avatar",
            maxCount: 1
        },
        {
            name: "coverImage",
            maxCount: 1
        }
    ]),
    registerUser); //post req, because recieving some data

//secured routes
router.route("/logout").post(verifyJWT,logoutUser); //req first goes to middleware then it goes to controller, can add more middlewares or controllers, just remeber next(): tranfers control


export default router;