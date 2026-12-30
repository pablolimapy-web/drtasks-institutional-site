import { V82ExtraPage, extraMetadata } from "@/components/v82-extra/V82ExtraPage";
import page from "@/lib/v82-extra/privacidade.json";
export const metadata = extraMetadata(page);
export default function Page(){ return <V82ExtraPage page={page}/>; }
