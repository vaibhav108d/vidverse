import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();  

//configure cloudinary
cloudinary.config({ 
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary= async (localFilePath)=>{
    try{
        if(!localFilePath){
            return null;
        }
        // console.log("Uploading file at path:", localFilePath, "Exists:", fs.existsSync(localFilePath));
        const result= await cloudinary.uploader.upload(
            localFilePath,
            {
                resource_type: "auto" 
            });
        console.log("File uploaded on cloudinary, File src: ", result.secure_url);
        //once the file is uploaded, we would like to delete it from our server.
        fs.unlinkSync(localFilePath);
        return result;

    } catch (error) { //if something wrong to upload in cloudinary,we will remove from our local storage(fs)
        // console.error("Cloudinary upload error:", error);
        fs.unlinkSync(localFilePath);
        return null;
    }
}


const deleteOnCloudinary= async (publicId)=>{
    try{
        if(!publicId){
            return null;
        }
        const result= await cloudinary.uploader.destroy(publicId);
        //console.log("File deleted from cloudinary, File src: ", result);
        return result;
    } catch (error) {
        // console.error("Cloudinary delete error:", error);
        return null;
    }
}

export { uploadOnCloudinary ,deleteOnCloudinary};

