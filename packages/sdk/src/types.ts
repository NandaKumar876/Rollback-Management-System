export interface EvaluationContext {userId:string;email?:string;country?:string;appVersion?:string;attributes?:Record<string,string>}
export interface Decision {key:string;enabled:boolean;version:number;rolloutId:string|null;cohort:"control"|"treatment"}
export interface Evaluation {environmentId:string;projectId:string;values:Decision[]}
export interface Measurement extends Decision {environmentId:string;projectId:string;success:boolean;latencyMs:number;category?:string;synthetic?:boolean;eventId:string;timestamp:string}
export interface ClientOptions {apiKey:string;baseUrl:string;cacheTtlMs?:number;maxCacheEntries?:number;timeoutMs?:number;retries?:number;flushIntervalMs?:number;fetch?:typeof fetch}
