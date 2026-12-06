import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { handleAuthLogin } from '../src/server/galleryHandlers.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleAuthLogin(req, res);
}
