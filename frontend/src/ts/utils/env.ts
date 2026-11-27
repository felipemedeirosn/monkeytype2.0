import { envConfig } from "virtual:env-config";

export function isDevEnvironment(): boolean {
  return envConfig.isDevelopment;
}

export const showDevTools =
  import.meta.env.DEV && import.meta.env["VITE_SHOW_DEVTOOLS"] === "true";
