import { z } from "zod";
export const id = z.string().min(1).max(100);
export const name = z.string().trim().min(1).max(100);
export const page = z.object({skip:z.coerce.number().int().min(0).default(0),take:z.coerce.number().int().min(1).max(200).default(50)});
export const role = z.enum(["Admin","Developer","Viewer"]);
export const flagKey = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
export const configuration = z.object({
  enabled:z.boolean(),exposure:z.number().min(0).max(100),seed:name,
  rules:z.array(z.object({field:z.string().regex(/^(userId|emailDomain|country|appVersion|attr\.[a-zA-Z0-9_-]{1,40})$/),value:z.string().min(1).max(200)})).max(32).default([])
});
export const context = z.object({userId:z.string().min(1).max(256),email:z.email().optional(),country:z.string().max(8).optional(),
  appVersion:z.string().max(80).optional(),attributes:z.record(z.string().max(64),z.string().max(200)).optional()});
