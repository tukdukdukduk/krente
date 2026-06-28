import { routeRequest } from "./router";
import type { Env } from "./env";

export default {
  fetch(request: Request, env: Env, _ctx: ExecutionContext) {
    return routeRequest(request, env);
  }
};
