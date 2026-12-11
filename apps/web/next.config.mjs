const api=process.env.API_BASE_URL??"http://127.0.0.1:4000";
export default {poweredByHeader:false,agentRules:false,experimental:{agentUpgrade:false},async rewrites(){return [
 {source:"/api/v1/:path*",destination:api+"/api/v1/:path*"},
 {source:"/openapi.json",destination:api+"/openapi.json"},{source:"/docs/:path*",destination:api+"/docs/:path*"}
];}};
