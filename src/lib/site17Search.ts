export type SearchCard={slug:string;href:string;title:string;description:string;topic?:string;category:string;format?:string;reading:string;cover:string};
const normalize=(s:string)=>s.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim();
export function filterCatalog(items:SearchCard[],query:string,category:string,format:string,categories:Record<string,string>,formats?:Record<string,string>){
  const terms=normalize(query).split(/\s+/).filter(Boolean);
  return items.filter(x=>{
    if(category&&x.category!==category||format&&x.format!==format)return false;
    const content=normalize([x.title,x.description,x.topic,categories[x.category],x.format?formats?.[x.format]:""].join(" "));
    return terms.every(t=>content.includes(t));
  });
}
