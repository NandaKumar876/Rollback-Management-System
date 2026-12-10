const operations: Record<string,string[]> = {
 "/auth/register":["post"],"/auth/login":["post"],"/auth/logout":["post"],"/auth/me":["get","patch"],
 "/workspaces":["get","post"],"/workspaces/{id}":["patch"],"/workspaces/{id}/members":["get","post"],
 "/projects":["get","post"],"/environments":["get","post"],"/api-keys":["get","post"],"/api-keys/{id}/{action}":["post"],
 "/flags":["get","post"],"/flags/{id}":["get"],"/flags/{id}/history":["get"],"/flags/{id}/{action}":["post"],
 "/evaluate":["post"],"/policies":["get","post"],"/rollouts":["get","post"],"/rollouts/{id}":["get"],"/rollouts/{id}/{action}":["post"],
 "/metrics":["post","get"],"/incidents":["get"],"/incidents/{id}":["get"],"/incidents/{id}/{action}":["post"],"/audit":["get"],"/notifications":["get"],"/events":["get"]
};
const parameters=(path:string)=>Array.from(path.matchAll(/\{(\w+)\}/g),m=>({name:m[1],in:"path",required:true,schema:{type:"string"}}));
export const spec={openapi:"3.0.3",info:{title:"Rollback Management System",version:"0.1.0"},servers:[{url:"/api/v1"}],
 components:{securitySchemes:{session:{type:"apiKey",in:"cookie",name:"rms_session"},environmentKey:{type:"http",scheme:"bearer"}}},
 paths:Object.fromEntries(Object.entries(operations).map(([path,methods])=>[path,Object.fromEntries(methods.map(method=>[method,{
   tags:[path.split("/")[1]],parameters:parameters(path),security:path==="/evaluate"||(path==="/metrics"&&method==="post")?[{environmentKey:[]}]:path.startsWith("/auth/l")||path==="/auth/register"?[]:[{session:[]}],
   ...(method==="post"||method==="patch"?{requestBody:{content:{"application/json":{schema:{type:"object",additionalProperties:true}}}}}:{}),
   responses:{"2XX":{description:"Operation succeeded"},"4XX":{description:"Request rejected"}}
 }]))]))};
