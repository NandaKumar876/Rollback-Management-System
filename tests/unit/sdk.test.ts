import { expect,it } from "vitest";
import { RMSClient } from "../../packages/sdk/src/index";
import { vi } from "vitest";
it("uses fallback while offline and releases timers",async()=>{
 const sdk=new RMSClient({baseUrl:"http://localhost",apiKey:"test",retries:0,fetch:async()=>{throw Error("offline");}});
 expect(await sdk.isEnabled("flag",{userId:"u"},true)).toBe(true);await sdk.shutdown();
});
it("caches decisions by context and refreshes on demand",async()=>{
 const fetcher=vi.fn(async()=>Response.json({environmentId:"env",projectId:"project",values:[{key:"a",enabled:true}]}));
 const sdk=new RMSClient({baseUrl:"http://localhost",apiKey:"test",fetch:fetcher});
 await sdk.isEnabled("a",{userId:"1"});await sdk.isEnabled("a",{userId:"1"});
 expect(fetcher).toHaveBeenCalledTimes(1);sdk.refresh();
 await sdk.isEnabled("a",{userId:"1"});expect(fetcher).toHaveBeenCalledTimes(2);await sdk.shutdown();
});

it("rejects invalid retry budgets during initialization",()=>{
 expect(()=>new RMSClient({baseUrl:"http://localhost",apiKey:"test",retries:NaN})).toThrow("retries");
});
