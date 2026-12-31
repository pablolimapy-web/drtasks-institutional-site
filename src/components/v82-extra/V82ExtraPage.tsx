import type { ReactNode } from "react";
import { Header, type LaunchOffer } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { InstitutionalIntakeMount } from "./InstitutionalIntakeMount";
import { ExtraInteractions } from "./ExtraInteractions";
import type { PageSummary } from "@/lib/site13Narration";
import { createPageMetadata } from "@/lib/seo";

export type ExtraPage = {key:string;path:string;title:string;description:string;html:string;draft:boolean;narration?:PageSummary;cssVersion?:string};
export function extraMetadata(page: ExtraPage) {
  return {...createPageMetadata(page.title,page.description,page.path), ...(page.draft?{robots:{index:false,follow:true}}:{})};
}
// Static, repository-owned content extracted from the supplied v82 ZIP. Never pass user input here.
export function V82ExtraPage({page,offer,children}:{page:ExtraPage;offer?:LaunchOffer;children?:ReactNode}) {
  return <>
    <link rel="stylesheet" href={`/v82-pages/${page.key}.css${page.cssVersion?`?v=${page.cssVersion}`:""}`} precedence="v82-extra" />
    <Header summary={page.narration} offer={offer}/>
    <main id="v82-main" tabIndex={-1} className="v82-extra" data-page={page.key}>
      <div dangerouslySetInnerHTML={{__html:page.html}}/>
      <InstitutionalIntakeMount page={page.key}/>
      <ExtraInteractions page={page.key}/>
      {children}
    </main>
    <Footer/>
  </>;
}
