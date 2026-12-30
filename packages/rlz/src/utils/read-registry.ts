import { readRegistry as registry } from "@rlzee/registry";
import { UI_REGISTRY_URL } from "@/config";

export function readRegistry() {
  return registry(UI_REGISTRY_URL);
}
