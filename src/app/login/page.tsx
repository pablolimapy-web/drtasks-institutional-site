import { createPageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import { configuredAppAccess } from "@/lib/appAccess";
import { LoginAccess } from "@/components/login-v82/LoginAccess";

export const dynamic="force-dynamic";
export const metadata = {
  ...createPageMetadata("Entrar", "Acesse o Dr. Tasks para entrar no ambiente da sua operação.", "/login"),
  robots: { index: false, follow: false },
};
export default function Page(){return <LoginAccess links={configuredAppAccess(process.env,site.appUrl)}/>;}
