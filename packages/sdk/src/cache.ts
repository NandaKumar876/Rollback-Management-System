export class Cache<T> {
  private entries=new Map<string,{expires:number;value:T}>();
  constructor(private readonly ttl:number,private readonly capacity:number) {}
  get(key:string){
    const record=this.entries.get(key);
    if(record && Date.now()<record.expires){
      this.entries.delete(key);
      this.entries.set(key,record);
      return record.value;
    }
    this.entries.delete(key);
    return undefined;
  }
  set(key:string,value:T,start:number) {
    const expires=start+Math.min(5000,Math.max(0,this.ttl));
    if(expires<=Date.now())return;
    this.entries.delete(key);
    if(this.entries.size>=Math.max(1,Math.min(4096,this.capacity)))this.entries.delete(this.entries.keys().next().value!);
    this.entries.set(key,{expires,value});
  }
  clear(){this.entries.clear();}
}
