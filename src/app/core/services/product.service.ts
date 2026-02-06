import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product, ProductDetailUpsertRequest, ProductUpsertRequest } from '../models/product.model';
import { LoggerService } from './logger.service';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly logger = inject(LoggerService);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/productos`;

  getAll(): Observable<Product[]> {
    return this.http.get<Product[]>(this.baseUrl).pipe(
      catchError((error) => this.handleError('No se pudo obtener el listado de productos.', error))
    );
  }

  getById(productId: number): Observable<Product> {
    return this.http.get<Product>(`${this.baseUrl}/${productId}`).pipe(
      catchError((error) => this.handleError(`No se pudo obtener el producto ${productId}.`, error))
    );
  }

  create(request: ProductUpsertRequest): Observable<Product> {
    return this.http.post<Product>(this.baseUrl, this.normalizeRequest(request)).pipe(
      catchError((error) => this.handleError('No se pudo crear el producto.', error))
    );
  }

  update(productId: number, request: ProductUpsertRequest): Observable<Product> {
    return this.http.put<Product>(`${this.baseUrl}/${productId}`, this.normalizeRequest(request)).pipe(
      catchError((error) => this.handleError(`No se pudo actualizar el producto ${productId}.`, error))
    );
  }

  delete(productId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${productId}`).pipe(
      catchError((error) => this.handleError(`No se pudo eliminar el producto ${productId}.`, error))
    );
  }

  private normalizeRequest(request: ProductUpsertRequest): ProductUpsertRequest {
    return {
      nombre: request.nombre.trim(),
      descripcion: this.normalizeOptionalText(request.descripcion),
      detalles: request.detalles.map((detail) => this.normalizeDetail(detail))
    };
  }

  private normalizeDetail(detail: ProductDetailUpsertRequest): ProductDetailUpsertRequest {
    return {
      productoDetalleId: detail.productoDetalleId && detail.productoDetalleId > 0
        ? detail.productoDetalleId
        : undefined,
      proveedor: detail.proveedor.trim(),
      lote: detail.lote.trim(),
      precio: detail.precio,
      stock: detail.stock
    };
  }

  private normalizeOptionalText(value: string | null): string | null {
    if (value === null) {
      return null;
    }

    const trimmedValue = value.trim();
    return trimmedValue.length === 0 ? null : trimmedValue;
  }

  private handleError(message: string, error: unknown): Observable<never> {
    this.logger.error(message, 'ProductService', error);
    return throwError(() => error);
  }
}
