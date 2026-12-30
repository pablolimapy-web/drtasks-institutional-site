// Compatibility endpoints do not read request bodies, configuration, or contact data.
export function retiredIntakeResponse(){
  return Response.json({accepted:false,error:"Use os canais de contato do site."},{
    status:410,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"},
  });
}
