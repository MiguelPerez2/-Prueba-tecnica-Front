import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { map, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

const TOKEN_STORAGE_KEY = 'mpp_access_token';
const ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
const NAME_IDENTIFIER_CLAIM =
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';

export interface LoginRequest {
  username: string;
  password: string;
}

interface LoginResponse {
  token?: string;
  accessToken?: string;
  [key: string]: unknown;
}

type JwtPayload = Record<string, unknown>;

export interface AuthUser {
  token: string;
  role: string | null;
  userId: string | null;
  username: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  private readonly _currentUser = signal<AuthUser | null>(this.restoreSession());

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAdmin = computed(() => this.currentUser()?.role?.toLowerCase() === 'admin');

  login(credentials: LoginRequest): Observable<AuthUser> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/api/v1/login`, credentials).pipe(
      map((response) => this.extractToken(response)),
      map((token) => this.buildUserFromToken(token)),
      tap((user) => this.persistSession(user))
    );
  }

  logout(options: { redirectToLogin?: boolean } = {}): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    this._currentUser.set(null);

    if (options.redirectToLogin !== false) {
      void this.router.navigate(['/login']);
    }
  }

  hasToken(): boolean {
    return this.getToken() !== null;
  }

  getToken(): string | null {
    return this.currentUser()?.token ?? localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  hasAnyRole(allowedRoles: string[]): boolean {
    if (allowedRoles.length === 0) {
      return true;
    }

    const role = this.currentUser()?.role;
    if (!role) {
      return false;
    }

    const normalizedRole = role.toLowerCase();
    return allowedRoles.some((allowedRole) => allowedRole.toLowerCase() === normalizedRole);
  }

  private restoreSession(): AuthUser | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      return null;
    }

    const payload = this.decodeTokenPayload(token);
    if (!payload) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      return null;
    }

    return this.mapPayloadToUser(token, payload);
  }

  private persistSession(user: AuthUser): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, user.token);
    this._currentUser.set(user);
  }

  private extractToken(response: LoginResponse): string {
    const candidate = response['token'] ?? response['accessToken'];

    if (typeof candidate !== 'string' || candidate.trim().length === 0) {
      throw new Error('La API no devolvio un token valido.');
    }

    return candidate;
  }

  private buildUserFromToken(token: string): AuthUser {
    const payload = this.decodeTokenPayload(token);

    if (!payload) {
      throw new Error('No se pudo decodificar el token JWT.');
    }

    return this.mapPayloadToUser(token, payload);
  }

  private mapPayloadToUser(token: string, payload: JwtPayload): AuthUser {
    return {
      token,
      role: this.extractRole(payload),
      userId: this.extractClaimAsString(payload, [NAME_IDENTIFIER_CLAIM]),
      username: this.extractClaimAsString(payload, ['username'])
    };
  }

  private extractRole(payload: JwtPayload): string | null {
    const role = payload['role'];
    if (typeof role === 'string') {
      return role;
    }

    if (Array.isArray(role)) {
      const roleItem = role.find((item) => typeof item === 'string');
      if (typeof roleItem === 'string') {
        return roleItem;
      }
    }

    const microsoftRole = payload[ROLE_CLAIM];
    if (typeof microsoftRole === 'string') {
      return microsoftRole;
    }

    if (Array.isArray(microsoftRole)) {
      const roleItem = microsoftRole.find((item) => typeof item === 'string');
      if (typeof roleItem === 'string') {
        return roleItem;
      }
    }

    return null;
  }

  private extractClaimAsString(payload: JwtPayload, claims: string[]): string | null {
    for (const claim of claims) {
      const claimValue = payload[claim];
      if (typeof claimValue === 'string' && claimValue.trim().length > 0) {
        return claimValue;
      }
    }

    return null;
  }

  private decodeTokenPayload(token: string): JwtPayload | null {
    const tokenParts = token.split('.');
    if (tokenParts.length < 2) {
      return null;
    }

    try {
      const base64 = tokenParts[1].replace(/-/g, '+').replace(/_/g, '/');
      const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const jsonPayload = atob(paddedBase64);

      return JSON.parse(jsonPayload) as JwtPayload;
    } catch {
      return null;
    }
  }
}
