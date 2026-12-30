#!/usr/bin/env python3
"""Build repository-owned editorial content from the supplied SITE12 ZIP. Never execute reference JS."""
import base64, csv, gzip, html, io, json, re, sys, zipfile
from pathlib import Path
from urllib.parse import urlsplit
from lxml import html as dom

root = Path(__file__).resolve().parent.parent
out = root / "src/lib/site17"
downloads = root / "public/site17/downloads"
out.mkdir(parents=True, exist_ok=True)
downloads.mkdir(parents=True, exist_ok=True)
catalog = json.loads((root/"src/lib/site12/editorial.json").read_text())
refs = json.loads((root/"src/lib/site12/reference.json").read_text())["pages"]
assets = json.loads((root/"scripts/site12-assets.json").read_text())["assets"]
routes = {r["reference"]: r["route"] for r in refs if r["state"] == "existing" or r["category"] == "article" or r["reference"] in ("blog.html", "materiais-gratuitos.html")}
routes.update({"index.html":"/", "index.html#demo":"/demo", "contratar.html":"/checkout"})
material_routes={m["slug"]+".html":m["route"] for m in catalog["materials"]}
tags=set("section article div p h1 h2 h3 h4 h5 h6 ul ol li dl dt dd b strong em i span small a aside nav figure figcaption video img details summary table thead tbody tfoot tr th td blockquote code pre br hr svg g defs pattern line rect circle polygon polyline text title".split())
attrs=set("class id title role scope colspan rowspan tabindex aria-label aria-labelledby aria-describedby aria-hidden aria-live width height viewbox preserveaspectratio x y x1 y1 x2 y2 cx cy r rx ry points fill stroke stroke-width text-anchor transform patternunits patterntransform pathlength alt loading decoding".split())
def text(el): return " ".join(el.text_content().split())
def media(name):
    name = name.removeprefix("../")
    return "/"+assets[name]["target"] if name in assets else None
def link(value, material=False):
    if value.startswith("#") and re.fullmatch(r"#[\w-]+",value): return value
    if value in routes: return routes[value]
    if value in routes.values() or value in material_routes.values() or value in ("/contato","/demo"):return value
    parts = urlsplit(value)
    if parts.hostname == "wa.me" and not parts.path.strip("/"): return "/contato"
    if parts.scheme in ("http","https") and parts.netloc and not parts.username: return value
    if parts.scheme or parts.netloc or parts.query: return None
    name=parts.path
    if material and not name.startswith("../") and name in material_routes: dest=material_routes[name]
    else: dest=routes.get(name.removeprefix("../"))
    return dest+("#"+parts.fragment if re.fullmatch(r"[\w-]+",parts.fragment or "") else "") if dest else None

def clean(el, material=False):
    for node in list(el.iterdescendants()):
        if not isinstance(node.tag,str):
            if node.getparent() is not None: node.getparent().remove(node)
            continue
        if node.getparent() is None: continue
        if node.tag not in tags or any(k in (node.get("class") or "").split() for k in ("bp-w","hs-snd","ct-std","eva","mc-pg","mc-pg2")):
            node.drop_tree()
            continue
        original=dict(node.attrib); node.attrib.clear()
        for k,v in original.items():
            if k in attrs and not (k in ("fill","stroke") and "url(" in v.lower()):
                node.set(k,v)
        if node.tag=="a":
            href=link(original.get("href",""),material)
            if href:
                node.set("href",href)
                if href=="/contato" and original.get("href","").startswith("https://wa.me/?"):
                    node.text="Avise nossa equipe"
                if href.startswith(("https://","http://")): node.set("rel","noopener noreferrer")
        if node.tag=="img":
            src=media(original.get("src",""))
            if src: node.set("src",src);node.set("loading","lazy");node.set("alt",original.get("alt",""))
            else: node.drop_tree()
        if node.tag=="video":
            src=media(original.get("data-v","") or original.get("src",""))
            poster=media(original.get("poster",""))
            if src:
                node.set("src",src);node.set("controls","controls");node.set("preload","none");node.set("playsinline","playsinline")
                if poster: node.set("poster",poster)
            else:node.drop_tree()
    return "".join(dom.tostring(child,encoding="unicode",method="html") for child in el)
def serialize(obj,name): (out/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n")
def standalone(title,body):
    return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+html.escape(title)+'</title><style>body{font:16px/1.55 system-ui,sans-serif;color:#0b1f3a;max-width:850px;margin:40px auto;padding:0 22px}h1{font-size:32px}h2{margin-top:28px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #dce2ea;padding:8px;text-align:left}li{margin:8px 0}small{color:#53657c}@media print{body{margin:0}h2{break-after:avoid}tr{break-inside:avoid}}</style><h1>'+html.escape(title)+'</h1><p><small>Dr. Tasks · Material de apoio, edição inicial derivada da referência. Exemplos fictícios; adapte à sua operação. Imprima ou salve em PDF pelo navegador.</small></p>'+body+'</html>'

with zipfile.ZipFile(sys.argv[1]) as z:
    articles={}
    for a in catalog["articles"]:
        tree=dom.fromstring(z.read(a["reference"]))
        main=tree.xpath("//main")[0]
        title=text(main.xpath(".//h1")[0])
        cfg=main.xpath('.//script[@id="bc-cfg"]')
        comparison=json.loads(cfg[0].text) if cfg else None
        if comparison:
            form=main.xpath('.//form[@id="bc-form"]')[0]
            comparison["users"]=int(form.xpath('.//input[@name="u"]')[0].get("value"))
            comparison["hasObras"]=bool(form.xpath('.//input[@name="o"]'))
            comparison["obras"]=int(form.xpath('.//input[@name="o"]')[0].get("value")) if comparison["hasObras"] else 1
            comparison["checked"]=[e.get("name") for e in form.xpath('.//input[@type="checkbox"][@checked]')]
        for n in main.xpath('.//*[@id="versao-academica" or @id="bdiCalc"]'):
            if n.get("id")=="bdiCalc":
                repl=dom.fragment_fromstring('<p class="site17-inline"><a href="/materiais-gratuitos/calculadora-bdi">Usar a calculadora de BDI da Central de Inteligência →</a></p>')
            else:
                repl=dom.fragment_fromstring('<section id="versao-academica"><h2>Versão acadêmica</h2><p>Consulte a equipe sobre a disponibilidade para estudantes e professores. Nenhum cadastro é necessário para ler este guia.</p><a href="/contato">Falar com a equipe</a></section>')
            n.getparent().replace(n,repl)
        pieces=[]
        for section in list(main):
            if not isinstance(section.tag,str) or section.tag=="script":continue
            if section.get("id")=="conta" and comparison:
                pieces.append({"kind":"comparison"});continue
            # Wrap each full section to sanitize without stripping its class or id.
            wrapper=dom.Element("div");wrapper.append(section)
            # Existing safe Next paths generated by importer need allowance.
            pieces.append({"kind":"html","html":clean(wrapper)})
        articles[a["slug"]]={"title":title,"pieces":pieces,"comparison":comparison}
    raw=z.read("materiais-gratuitos.html").decode()
    central=json.loads(gzip.decompress(base64.b64decode(re.search(r'const PAGES_GZIP="([^"]+)"',raw).group(1))))
    if len(central)!=41:raise ValueError("unexpected central page count")
    materials={}
    tools={}
    for m in catalog["materials"]:
        slug=m["slug"];tree=dom.fromstring(central[slug+".html"]);main=tree.xpath("//main")[0]
        hero=main.xpath('./section[1]')[0]
        desc=text(hero.xpath('.//p[contains(concat(" ",normalize-space(@class)," ")," lead ")]')[0]) if hero.xpath('.//p[contains(concat(" ",normalize-space(@class)," ")," lead ")]') else text(hero.xpath('.//p')[1])
        tool=m["format"] in ("calculadora","diagnostico")
        sections=[]
        preview=main.xpath('.//*[@id="previa"]')
        preview_table=[]
        if preview:
            tables=preview[0].xpath(".//table")
            if tables:
                preview_table=[[text(cell) for cell in r.xpath("./th|./td")] for r in tables[0].xpath(".//tr")]
        members=[]
        if m["format"]=="kit":
            members=[x.get("href").replace(".html","") for x in main.xpath('.//*[@id="itens"]//a[@href]') if x.get("href") in material_routes]
        if tool:
            sec=main.xpath('./section[contains(@class,"tl-sec")]')[0]
            if m["format"]=="diagnostico":
                questions=[]
                for q in sec.xpath('.//*[contains(concat(" ",normalize-space(@class)," ")," qz-q ")]'):
                    questions.append({"area":q.get("data-area"),"label":text(q.xpath("./p")[0]),"options":[{"value":i.get("value"),"label":text(i.getparent())} for i in q.xpath('.//input[@type="radio"]')]})
                source=next(s.text for s in tree.xpath("//script") if s.text and "var AREAS=" in s.text)
                ar=json.loads(re.search(r"var AREAS=(\{.*?\});\s*var ",source,re.S).group(1)) if re.search(r"var AREAS=(\{.*?\});\s*var ",source,re.S) else json.loads(source.split("var AREAS=",1)[1].split(";\n",1)[0])
                tools[slug]={"questions":questions,"areas":[{"id":x["id"],"name":x["nome"],"recommendation":x["rec"],"materials":[v[0] for v in x["mat"]]} for x in ar[slug]]}
            else:
                fields=[]
                for i in sec.xpath(".//input|.//select|.//textarea"):
                    name=i.get("name"); kind=i.get("type") or i.tag
                    if not name:continue
                    label=i.get("aria-label") or (text(i.getparent().getparent().xpath("./span")[0]) if i.getparent().getparent().xpath("./span") else text(i.getparent()))
                    if i.tag=="select":label="Critério de rateio"
                    units=i.getparent().xpath("./i")
                    if units and text(units[0]):label += " ("+text(units[0])+")"
                    if i.tag=="textarea":label="Itens (nome;valor por linha)"
                    if kind=="checkbox":label=text(i.getparent())
                    value=i.get("value","") if i.tag=="input" else (i.text or "") if i.tag=="textarea" else i.xpath("./option")[0].get("value")
                    fields.append({"name":name,"label":label or name,"kind":"checkbox" if kind=="checkbox" else "select" if i.tag=="select" else "textarea" if i.tag=="textarea" else "number" if i.get("inputmode")=="decimal" else "text","value":("true" if i.get("checked") is not None else "false") if kind=="checkbox" else value,"options":[{"value":v.get("value"),"label":text(v)} for v in i.xpath("./option")]})
                tools[slug]={"fields":fields}
        # Preserve educational text and previews; rebuild product CTA, related items and contact in React.
        for sec in list(main)[1:]:
            cls=sec.get("class","")
            if "tl-sec" in cls or sec.get("id")=="itens":continue
            if sec.xpath('.//*[contains(@class,"md-related") or contains(@class,"kt-l")]'):continue
            heads=" ".join(text(x) for x in sec.xpath(".//h2"))
            if "Materiais relacionados" in heads or "Outros kits" in heads or "Combina com" in heads or "Veja esse controle" in heads or not heads:continue
            for details in sec.xpath(".//details"):
                if re.search(r"cadastr|e-mail|email|receb|baixar|PDF|Excel|Word|gratuit|imprim|preench|editáv|editavel|fórmula|formula",text(details),re.I):details.drop_tree()
            for b in sec.xpath(".//button|.//form"):b.drop_tree()
            wrapper=dom.Element("div");wrapper.append(sec); sections.append(clean(wrapper,True).replace("O que você encontra","Conteúdo previsto na referência").replace("A aba limpa vem sem valores, com as mesmas fórmulas.","O CSV inicial tem os cabeçalhos e linhas em branco, sem fórmulas.").replace("pode ser usado em Word ou impresso","pode ser usado como referência ou impresso"))
        filename=None
        if not tool and m["format"]!="kit":
            if m["format"]=="planilha":
                filename=slug+".csv"
                # Blank, editable input template; the supplied preview is not the missing original workbook.
                if not preview_table:raise ValueError("No preview table: "+slug)
                with (downloads/filename).open("w",encoding="utf-8-sig",newline="") as f:
                    writer=csv.writer(f,delimiter=";",lineterminator="\n")
                    headers=preview_table[0]
                    if slug=="controle-licitacoes":
                        headers=["Edital","Órgão","Objeto","Abertura","Valor orçado","Valor proposto","Situação","Resultado","Motivo","Próxima ação"]
                    writer.writerow([re.sub(r"^[=+@-]","",x) for x in headers])
                    if slug=="calculadora-bdi-planilha":
                        writer.writerows([[label,""] for label in ["AC","Seguro","Garantia","Riscos","Despesas financeiras","Lucro","PIS","COFINS","ISS","CPRB"]])
                    else:
                        writer.writerows([[""]*len(headers) for _ in range(10)])
            else:
                filename=slug+".html"
                (downloads/filename).write_text(standalone(m["title"],''.join(sections).replace('href=\"/','href=\"https://drtasks.com.br/')),encoding="utf-8")
        materials[slug]={"description":desc,"sections":sections,"members":members,"download":filename}
    for m in catalog["materials"]:
        slug=m["slug"];data=materials[slug]
        if m["format"]!="kit":continue
        filename=slug+".zip"
        with zipfile.ZipFile(downloads/filename,"w",zipfile.ZIP_DEFLATED) as kit:
            for member in data["members"]:
                name=materials[member]["download"]
                if not name:raise ValueError("kit member does not have file: "+member)
                info=zipfile.ZipInfo(name,(2026,12,22,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED
                kit.writestr(info,(downloads/name).read_bytes())
        data["download"]=filename
    serialize(articles,"articles.json")
    serialize(materials,"materials.json")
    serialize(tools,"tools.json")
