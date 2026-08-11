const {getLanguageById,submitBatch,submitToken} = require("../utils/problemUtility");
const Problem = require("../models/problem");
const createProblem=async (req,res)=>
{
    const {title,description,difficulty,tags,visibleTestCases,hiddenTestCases,startCode,problemCreator,referenceSolution}= req.body;
 
    try{
         
            
      for (const{language,code}of referenceSolution )
      {
        const languageId=getLanguageById(language);

        const submissions= visibleTestCases.map((testcase)=>(
        {
            source_code:code,
            language_id:languageId,
            stdin:testcase.input,
            expected_output:testcase.output
        }))

        const submitResult= await submitBatch(submissions);

        const resultToken=submitResult.map((value)=>value.token)

        const testResult=await submitToken(resultToken);

        for(const test of testResult){
        if(test.status_id!=3){
         return res.status(400).send("Error Occured");
        }
       }
      }
      
          const userProblem =  await Problem.create({
              ...req.body,
              problemCreator: req.result._id
            });
      
            res.status(201).send("Problem Saved Successfully");

    }
    catch(e)
    {
        console.log("error"+e);
    }
}

const  updateProblem=async (req,res)=>
{
    const {id}=req.params
    const {title,description,difficulty,tags,visibleTestCases,hiddenTestCases,startCode,problemCreator,referenceSolution}= req.body;

    try
    {
        const isProblemPresent=Problem.findById(id);

        if(!isProblemPresent)
        {
            return res.status(500).send("error occured")
        }
           
        
      for (const{language,code}of referenceSolution )
      {
        const languageId=getLanguageById(language);

        const submissions= visibleTestCases.map((testcase)=>(
        {
            source_code:code,
            language_id:languageId,
            stdin:testcase.input,
            expected_output:testcase.output
        }))

        const submitResult= await submitBatch(submissions);

        const resultToken=submitResult.map((value)=>value.token)

        const testResult=await submitToken(resultToken);

        for(const test of testResult){
        if(test.status_id!=3){
         return res.status(400).send("Error Occured");
        }
       }
      }


      const updateProblem= Problem.findByIdAndUpdate(id,{...req.body},{new:true})

      if (!updateProblem)
      {
        res.send("error occured")
      }
      
    }
    catch(err)
    {
        res.send("error"+err);
    }
      
}

const deleteProblem =async (req,res)=>
{
    const {id}=req.params
   try{
    const isProblemPresent=Problem.findById(id);

        if(!isProblemPresent)
        {
            return res.status(500).send("error occured")
        }

    const problemDeleted= Problem.findOneAndDelete(id)

    if(!problemDeleted)
    {
        return res.send ("promblem is not deletd try again")
    }
     res.send("problem is deleted succesfully")      
   } 
   catch(err)
   {
    res.send("error occured"+err)
   }
}

const getProblemById =async (req,res)=>
{
    const {id}=req.params
   try{
    const getProblem=Problem.findById(id);

        if(!getProblem)
        {
            return res.status(500).send("error occured")
        }
        res.send(getProblem);

    }
    catch(err)
    {
          res.send("error occured " +err)
    }
}
const getAllProblem =async (req,res)=>{

}
module.exports={createProblem,updateProblem,deleteProblem,getProblemById,getAllProblem}