/** The institutional site is not an identity provider. Only administrator-configured app destinations. */
export function appAccessLinks(base:string,paths:{login?:string;recovery?:string}={}):{login:string;recovery:string}|null{
  try{
    const url=new URL(base);
    const loopback=["localhost","127.0.0.1","[::1]"].includes(url.hostname);
    if(url.protocol!=="https:"&&!(url.protocol==="http:"&&loopback))return null;
    if(url.username||url.password||url.search||url.hash)return null;
    url.pathname=url.pathname.replace(/\/+$/,"")+"/";
    const route=(path:string)=>{
      // Paths are always relative to the configured base, never user-supplied redirect URLs.
      if(!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\/?$/.test(path))throw new Error("unsafe path");
      const target=new URL(path,url);
      if(target.origin!==url.origin||!target.pathname.startsWith(url.pathname))throw new Error("unsafe path");
      return target.href;
    };
    return {login:route(paths.login??"login"),recovery:route(paths.recovery??"forgot-password")};
  }catch{return null;}
}
export function configuredAppAccess(env:Record<string,string|undefined>,fallback:string){
  // A configured empty or invalid value fails closed; it never silently redirects to another server.
  return appAccessLinks(env.DRTASKS_APP_AUTH_URL??fallback,{login:env.DRTASKS_APP_LOGIN_PATH,recovery:env.DRTASKS_APP_RECOVERY_PATH});
}
