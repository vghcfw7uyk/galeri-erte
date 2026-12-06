import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { handleHomeMedia } from '../src/server/galleryHandlers.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleHomeMedia(req, res);
}
