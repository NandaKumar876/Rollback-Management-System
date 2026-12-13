import type { ClientOptions } from "./types.js";
export class Transport {
  private readonly base:URL;
  constructor(private readonly options:ClientOptions) {
    this.base=new URL(options.baseUrl);
    if(!this.base.pathname.endsWith("/"))this.base.pathname+="/";
    if(!options.apiKey || !["http:","https:"].includes(this.base.protocol))throw Error("RMS requires an API key and HTTP base URL");
    if(this.base.protocol==="http:" && !["localhost","127.0.0.1","[::1]"].includes(this.base.hostname))throw Error("Use HTTPS for remote RMS connections");
  }
  async post<T>(path:string,body:unknown):Promise<T> {
    const retries=Math.min(3,Math.max(0,this.options.retries??1));
    for(let attempt=0;;attempt++) {
      let response:Response|undefined;
      try {
        response=await (this.options.fetch??fetch)(new URL("api/v1/"+path,this.base),{
          method:"POST",redirect:"error",headers:{Authorization:"Bearer "+this.options.apiKey,"Content-Type":"application/json"},
          body:JSON.stringify(body),signal:AbortSignal.timeout(Math.max(1,Math.min(30000,this.options.timeoutMs??2000)))
        });
        if(response.ok)return await response.json() as T;
        throw Error("RMS request failed ("+response.status+")");
      }catch(error){
        if(attempt>=retries || (response && response.status<500 && response.status!==429))throw error;
        await new Promise(resolve=>setTimeout(resolve,50*2**attempt));
      }
    }
  }
}
