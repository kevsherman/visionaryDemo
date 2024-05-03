import { Client } from "@gadget-client/visionary";

export const api = new Client({ environment: window.gadgetConfig.environment });
