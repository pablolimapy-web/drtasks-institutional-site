import {notFound} from "next/navigation";
import {articleSlugs,getArticle} from "@/lib/site17Data";
import {ArticlePage,editorialMeta} from "@/components/site17/EditorialPage";
export const dynamicParams=false;
export function generateStaticParams(){return articleSlugs()}
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){const a=getArticle((await params).slug);if(!a)notFound();return editorialMeta(a.title,a.description,a.route,a.posterUrl,true)}
export default async function Page({params}:Props){const a=getArticle((await params).slug);if(!a)notFound();return <ArticlePage article={a}/>}
