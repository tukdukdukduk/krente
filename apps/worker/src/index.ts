import { routeRequest } from "./router";
import type { Env } from "./env";

import { processMeetingReminders, processWorkflowAutomations } from "./scheduled";

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return routeRequest(request, env, ctx);
  },
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(Promise.all([processMeetingReminders(env), processWorkflowAutomations(env)]));
  }
};
