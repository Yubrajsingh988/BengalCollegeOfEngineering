// backend/src/modules/analytics/validators/analytics.validators.js
const Joi=require("joi");
const ApiError = require("../../../shared/errors/ApiError");

const trendsQuerySchema=Joi.object({
days:Joi.number().integer().min(1).max(90).default(30),
module:Joi.string().trim().lowercase().max(30).optional()
});

const validateTrendsQuery=(req,res,next)=>{
const{error,value}=trendsQuerySchema.validate(req.query,{abortEarly:false,stripUnknown:true});
if(error)return next(ApiError.badRequest(error.details.map(d=>d.message).join(", ")));
req.query=value;
next();
};

module.exports={validateTrendsQuery};
