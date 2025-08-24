/* 
  id string pk //whenver new doc created- mongoDB automatically add a _id field to every single doc (uniqueness)
  username string pk
  email string
  fullName string
  avatar string
  coverImage string
  watchHistory ObjectId[] videos
  password string
  refreshToken string
  createdAt Date
  updatedAt Date */

import mongoose, {Schema} from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";


//Schema: method, inside we write objs
const userSchema=new Schema(
    {
        // username: String, =>valid, but u can add more properties(using obj), mongoose also acts as bw validator layer (eg. req field) , then mongoDb will take care (no need to  write further logic)
        username: {
            type: String,
            required: true,
            unique: true,
            lowercase:true,
            trim:true,
            index:true //we may use this to find user(easier), not necessary
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase:true,
            trim:true,
        },
        fullName: {
            type: String,
            required: true,
            trim:true,
            index:true
        },
        avatar: {
            type: String, //cloudnary or any other URL
            required:true,
        },
        coverImage: {
            type: String,
        },
        //want to refer other document, 
        watchHistory: [
            {
                type: Schema.Types.ObjectId, 
                ref: "Video" //ObjectID refering for video, like "User" not userSchema
            }
        ],
        password:{
            type: String,
            required: [true,"password is required"] //also keeping error msg
        },
        refreshToken:{
            type: String
        }
    },
    {timestamps:true} //second obj for ts- mongoose feature: doc automatically will get createdAt, updatedAt fields
)

//Securing Password
//hook in schema, whoever is accessing this schema, will get access to this (every fields)
userSchema.pre("save",async function(next){
    if(!this.isModified("password")) return next(); //if password is not modified, return,not run evrytime, run only when p saved or updated
    this.password= await bcrypt.hash(this.password,10); // 10 rounds salting
    next();
})
//compare password, we dont have do encrypt again for matching manually (with enrypted p in db)bcrypt does it
userSchema.methods.isPasswordCorrect= async function(password){
    return await bcrypt.compare(password,this.password);
}

//whenever user logs in want to generate some tokens

userSchema.methods.generateAccessToken= function(){
    //short lived access jwt token
    return jwt.sign({
        _id:this._id,
        email: this.email,
        username: this.username,
        fullname: this.fullName
    },
    process.env.ACCESS_TOKEN_SECRET,
{expiresIn:process.env.ACCESS_TOKEN_EXPIRY} );
}
userSchema.methods.generateRefreshToken= function(){
    //long lived access jwt token
    return jwt.sign({
        _id:this._id, //ONLY one info
       
    },
    process.env.REFRESH_TOKEN_SECRET,
{expiresIn:process.env.REFRESH_TOKEN_EXPIRY} );
}


export const User= mongoose.model("User",userSchema);
//In DB (mongoDB), mongoose will create a document/model ("User") ,if doesnt exist, with this structure ("userSchema"); 
//exporting : whenever i need , i can import this model alongwith all features of mongoDB like quering DB, saving data in DB, User-var designed by mongoose model
//standard practice: name like capitalize, in DB mongo converts in lowercase with plural
