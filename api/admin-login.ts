import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { handleAdminLogin } from '../src/server/auth.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleAdminLogin(req, res);
}
