import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { handleStorageRemoveRoute } from '../src/server/galleryHandlers.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleStorageRemoveRoute(req, res);
}
