import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { handleAdminStatus } from '../src/server/auth.ts';

export default function handler(req: ApiRequest, res: ApiResponse) {
  handleAdminStatus(req, res);
}
