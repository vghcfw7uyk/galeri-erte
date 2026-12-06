import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { handleAuthSetup } from '../src/server/galleryHandlers.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleAuthSetup(req, res);
}
