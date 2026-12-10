import { bucket } from "./bucket";
import { matches, type Context, type Rule } from "./targeting";

export interface Configuration { enabled: boolean; exposure: number; seed: string; rules: Rule[] }

export function evaluate(key: string, environment: string, config: Configuration, context: Context) {
  return config.enabled && matches(context, config.rules) &&
    bucket(key, environment, config.seed, context.userId) < config.exposure;
}
