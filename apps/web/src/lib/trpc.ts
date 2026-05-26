import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@formcraft/api/src/trpc";

export const trpc = createTRPCReact<AppRouter>();

