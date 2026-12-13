import { expect,it } from "vitest";
import { RMSClient } from "../../packages/sdk/src/index";
import { vi } from "vitest";
it("uses fallback while offline and releases timers",async()=>{
 const sdk=new RMSClient({baseUrl:"http://localhost",apiKey:"test",retries:0,fetch:async()=>{throw Error("offline");}});
 expect(await sdk.isEnabled("flag",{userId:"u"},true)).toBe(true);await sdk.shutdown();
});
it("caches decisions by context and refreshes on demand",async()=>{
 const fetcher=vi.fn(async()=>Response.json({environmentId:"env",projectId:"project",values:[{key:"a",enabled:true,version:1,rolloutId:null,cohort:"treatment"}]}));
 const sdk=new RMSClient({baseUrl:"http://localhost",apiKey:"test",fetch:fetcher});
 await sdk.isEnabled("a",{userId:"1"});await sdk.isEnabled("a",{userId:"1"});
 expect(fetcher).toHaveBeenCalledTimes(1);sdk.refresh();
 await sdk.isEnabled("a",{userId:"1"});expect(fetcher).toHaveBeenCalledTimes(2);await sdk.shutdown();
});

it("rejects invalid retry budgets during initialization",()=>{
 expect(()=>new RMSClient({baseUrl:"http://localhost",apiKey:"test",retries:NaN})).toThrow("retries");
});

it("retains a frequently used decision when the cache fills",async()=>{
 const {Cache}=await import("../../packages/sdk/src/cache");
 const cache=new Cache<number>(5000,2);
 const now=Date.now();
 cache.set("a",1,now);cache.set("b",2,now);cache.get("a");cache.set("c",3,now);
 expect(cache.get("b")).toBeUndefined();expect(cache.get("a")).toBe(1);
});

it("discards cache writes from evaluations started before refresh",async()=>{
 const fetcher=vi.fn(async()=>Response.json({environmentId:"env",projectId:"project",values:[]}));
 const sdk=new RMSClient({baseUrl:"http://localhost",apiKey:"test",fetch:fetcher});
 const pending=sdk.evaluateMany([],{userId:"u"});
 sdk.refresh();await pending;await sdk.evaluateMany([],{userId:"u"});
 expect(fetcher).toHaveBeenCalledTimes(2);await sdk.shutdown();
});

it("shares overlapping requests and isolates returned decisions",async()=>{
 const fetcher=vi.fn(async()=>Response.json({environmentId:"env",projectId:"project",values:[]}));
 const sdk=new RMSClient({baseUrl:"http://localhost",apiKey:"test",fetch:fetcher});
 const [first,second]=await Promise.all([sdk.evaluateMany([],{userId:"u"}),sdk.evaluateMany([],{userId:"u"})]);
 expect(fetcher).toHaveBeenCalledTimes(1);expect(first.values).not.toBe(second.values);await sdk.shutdown();
});

it("uses the caller fallback for responses missing telemetry metadata",async()=>{
 const sdk=new RMSClient({baseUrl:"http://localhost",apiKey:"test",fetch:async()=>Response.json({environmentId:"env",values:[{enabled:true,key:"a"}]})});
 expect(await sdk.isEnabled("a",{userId:"one"})).toBe(false);await sdk.shutdown();
});

it("drops invalid measurements before flushing",async()=>{
 const fetcher=vi.fn(async()=>Response.json({accepted:1}));
 const sdk=new RMSClient({baseUrl:"http://localhost",apiKey:"test",fetch:fetcher});
 const decision={key:"a",version:1,enabled:false,rolloutId:null,cohort:"control"} as const;
 const scope={environmentId:"env",projectId:"project"};
 expect(sdk.report(scope,decision,{success:true,latencyMs:NaN})).toBe(false);
 expect(sdk.report(scope,decision,{success:true,latencyMs:2})).toBe(true);
 await sdk.shutdown();expect(fetcher).toHaveBeenCalledTimes(1);
});

it("resolves evaluations under the configured proxy prefix",async()=>{
 const fetcher=vi.fn(async(_url:RequestInfo|URL)=>Response.json({projectId:"p",environmentId:"e",values:[]}));
 const sdk=new RMSClient({baseUrl:"https://example.test/rms",apiKey:"test",fetch:fetcher});
 await sdk.evaluateMany([],{userId:"u"});expect(String(fetcher.mock.calls[0][0])).toBe("https://example.test/rms/api/v1/evaluate");await sdk.shutdown();
});

it("delivers an event reported between consecutive flush calls",async()=>{
 const fetcher=vi.fn(async()=>Response.json({accepted:1}));
 const sdk=new RMSClient({baseUrl:"http://localhost",apiKey:"test",fetch:fetcher});
 const empty=sdk.flush();
 sdk.report({environmentId:"e",projectId:"p"},{key:"a",enabled:true,version:1,rolloutId:null,cohort:"treatment"},{success:true,latencyMs:1});
 await Promise.all([empty,sdk.flush()]);expect(fetcher).toHaveBeenCalledTimes(1);await sdk.shutdown();
});
