import {BlockList,isIP} from "node:net";

// Addresses Cloudflare connects from (https://www.cloudflare.com/ips/). Only these may tell us who the visitor is.
const cloudflare=new BlockList();
for(const range of ["173.245.48.0/20","103.21.244.0/22","103.22.200.0/22","103.31.4.0/22","141.101.64.0/18","108.162.192.0/18","190.93.240.0/20","188.114.96.0/20","197.234.240.0/22","198.41.128.0/17","162.158.0.0/15","104.16.0.0/13","104.24.0.0/14","172.64.0.0/13","131.0.72.0/22"]){
  const [net,bits]=range.split("/");cloudflare.addSubnet(net,Number(bits),"ipv4");
}
for(const range of ["2400:cb00::/32","2606:4700::/32","2803:f800::/32","2405:b500::/32","2405:8100::/32","2a06:98c0::/29","2c0f:f248::/32"]){
  const [net,bits]=range.split("/");cloudflare.addSubnet(net,Number(bits),"ipv6");
}

/** nginx appends the address that connected to it at the end of X-Forwarded-For; earlier entries can be forged.
 * Behind Cloudflare that address is Cloudflare's and is shared by many visitors, so the visitor comes from CF-Connecting-IP. */
export function clientIp(headers:Headers):string{
  const peer=(headers.get("x-forwarded-for")??"").split(",").at(-1)?.trim()??"";
  const family=isIP(peer);
  if(!family)return headers.get("x-real-ip")?.trim()||"local";
  const visitor=headers.get("cf-connecting-ip")?.trim()??"";
  return isIP(visitor)&&cloudflare.check(peer,family===6?"ipv6":"ipv4")?visitor:peer;
}
