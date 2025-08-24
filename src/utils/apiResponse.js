class ApiResponse {
    constructor(statusCode, data, message="Success") { //if message not there...
        this.statusCode = statusCode;
        this.message = message;
        this.data = data;
        this.success = statusCode < 400; //success if status code less than 400(boolean)
    }
}

export { ApiResponse };