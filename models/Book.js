import mongoose from "mongoose";

const bookSchema = new mongoose.Schema({
    title : {type:String,required:true,trim:true},
    author:{type:String,required : true,},
    description : {type:String,required:true},
    price:{type:Number,required:true,min:0},
    category:{type:String,required:true,},
    image:{type:String,default:"",},
    imagePublicId:{type:String,default:""},
    stock:{type:Number,required:true,min:0},
    isbn:{type:String,unique:true,sparse : true},
    isActive:{type:Boolean,default:true},
  
    
},{timestamps:true});

const Book = mongoose.models.Book || mongoose.model("Book",bookSchema);
export default Book;