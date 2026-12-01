import { Component, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import { LucideAngularModule } from 'lucide-angular'
import { firstValueFrom } from 'rxjs'
import { DishStore } from '../../store/dish.store'
import { DishService } from '../../services/dish.service'
import { IngredientStore } from '../../../ingredients/store/ingredient.store'
import type { CreateDishDto, DishCategory } from '../../models/dish.model'

@Component({
  selector: 'app-dish-form',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './dish-form.component.html',
  styleUrl: './dish-form.component.css'
})
export class DishFormComponent implements OnInit {
  private readonly store = inject(DishStore)
  private readonly service = inject(DishService)
  readonly ingredientStore = inject(IngredientStore)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)

  isEditing = false
  dishId: string | null = null
  restaurantId: string = ''
  loading = signal(false)
  error = signal<string | null>(null)

  categories: DishCategory[] = ['entrante', 'principal', 'postre', 'bebida']

  form: CreateDishDto = {
    name: '',
    description: null,
    price: 0,
    category: 'principal',
    available: true,
    ingredients: []
  }

  submitted = signal(false)
  liveMessage = signal('')
  ingredientError = signal<string | null>(null)
  private readonly errorSummary = viewChild<ElementRef<HTMLElement>>('errorSummary')
  private readonly host = inject(ElementRef<HTMLElement>)

  errors = signal<{ name?: string; price?: string }>({})
  hasErrors = () => Object.keys(this.errors()).length > 0
  errorList = () => Object.entries(this.errors()).map(([field, message]) => ({ field, message: message as string }))

  newIngredientId = ''
  newIngredientQty = 1

  get pageTitle(): string {
    return this.isEditing ? 'Editar plato' : 'Nuevo plato'
  }

  get listUrl(): string {
    return `/restaurants/${this.restaurantId}/dishes`
  }

  getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      'entrante': 'Entrante',
      'principal': 'Principal',
      'postre': 'Postre',
      'bebida': 'Bebida'
    }
    return labels[category] ?? category
  }

  ngOnInit(): void {
    this.restaurantId = this.route.parent?.snapshot.params['restaurantId'] ?? ''
    const id = this.route.snapshot.paramMap.get('id')

    if (this.restaurantId) {
      this.ingredientStore.loadByRestaurant(this.restaurantId)
    }

    if (id && this.restaurantId) {
      this.isEditing = true
      this.dishId = id
      this.loadDish()
    }
  }

  private async loadDish(): Promise<void> {
    this.loading.set(true)
    try {
      const dish = await firstValueFrom(this.service.getById(this.restaurantId, this.dishId!))
      this.form = {
        name: dish.name,
        description: dish.description,
        price: dish.price,
        category: dish.category,
        available: dish.available,
        ingredients: [...dish.ingredients]
      }
    } catch {
      this.error.set('No se pudo cargar el plato.')
    } finally {
      this.loading.set(false)
    }
  }

  private validate(): { name?: string; price?: string } {
    const errors: { name?: string; price?: string } = {}
    if (!this.form.name || this.form.name.trim() === '') {
      errors.name = 'El nombre del plato es obligatorio.'
    }
    const price = Number(this.form.price)
    if (this.form.price === null || (this.form.price as unknown) === '' || Number.isNaN(price) || price <= 0) {
      errors.price = 'El precio debe ser un número mayor que 0.'
    }
    return errors
  }

  focusField(event: Event, field: string): void {
    event.preventDefault()
    this.host.nativeElement.querySelector(`#${field}`)?.focus()
  }

  addIngredient(): void {
    this.ingredientError.set(null)
    if (!this.newIngredientId) {
      this.ingredientError.set('Selecciona un ingrediente.')
      this.host.nativeElement.querySelector('#newIngredientId')?.focus()
      return
    }
    if (!(this.newIngredientQty > 0)) {
      this.ingredientError.set('La cantidad debe ser mayor que 0.')
      this.host.nativeElement.querySelector('#newIngredientQty')?.focus()
      return
    }
    const exists = this.form.ingredients.find(i => i.ingredientId === this.newIngredientId)
    if (exists) {
      this.ingredientError.set('Ese ingrediente ya está añadido.')
      return
    }
    const name = this.getIngredientName(this.newIngredientId)

    this.form.ingredients = [
      ...this.form.ingredients,
      { ingredientId: this.newIngredientId, quantity: this.newIngredientQty }
    ]
    this.newIngredientId = ''
    this.newIngredientQty = 1
    this.liveMessage.set(`Ingrediente ${name} añadido.`)
  }

  removeIngredient(ingredientId: string): void {
    const name = this.getIngredientName(ingredientId)
    this.form.ingredients = this.form.ingredients.filter(i => i.ingredientId !== ingredientId)
    this.liveMessage.set(`Ingrediente ${name} eliminado.`)
    // El botón pulsado desaparece: se devuelve el foco a un elemento estable.
    setTimeout(() => this.host.nativeElement.querySelector('#newIngredientId')?.focus())
  }

  getIngredientName(ingredientId: string): string {
    const ingredient = this.ingredientStore.ingredients().find(i => i.id === ingredientId)
    return ingredient ? `${ingredient.name} (${ingredient.unit})` : ingredientId
  }

  async onSubmit(): Promise<void> {
    this.error.set(null)
    this.submitted.set(true)
    this.errors.set(this.validate())
    if (this.hasErrors()) {
      setTimeout(() => this.errorSummary()?.nativeElement.focus())
      return
    }
    this.loading.set(true)
    try {
      if (this.isEditing && this.dishId) {
        await this.store.update(this.restaurantId, this.dishId, this.form)
      } else {
        await this.store.create(this.restaurantId, this.form)
      }
      this.router.navigate(['/restaurants', this.restaurantId, 'dishes'])
    } catch (err: any) {
      this.error.set(err?.error?.message ?? 'Error al guardar el plato.')
    } finally {
      this.loading.set(false)
    }
  }
}
