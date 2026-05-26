import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "../../../apps/api/src/trpc";

export const trpc = createTRPCReact<AppRouter>();
