import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { handleAdminLogout } from '../src/server/auth.ts';

export default function handler(req: ApiRequest, res: ApiResponse) {
  handleAdminLogout(req, res);
}
