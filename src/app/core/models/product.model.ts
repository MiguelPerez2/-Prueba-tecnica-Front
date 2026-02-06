export interface ProductDetail {
  productoDetalleId: number;
  proveedor: string;
  lote: string;
  precio: number;
  stock: number;
}

export interface Product {
  productoId: number;
  nombre: string;
  descripcion: string | null;
  detalles: ProductDetail[];
}

export interface ProductDetailUpsertRequest {
  productoDetalleId?: number;
  proveedor: string;
  lote: string;
  precio: number;
  stock: number;
}

export interface ProductUpsertRequest {
  nombre: string;
  descripcion: string | null;
  detalles: ProductDetailUpsertRequest[];
}
