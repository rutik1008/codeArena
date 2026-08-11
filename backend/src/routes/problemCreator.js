const express = require('express');

const problemRouter =  express.Router();
const adminMiddleware = require("../middleware/adminMiddleware")
const userMiddleware=require("../middleware/userMiddleware")
const {createProblem,updateProblem,deleteProblem,getProblemById,getAllProblem}=require(`../controllers/createProblem`)

// Create
problemRouter.post("/create",adminMiddleware ,createProblem);
problemRouter.patch("/:id",adminMiddleware, updateProblem);
problemRouter.delete("/:id",adminMiddleware,deleteProblem);


problemRouter.get("/:id",userMiddleware,getProblemById);
problemRouter.get("/",userMiddleware, getAllProblem);
problemRouter.get("/user", userMiddleware,solvedAllProblembyUser);

// fetch
// update
// delete 
