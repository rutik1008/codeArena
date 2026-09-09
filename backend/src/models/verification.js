const mongoose = require('mongoose');
const {Schema} = mongoose;

// A single question-answer pair generated from the student's own repository
// code, plus the evaluation outcome. This is the core data structure behind
// the AI Code Verification feature.
const qaSchema = new Schema({
    question:{
        type:String,
        required:true
    },
    codeSnippet:{
        type:String,
        required:true
    },
    filePath:{
        type:String,
        required:true
    },
    studentAnswer:{
        type:String
    },
    codeUnderstandingScore:{
        type:Number,
        min:0,
        max:100
    },
    fundamentalsScore:{
        type:Number,
        min:0,
        max:100
    }
},{_id:false});

const verificationSchema = new Schema({
    userId:{
        type:Schema.Types.ObjectId,
        ref:'user',
        required:true
    },
    repoFullName:{
        type:String,
        required:true
    },
    repoUrl:{
        type:String,
        required:true
    },
    status:{
        type:String,
        enum:['pending','awaiting_answers','evaluated'],
        default:'pending'
    },
    qaPairs:[qaSchema],
    overallConfidence:{
        type:Number,
        min:0,
        max:100
    },
    generatedAt:{
        type:Date
    },
    evaluatedAt:{
        type:Date
    }
},{timestamps:true});

const Verification = mongoose.model('verification', verificationSchema);

module.exports = Verification;
