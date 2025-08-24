
class ApiErrorResponse extends Error {
   constructor(statusCode, message="Something went wrong",errors=[],stack="") { //stack- track traces, errors can be many
       super(message); //so that we can call the construstor from Error,it accepts messege
       //compulsory classes due to Error
       this.statusCode = statusCode;
       this.data=null;
       this.message = message;
       this.success = false;
       this.errors = errors;
       if(stack){
           this.stack = stack;
       }else{
           Error.captureStackTrace(this,this.constructor);  //to get the stack
       }

   }
}
export {ApiErrorResponse};