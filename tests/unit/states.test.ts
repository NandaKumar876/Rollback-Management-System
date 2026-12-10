import { expect,it } from "vitest";
import { canTransition } from "../../packages/shared/src/states";
it("enforces stage and terminal transitions",()=>{
 expect(canTransition("DRAFT","RUNNING")).toBe(true);
 expect(canTransition("PAUSED","COMPLETED")).toBe(false);
 expect(canTransition("HEALTHY","COMPLETED")).toBe(true);
 for(const state of ["FAILED","COMPLETED","ROLLED_BACK","unknown"])expect(canTransition(state,"RUNNING")).toBe(false);
});
