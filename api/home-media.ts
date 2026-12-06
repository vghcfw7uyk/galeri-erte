import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { handleHomeMediaRoute } from '../src/server/galleryHandlers.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleHomeMediaRoute(req, res);
}
