import { expect,it } from "vitest";
import { bucket } from "../../packages/shared/src/bucket";
import { evaluate } from "../../packages/shared/src/evaluate";
const cfg={enabled:true,seed:"initial",rules:[],exposure:10};
it("separates tuple boundaries and environment seeds",()=>{
 expect(bucket("a","bc","d","e")).not.toBe(bucket("ab","c","d","e"));
 expect(bucket("a","b","c","d")).toBe(bucket("a","b","c","d"));
 expect(bucket("a","b","c","d")).not.toBe(bucket("a","x","c","d"));
});
it("keeps all previous treatment users when exposure expands",()=>{
 const users=Array.from({length:1000},(_,i)=>({userId:String(i)}));
 const first=users.filter(u=>evaluate("flag","prod",cfg,u));
 expect(first.length).toBeGreaterThan(50);
 expect(first.every(u=>evaluate("flag","prod",{...cfg,exposure:25},u))).toBe(true);
 expect(users.every(u=>evaluate("flag","prod",{...cfg,exposure:100},u))).toBe(true);
 expect(users.some(u=>evaluate("flag","prod",{...cfg,exposure:0},u))).toBe(false);
});
