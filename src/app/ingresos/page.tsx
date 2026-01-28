'use client'

import { AppLayout } from '@/components/layout/app-layout'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus, Trash2, ArrowUpRight, Package } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface Product {
  id: string
  name: string
  sku: string
  price: number
  category: {
    id: string
    name: string
  }
}

interface Supplier {
  id: string
  name: string
}

interface InboundItem {
  productId: string
  quantity: string
  unitPrice: string
  product?: Product
}

export default function IngresosPage() {
  const { toast } = useToast()
  const [productos, setProductos] = useState<Product[]>([])
  const [proveedores, setProveedores] = useState<Supplier[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    supplierId: '',
    notes: ''
  })
  const [items, setItems] = useState<InboundItem[]>([])
  const [newItem, setNewItem] = useState<InboundItem>({
    productId: '',
    quantity: '',
    unitPrice: ''
  })

  useEffect(() => {
    loadProductos()
    loadProveedores()
  }, [])

  const loadProductos = async () => {
    try {
      const response = await fetch('/api/productos')
      if (response.ok) {
        const data = await response.json()
        setProductos(data.productos)
      }
    } catch (error) {
      console.error('Error loading productos:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadProveedores = async () => {
    try {
      const response = await fetch('/api/proveedores')
      if (response.ok) {
        const data = await response.json()
        setProveedores(data.proveedores)
      }
    } catch (error) {
      console.error('Error loading proveedores:', error)
    }
  }

  const handleAddItem = () => {
    if (!newItem.productId || !newItem.quantity || !newItem.unitPrice) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Complete todos los campos del item',
      })
      return
    }

    const product = productos.find(p => p.id === newItem.productId)
    if (!product) return

    setItems([...items, {
      ...newItem,
      product
    }])

    setNewItem({
      productId: '',
      quantity: '',
      unitPrice: ''
    })
  }

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.supplierId) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Seleccione un proveedor',
      })
      return
    }

    if (items.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Agregue al menos un producto al ingreso',
      })
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/ingresos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplierId: formData.supplierId,
          notes: formData.notes,
          items
        })
      })

      if (response.ok) {
        toast({
          title: 'Ingreso creado exitosamente',
          description: 'El ingreso se ha registrado y el stock se ha actualizado',
        })
        // Reset form
        setFormData({
          supplierId: '',
          notes: ''
        })
        setItems([])
      } else {
        const error = await response.json()
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error.error || 'Ha ocurrido un error',
        })
      }
    } catch (error) {
      console.error('Error creating inbound:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Ha ocurrido un error al crear el ingreso',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getTotal = () => {
    return items.reduce((sum, item) => {
      return sum + (parseInt(item.quantity) * parseFloat(item.unitPrice))
    }, 0)
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-muted-foreground">Cargando...</div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ingresos de Productos</h1>
          <p className="text-muted-foreground">
            Registrar ingresos de productos al almacén
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Formulario de ingreso */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Información del Ingreso</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="supplier">Proveedor *</Label>
                      <Select
                        value={formData.supplierId}
                        onValueChange={(value) => setFormData({ ...formData, supplierId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccione un proveedor" />
                        </SelectTrigger>
                        <SelectContent>
                          {proveedores.map((proveedor) => (
                            <SelectItem key={proveedor.id} value={proveedor.id}>
                              {proveedor.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Notas</Label>
                      <Textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        rows={2}
                        placeholder="Notas adicionales sobre el ingreso..."
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Productos del Ingreso</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Agregar nuevo item */}
                  <div className="grid grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                    <div className="col-span-2 space-y-2">
                      <Label>Producto</Label>
                      <Select
                        value={newItem.productId}
                        onValueChange={(value) => {
                          const product = productos.find(p => p.id === value)
                          setNewItem({
                            ...newItem,
                            productId: value,
                            unitPrice: product?.price.toString() || ''
                          })
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccione" />
                        </SelectTrigger>
                        <SelectContent>
                          {productos.map((producto) => (
                            <SelectItem key={producto.id} value={producto.id}>
                              {producto.name} - {producto.sku}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Cantidad</Label>
                      <Input
                        type="number"
                        min="1"
                        value={newItem.quantity}
                        onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Precio Unitario</Label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={newItem.unitPrice}
                        onChange={(e) => setNewItem({ ...newItem, unitPrice: e.target.value })}
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={handleAddItem}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Agregar Producto
                  </Button>

                  {/* Lista de items */}
                  {items.length > 0 && (
                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Producto</TableHead>
                            <TableHead>Cantidad</TableHead>
                            <TableHead>Precio Unitario</TableHead>
                            <TableHead>Subtotal</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.map((item, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Package className="h-4 w-4 text-muted-foreground" />
                                  <span>{item.product?.name}</span>
                                </div>
                              </TableCell>
                              <TableCell>{item.quantity}</TableCell>
                              <TableCell>${parseFloat(item.unitPrice).toFixed(2)}</TableCell>
                              <TableCell>
                                ${(parseInt(item.quantity) * parseFloat(item.unitPrice)).toFixed(2)}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveItem(index)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Resumen */}
            <div className="lg:col-span-1">
              <Card className="sticky top-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ArrowUpRight className="h-5 w-5 text-green-600" />
                    Resumen del Ingreso
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Productos:</span>
                      <span className="font-medium">{items.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total Unidades:</span>
                      <span className="font-medium">
                        {items.reduce((sum, item) => sum + parseInt(item.quantity), 0)}
                      </span>
                    </div>
                  </div>
                  <div className="border-t pt-4">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total:</span>
                      <span className="text-green-600">${getTotal().toFixed(2)}</span>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={isSubmitting || items.length === 0}
                  >
                    {isSubmitting ? 'Registrando...' : 'Registrar Ingreso'}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </AppLayout>
  )
}
