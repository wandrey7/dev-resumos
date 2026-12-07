import { HttpInterceptorFn } from '@angular/common/http';
import { API_URL } from '../services/api-url';

/**
 * Envia o cookie httpOnly da sessão nas chamadas à nossa API.
 * Sem isso o navegador não anexa o cookie em requisições de outra porta/domínio.
 */
export const credenciaisInterceptor: HttpInterceptorFn = (req, next) =>
  req.url.startsWith(API_URL) ? next(req.clone({ withCredentials: true })) : next(req);
