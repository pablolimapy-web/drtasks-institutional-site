import { createEvaChatHandler } from "@/lib/evaPublicChat";

export const runtime = "nodejs";
export const POST = createEvaChatHandler(process.env);
