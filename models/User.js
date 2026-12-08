import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    name :{type:String,required:true,trim:true},
    email:{type:String,required:true,unique:true,lowercase:true,trim:true},
    password:{type:String,required:true,select:false},
    role:{type:String,enum:["user","admin"],default:"user"},
    cart:[
        {
            book : {
                type :mongoose.Schema.Types.ObjectId,
                ref:"Book",
                required : true,
            },
            quantity : {
                type : Number,
                defult : 1,
                min : 1,
            },

        },
    ],
},{timestamps:true});

const User = mongoose.models.User || mongoose.model("User",userSchema);
export default User;