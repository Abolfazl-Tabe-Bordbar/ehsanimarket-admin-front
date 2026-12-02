import { createApiProxy } from "@/lib/apiProxy";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const handler = createApiProxy({
  prefix: "admins",
  tokenPaths: ["login", "profile/me"],
});

export {
  handler as GET,
  handler as HEAD,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
};
