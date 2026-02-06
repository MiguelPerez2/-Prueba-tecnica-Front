import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DecimalPipe, NgClass } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product, ProductDetail } from '../../../core/models/product.model';
import { LoggerService } from '../../../core/services/logger.service';
import { ProductService } from '../../../core/services/product.service';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule,RouterLink, CurrencyPipe, NgClass],
  templateUrl: './product-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductListComponent {
  private readonly productService = inject(ProductService);
  private readonly logger = inject(LoggerService);

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly products = signal<Product[]>([]);
  readonly deletingProductId = signal<number | null>(null);
  readonly productsCount = computed(() => this.products().length);

  constructor() {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.productService
      .getAll()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (products) => {
          this.products.set(products);
          this.logger.info('Listado de productos cargado.', 'ProductListComponent', {
            total: products.length,
            data:products
          });
        },
        error: () => {
          this.errorMessage.set('No fue posible cargar los productos. Intenta nuevamente.');
        }
      });
  }

  deleteProduct(product: Product): void {
    const shouldDelete = confirm(`Deseas eliminar el producto "${product.nombre}"?`);
    if (!shouldDelete) {
      return;
    }

    this.deletingProductId.set(product.productoId);

    this.productService
      .delete(product.productoId)
      .pipe(finalize(() => this.deletingProductId.set(null)))
      .subscribe({
        next: () => {
          this.products.update((currentProducts) =>
            currentProducts.filter((currentProduct) => currentProduct.productoId !== product.productoId)
          );
          this.logger.info('Producto eliminado.', 'ProductListComponent', {
            productId: product.productoId
          });
        },
        error: () => {
          this.errorMessage.set('No fue posible eliminar el producto.');
        }
      });
  }

  isDeleting(productId: number): boolean {
    return this.deletingProductId() === productId;
  }

  getTotalStock(product: Product): number {
    return product.detalles.reduce((accumulator, detail) => accumulator + detail.stock, 0);
  }

  getInventoryValue(product: Product): number {
    return product.detalles.reduce(
      (accumulator, detail) => accumulator + detail.stock * detail.precio,
      0
    );
  }
  getTotalValue(detalles: ProductDetail[]): number {
    return detalles.reduce((acumulador, item) => acumulador + (item.precio ?? 0)*item.stock, 0);
  }
}
