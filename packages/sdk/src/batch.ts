import type { Measurement } from "./types.js";
import type { Transport } from "./transport.js";
export class Batch {
  private items:Measurement[]=[];
  private pending?:Promise<void>;
  private timer:ReturnType<typeof setInterval>;
  private closed=false;
  constructor(private readonly transport:Transport,interval:number) {
    this.timer=setInterval(()=>{void this.flush().catch(()=>{});},Math.max(100,Math.min(60000,interval)));
    this.timer.unref?.();
  }
  add(event:Measurement) {
    if(this.closed || this.items.length>=1000)return false;
    this.items.push(event);
    if(this.items.length>=100)void this.flush().catch(()=>{});
    return true;
  }
  flush():Promise<void> {
    if(this.pending)return this.pending.then(()=>this.flush());
    if(!this.items.length)return Promise.resolve();
    this.pending=this.drain().finally(()=>{this.pending=undefined;});
    return this.pending;
  }
  private async drain(){
    while(this.items.length){
      const batch=this.items.slice(0,100);
      await this.transport.post("metrics",{events:batch});
      this.items.splice(0,batch.length);
    }
  }
  async close(){this.closed=true;clearInterval(this.timer);await this.flush();}
}
