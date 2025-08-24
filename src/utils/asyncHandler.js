
//receives a function (higher order function- accepting func as parameter amd returning func)
const asyncHandler = (requstHandler) => {
    //requestHandler has 3-4 parameters
    //not executing, wrapping & sendng back... whatever it sending it might get resolved or rejected
    //next- middleware 
    return (req, res, next) => {
        Promise.resolve(requstHandler(req, res, next)).catch((err) => next(err)); //catch in case of failure
    }
}
export { asyncHandler } 

//instead of promise you can use try catch block