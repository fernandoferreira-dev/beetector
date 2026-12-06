import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const authtoken = inject(AuthService).getAccessToken();

    if(authtoken)
    {
        req = req.clone({
            setHeaders: {Authorization: `Bearer ${authtoken}`}
        });
    }
    else
    {
        return throwError(() => new Error('Token inválido ou Sessão não iniciada.'));
    }

    return next(req);
}