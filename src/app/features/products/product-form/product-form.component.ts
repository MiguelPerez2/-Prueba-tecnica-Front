import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  Product,
  ProductDetail,
  ProductDetailUpsertRequest,
  ProductUpsertRequest
} from '../../../core/models/product.model';
import { LoggerService } from '../../../core/services/logger.service';
import { ProductService } from '../../../core/services/product.service';

type ProductDetailFormGroup = FormGroup<{
  productoDetalleId: FormControl<number | null>;
  proveedor: FormControl<string>;
  lote: FormControl<string>;
  precio: FormControl<number | null>;
  stock: FormControl<number | null>;
}>;

type ProductFormGroup = FormGroup<{
  nombre: FormControl<string>;
  descripcion: FormControl<string>;
  detalles: FormArray<ProductDetailFormGroup>;
}>;

const providerOrLotValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const formGroup = control as ProductDetailFormGroup;

  const proveedor = formGroup.controls.proveedor.value.trim();
  const lote = formGroup.controls.lote.value.trim();

  if (proveedor.length > 0 || lote.length > 0) {
    return null;
  }

  return { providerOrLotRequired: true };
};

const uniqueDetailValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const detailArray = control as FormArray<ProductDetailFormGroup>;
  const detailKeys = new Set<string>();

  for (const detailGroup of detailArray.controls) {
    const proveedor = detailGroup.controls.proveedor.value.trim().toLowerCase();
    const lote = detailGroup.controls.lote.value.trim().toLowerCase();

    if (proveedor.length === 0 && lote.length === 0) {
      continue;
    }

    const key = `${proveedor}|${lote}`;
    if (detailKeys.has(key)) {
      return { duplicateDetail: true };
    }

    detailKeys.add(key);
  }

  return null;
};

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './product-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductFormComponent {
  private readonly productService = inject(ProductService);
  private readonly logger = inject(LoggerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly isLoading = signal(false);
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly productId = signal<number | null>(null);
  readonly isEditMode = computed(() => this.productId() !== null);
  readonly title = computed(() => (this.isEditMode() ? 'Editar producto' : 'Crear producto'));
  readonly submitLabel = computed(() =>
    this.isSubmitting()
      ? 'Guardando...'
      : this.isEditMode()
        ? 'Guardar cambios'
        : 'Crear producto'
  );

  readonly productForm: ProductFormGroup = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)]
    }),
    descripcion: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)]
    }),
    detalles: new FormArray<ProductDetailFormGroup>([], {
      validators: [Validators.minLength(1), uniqueDetailValidator]
    })
  });

  constructor() {
    this.initializeForm();
  }

  get detalles(): FormArray<ProductDetailFormGroup> {
    return this.productForm.controls.detalles;
  }

  addDetail(detail?: ProductDetail): void {
    this.detalles.push(this.createDetailFormGroup(detail));
    this.detalles.markAsDirty();
  }

  removeDetail(index: number): void {
    if (this.detalles.length <= 1) {
      return;
    }

    this.detalles.removeAt(index);
    this.detalles.markAsDirty();
    this.detalles.updateValueAndValidity();
  }

  detailTrackBy(detailFormGroup: ProductDetailFormGroup, index: number): string {
    const persistedId = detailFormGroup.controls.productoDetalleId.value;
    return persistedId ? `persisted-${persistedId}` : `new-${index}`;
  }

  submit(): void {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    const request = this.buildRequest();

    this.errorMessage.set(null);
    this.isSubmitting.set(true);

    const productId = this.productId();
    const save$ = productId
      ? this.productService.update(productId, request)
      : this.productService.create(request);

    save$.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: (x) => {
        this.logger.info('Producto guardado correctamente.', 'ProductFormComponent', {
          productId,
          data:x
        });
        void this.router.navigate(['/productos']);
      },
      error: () => {
        this.errorMessage.set('No fue posible guardar el producto. Revisa la información e intenta de nuevo.');
      }
    });
  }

  hasMainControlError(controlName: 'nombre' | 'descripcion', errorCode: string): boolean {
    const control = this.productForm.controls[controlName];
    return this.hasControlError(control, errorCode);
  }

  hasDetailControlError(
    index: number,
    controlName: 'proveedor' | 'lote' | 'precio' | 'stock',
    errorCode: string
  ): boolean {
    const detailControl = this.detalles.at(index).controls[controlName];
    return this.hasControlError(detailControl, errorCode);
  }

  hasDetailGroupError(index: number, errorCode: string): boolean {
    const detailGroup = this.detalles.at(index);
    const detailGroupTouched = detailGroup.touched || detailGroup.dirty;
    return detailGroupTouched && detailGroup.hasError(errorCode);
  }

  hasDetailsArrayError(errorCode: string): boolean {
    const detailsArrayTouched = this.detalles.touched || this.detalles.dirty;
    return detailsArrayTouched && this.detalles.hasError(errorCode);
  }

  private initializeForm(): void {
    const idFromRoute = this.route.snapshot.paramMap.get('id');
    if (!idFromRoute) {
      this.addDetail();
      return;
    }

    const parsedId = Number(idFromRoute);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      this.errorMessage.set('El identificador del producto no es valido.');
      this.addDetail();
      return;
    }

    this.productId.set(parsedId);
    this.loadProduct(parsedId);
  }

  private loadProduct(productId: number): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.productService
      .getById(productId)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (product) => this.patchForm(product),
        error: () => {
          this.errorMessage.set('No fue posible cargar el producto solicitado.');
          this.logger.error('Fallo al cargar producto para edicion.', 'ProductFormComponent', {
            productId
          });
        }
      });
  }

  private patchForm(product: Product): void {
    this.productForm.patchValue({
      nombre: product.nombre,
      descripcion: product.descripcion ?? ''
    });

    this.detalles.clear();

    if (product.detalles.length === 0) {
      this.addDetail();
      return;
    }

    for (const detail of product.detalles) {
      this.detalles.push(this.createDetailFormGroup(detail));
    }
  }

  private createDetailFormGroup(detail?: ProductDetail): ProductDetailFormGroup {
    return new FormGroup(
      {
        productoDetalleId: new FormControl(detail?.productoDetalleId ?? null),
        proveedor: new FormControl(detail?.proveedor ?? '', {
          nonNullable: true,
          validators: [Validators.maxLength(150)]
        }),
        lote: new FormControl(detail?.lote ?? '', {
          nonNullable: true,
          validators: [Validators.maxLength(100)]
        }),
        precio: new FormControl<number | null>(detail?.precio ?? null, {
          validators: [Validators.required, Validators.min(0.01)]
        }),
        stock: new FormControl<number | null>(detail?.stock ?? null, {
          validators: [Validators.required, Validators.min(0)]
        })
      },
      { validators: [providerOrLotValidator] }
    );
  }

  private buildRequest(): ProductUpsertRequest {
    const rawValue = this.productForm.getRawValue();

    return {
      nombre: rawValue.nombre.trim(),
      descripcion: this.normalizeOptionalText(rawValue.descripcion),
      detalles: rawValue.detalles.map((detail) => this.mapDetailRequest(detail))
    };
  }

  private mapDetailRequest(detail: {
    productoDetalleId: number | null;
    proveedor: string;
    lote: string;
    precio: number | null;
    stock: number | null;
  }): ProductDetailUpsertRequest {
    return {
      productoDetalleId: detail.productoDetalleId ?? undefined,
      proveedor: detail.proveedor.trim(),
      lote: detail.lote.trim(),
      precio: detail.precio ?? 0,
      stock: detail.stock ?? 0
    };
  }

  private normalizeOptionalText(value: string): string | null {
    const trimmedValue = value.trim();
    return trimmedValue.length === 0 ? null : trimmedValue;
  }

  private hasControlError(control: AbstractControl | null, errorCode: string): boolean {
    if (!control) {
      return false;
    }

    const controlTouched = control.touched || control.dirty;
    return controlTouched && control.hasError(errorCode);
  }
}
