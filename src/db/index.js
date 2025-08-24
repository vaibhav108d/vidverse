import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB= async () => {
    try {
        const conn = await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`);
        console.log(`\nMongoDB connected, DB host: ${conn.connection.host}`); //conn have various things like port, host,etc.
    } catch (error) {
        console.log(`MongoDB connection error: ${error}`);
        process.exit(1); //1 because i know why its crashed
    }
}
export default connectDB;