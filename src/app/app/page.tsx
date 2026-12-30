import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Aplicação — Dr. Tasks", robots: { index: false, follow: false } };
export default function Page() { redirect("/login"); }
