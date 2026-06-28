import { routeRequest } from "./router";

export interface Env {
  API_VERSION: string;
}

export default {
  fetch(request: Request, _env: Env, _ctx: ExecutionContext) {
    return routeRequest(request);
  }
};
