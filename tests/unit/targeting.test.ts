import { expect,it } from "vitest";
import { matches } from "../../packages/shared/src/targeting";
const ctx={userId:"u",email:"u@EXAMPLE.org",country:"in",appVersion:"2",attributes:{tier:"pro"}};
it("matches all supplied rules and rejects missing attributes",()=>{
 expect(matches(ctx,[{field:"userId",value:"u"},{field:"emailDomain",value:"example.org"},{field:"country",value:"IN"},{field:"appVersion",value:"2"},{field:"attr.tier",value:"pro"}])).toBe(true);
 expect(matches(ctx,[{field:"attr.toString",value:"anything"}])).toBe(false);
 expect(matches(ctx,[{field:"emailDomain",value:"org"}])).toBe(false);
 expect(matches({userId:"x"},[{field:"emailDomain",value:"x"}])).toBe(false);
});
