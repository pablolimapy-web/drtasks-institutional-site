import {notFound} from "next/navigation";
import {getMaterial,materialSlugs} from "@/lib/site17Data";
import {MaterialPage,editorialMeta} from "@/components/site17/EditorialPage";
export const dynamicParams=false;
export function generateStaticParams(){return materialSlugs()}
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){const m=getMaterial((await params).slug);if(!m)notFound();return editorialMeta(m.title,m.description,m.route,m.coverUrl)}
export default async function Page({params}:Props){const m=getMaterial((await params).slug);if(!m)notFound();return <MaterialPage material={m}/>}
