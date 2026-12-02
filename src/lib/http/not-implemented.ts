import { apiError } from "./response";

export function notImplemented() {
  return apiError(501, "INTERNAL_ERROR", "This endpoint is not implemented yet");
}
