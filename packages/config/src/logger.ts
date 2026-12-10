import pino from "pino";
export const log = pino({level:process.env.LOG_LEVEL ?? "info",redact:{
  paths:["password","passwordHash","apiKey","token","digest","headers.authorization","headers.cookie"],
  censor:"[REDACTED]"
}});
