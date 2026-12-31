// Visual/keyboard checks on a LOCAL production build only.
// Optional dependency: npm install --no-save --package-lock=false playwright
// Then: npx playwright install chromium
import { mkdir, writeFile } from "node:fs/promises";
import { pages } from "./site19-inventory.mjs";
const args=process.argv.slice(2);
if(args.includes("--help")){
  console.log("node scripts/site20-browser.mjs http://127.0.0.1:3099 [--all] [--screenshots]");
  process.exit(0);
}
const base=new URL(args.find(a=>!a.startsWith("--"))??"http://127.0.0.1:3099");
if(base.protocol!=="http:"||!["127.0.0.1","localhost","[::1]"].includes(base.hostname)||base.username||base.password||base.pathname!=="/"||base.search||base.hash){
  console.error("Use apenas um servidor HTTP local.");process.exit(2);
}
const all=args.includes("--all"),screenshots=args.includes("--screenshots");
let chromium;
try { ({chromium}=await import("playwright")); }
catch { console.error("Instale o Playwright: npm install --no-save --package-lock=false playwright; npx playwright install chromium");process.exit(2); }
const sample=["/","/demo","/contato","/cookies","/login","/checkout","/planos","/podcast","/blog","/blog/softwares-para-construtoras","/materiais-gratuitos","/materiais-gratuitos/orcamento-de-obra","/funcionalidades/agenda","/funcionalidades/fluxo-de-caixa","/segmentos/construtoras","/produto/projetos-e-tarefas","/produto/financeiro","/produto/fluxos","/sobre","/ia","/carreiras","/parceiros"];
const widths=[320,390,768,1280,1440];
const report={mode:all?"todas as rotas em 320/1440 + amostras nas demais larguras":"amostras em 5 larguras",base:base.origin,total:0,passed:0,failed:0,failures:[]};
const output="site20-browser-results";
const assert=(ok,message)=>{if(!ok)throw new Error(message);};
const browser=await chromium.launch({headless:true});
try{
  const context=await browser.newContext({reducedMotion:"reduce",viewport:{width:1440,height:900},serviceWorkers:"block"});
  // No third-party requests, no form submissions, Vapi or checkout connections.
  await context.route("**/*",route=>{
    const req=route.request(),url=new URL(req.url());
    return url.origin===base.origin&&["GET","HEAD"].includes(req.method())&&!url.pathname.startsWith("/api/")
      ?route.continue():route.abort();
  });
  const page=await context.newPage();
  let pageErrors=[];
  page.on("pageerror",err=>pageErrors.push(String(err.message)));
  async function visit(path,width=1440,height=900){
    pageErrors=[];
    await page.setViewportSize({width,height});
    const response=await page.goto(new URL(path,base).href,{waitUntil:"domcontentloaded",timeout:30000});
    assert(response?.ok(),`HTTP ${response?.status()} em ${path}`);
    await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,2000))]));
    await page.waitForTimeout(200);
  }
  // On a slow connection the HTML arrives long before the page reacts to clicks.
  const active=async()=>{await page.waitForLoadState("load");await page.waitForTimeout(800);};
  async function check(label,fn){
    report.total++;pageErrors=[];
    try{await fn();assert(pageErrors.length===0,"Erros JS: "+pageErrors.join(" | "));report.passed++;console.log("PASS",label);}
    catch(error){
      report.failed++;const failure={check:label,error:String(error.message??error)};report.failures.push(failure);
      console.error("FAIL",label,failure.error);
      if(screenshots){await mkdir(output,{recursive:true});await page.screenshot({path:`${output}/failure-${report.failed}.png`,fullPage:false}).catch(()=>{});}
    }
  }
  for(const width of widths){
    const paths=all&&[320,1440].includes(width)?pages:sample;
    for(const path of paths)await check(`layout ${width}px ${path}`,async()=>{
      await visit(path,width,width<=390?740:900);
      const metrics=await page.evaluate(()=>{
        const w=document.documentElement.clientWidth;
        const overflow=Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-w;
        const offenders=Array.from(document.querySelectorAll("main *, header *, footer *")).filter(el=>{
          const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>w+3&&getComputedStyle(el).position!=="fixed";
        }).slice(0,8).map(el=>`${el.tagName}.${typeof el.className==="string"?el.className.slice(0,90):""}`);
        const header=document.querySelector(".v82-header"),h1=document.querySelector("main h1");
        const headerOverlap=header&&h1&&getComputedStyle(header).position==="fixed"&&h1.getBoundingClientRect().top+2<header.getBoundingClientRect().bottom&&h1.getBoundingClientRect().bottom>0;
        return {overflow,offenders,headerOverlap,main:document.querySelectorAll("main#v82-main").length,h1:document.querySelectorAll("main h1").length,
          heading:document.querySelector("main h1")?.textContent?.trim(),skip:document.querySelector('a[href="#v82-main"]')!==null};
      });
      assert(metrics.main===1&&metrics.skip&&metrics.h1>=1&&metrics.heading,"Marco principal ou título ausente.");
      assert(!metrics.headerOverlap,"Título encoberto pelo cabeçalho fixo.");
      assert(metrics.overflow<=2,`Overflow horizontal de ${metrics.overflow}px. Possíveis elementos: ${metrics.offenders.join(", ")}`);
    });
  }
  await check("desktop: skip, megamenu, Tab e Escape",async()=>{
    await visit("/");
    await page.keyboard.press("Tab");
    assert(await page.evaluate(()=>document.activeElement?.matches(".site20-skip")),"Skip link não foi a primeira parada.");
    await page.keyboard.press("Enter");
    await page.waitForFunction(()=>document.activeElement?.id==="v82-main");
    const trigger=page.locator('[data-v82-trigger="func"]');
    await trigger.focus();await page.keyboard.press("Enter");
    await page.waitForFunction(()=>document.querySelector('[data-v82-trigger="func"]')?.getAttribute("aria-expanded")==="true");
    await page.keyboard.press("Tab");
    assert(await page.evaluate(()=>document.activeElement?.closest("#v82-menu-func")!==null),"Tab não entrou no painel aberto.");
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>document.activeElement?.matches('[data-v82-trigger="func"]')&&document.querySelector("#v82-menu-func")?.hasAttribute("hidden"));
    // Click after hover should pin the already-open disclosure, not inadvertently close it.
    await trigger.hover();await trigger.click();
    assert(await trigger.getAttribute("aria-expanded")==="true","Clique após hover fechou a navegação.");
    await page.keyboard.press("Escape");
  });
  await check("mobile: menu, isolamento, ciclo de foco, contato e retorno",async()=>{
    await visit("/",390,740);
    const trigger=page.locator(".v82-burger");
    await active();
    await trigger.click();
    const drawer=page.locator("#v82-drawer");await drawer.waitFor({state:"visible"});
    await page.waitForFunction(()=>document.querySelector("main")?.closest("[inert]")!==null&&document.activeElement?.matches("#v82-drawer summary"));
    assert(await drawer.getByRole("link",{name:/contato|WhatsApp/i}).count()>0,"Contato ausente na navegação móvel.");
    await drawer.locator(".v82-cta").focus();await page.keyboard.press("Tab");
    assert(await page.evaluate(()=>document.activeElement?.matches(".v82-brand")),"Tab não voltou ao início do menu.");
    await page.keyboard.press("Shift+Tab");
    assert(await page.evaluate(()=>document.activeElement?.matches("#v82-drawer .v82-cta")),"Shift+Tab não retornou ao final do menu.");
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>document.activeElement?.matches(".v82-burger")&&document.querySelector("#v82-drawer")?.hasAttribute("hidden")&&!document.querySelector("main")?.closest("[inert]")&&document.body.style.overflow!=="hidden");
  });
  await check("mobile: preferências não cobrem o lançador EVA",async()=>{
    await visit("/",390,740);
    const notice=page.locator(".s19-cookie-notice"),launcher=page.locator("[data-site20-eva-floating] button[aria-haspopup=dialog]");
    await notice.waitFor({state:"visible"});
    // On phones the launcher only enters after the first scroll.
    await page.evaluate(()=>window.scrollTo(0,900));
    await page.waitForFunction(()=>{const e=document.querySelector("[data-site20-eva-floating] button[aria-haspopup=dialog]"),c=e&&getComputedStyle(e);return c&&c.visibility==="visible"&&c.opacity==="1";});
    const a=await notice.boundingBox(),b=await launcher.boundingBox();
    assert(a&&b&&(a.y+a.height<=b.y+1||b.y+b.height<=a.y+1||a.x+a.width<=b.x+1),"Aviso sobreposto ao lançador.");
    await notice.getByRole("button",{name:"Só o essencial"}).click();await notice.waitFor({state:"hidden"});
    await page.reload({waitUntil:"domcontentloaded"});
    await page.waitForTimeout(300);assert(await notice.count()===0,"Aviso não respeitou preferência armazenada.");
  });
  await check("mobile paisagem: aviso e controles cabem na janela",async()=>{
    await visit("/cookies",640,360);
    const notice=page.locator(".s19-cookie-notice");
    await active();
    await page.getByRole("button",{name:"Exibir aviso novamente"}).click();
    await notice.waitFor({state:"visible"});
    const box=await notice.boundingBox();assert(box&&box.y>=0&&box.y+box.height<=360,"Aviso fora da janela.");
    const action=notice.getByRole("button",{name:"Só o essencial"});
    await action.scrollIntoViewIfNeeded();await action.click();await notice.waitFor({state:"hidden"});
  });
  await check("EVA: popup, conversa por texto, Escape e retorno do foco sem contato real",async()=>{
    await visit("/",390,740);
    await page.evaluate(()=>window.scrollTo(0,900));
    const launch=page.locator("[data-site20-eva-floating] button[aria-haspopup=dialog]");
    await launch.click();
    const popup=page.locator("[data-site20-eva-mini]");await popup.waitFor({state:"visible"});
    await page.waitForFunction(()=>Boolean(document.activeElement?.closest("[data-site20-eva-mini]")));
    await page.waitForFunction(()=>document.querySelector("[data-site20-eva-floating]")?.getAttribute("data-state")==="live");
    assert(await popup.locator(".eva-end").isVisible(),"Encerrar ausente.");
    const box=await popup.boundingBox();assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=390&&box.y+box.height<=740,"Popup fora da tela.");
    await page.keyboard.press("Escape");
    await popup.waitFor({state:"hidden"});
    await page.waitForFunction(()=>document.activeElement?.matches("[data-site20-eva-floating] button[aria-haspopup=dialog]")&&document.body.style.overflow!=="hidden");
  });
  await check("podcast: diálogo sem reprodução, Escape e retorno",async()=>{
    await visit("/podcast",390,740);
    const trigger=page.locator(".p18-thumb").first();await trigger.click();
    const modal=page.locator("dialog.p18-dialog");await modal.waitFor({state:"visible"});
    assert(await modal.locator("audio[controls]").count()===1,"Player nativo ausente.");
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>!document.querySelector("dialog.p18-dialog")?.hasAttribute("open")&&document.activeElement?.matches(".p18-thumb")&&document.body.style.overflow!=="hidden");
  });
  await check("narração: botão de parar, transcrição e Escape",async()=>{
    await visit("/",1440,900);
    const trigger=page.locator(".site13-summary-trigger"),toggle=page.locator(".site13-transcript-toggle"),panel=page.locator(".site13-summary-transcript");
    await active();
    await trigger.click();
    await page.waitForFunction(()=>document.querySelector(".site13-summary-trigger")?.getAttribute("aria-pressed")==="true");
    assert(await panel.isHidden(),"A transcrição só abre pelo Aa.");
    await toggle.click();await panel.waitFor({state:"visible"});
    await page.keyboard.press("Escape");await panel.waitFor({state:"hidden"});
    assert(await toggle.evaluate(el=>document.activeElement===el),"O foco não voltou ao Aa.");
    await trigger.click();
    await page.waitForFunction(()=>document.querySelector(".site13-summary-trigger")?.getAttribute("aria-pressed")==="false"&&document.querySelector("audio[data-site13-audio=summary]")?.paused);
  });
  // Progressive enhancement: the contact route must remain legible without hydration.
  const noJs=await browser.newContext({javaScriptEnabled:false,reducedMotion:"no-preference",viewport:{width:390,height:740},serviceWorkers:"block"});
  await noJs.route("**/*",route=>new URL(route.request().url()).origin===base.origin&&["GET","HEAD"].includes(route.request().method())?route.continue():route.abort());
  await check("contato sem JavaScript: conteúdo visível",async()=>{
    const p=await noJs.newPage();
    try{
      await p.goto(new URL("/contato",base).href,{waitUntil:"domcontentloaded"});
      const opacity=await p.locator("[data-site-reveal]").first().evaluate(el=>Number(getComputedStyle(el).opacity));
      assert(opacity>.9,"Conteúdo oculto na ausência de JavaScript.");
    }finally{await p.close();}
  });
  await noJs.close();
  await context.close();
}finally{
  await browser.close();
  await mkdir(output,{recursive:true});
  await writeFile(`${output}/report.json`,JSON.stringify(report,null,2)+"\n");
  console.log(JSON.stringify(report,null,2));
}
if(report.failed)process.exitCode=1;
