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
import { Plus, Trash2, ArrowDownRight, Package, AlertTriangle } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface Product {
  id: string
  name: string
  sku: string
  price: number
  stock: number
  category: {
    id: string
    name: string
  }
}

interface Customer {
  id: string
  name: string
}

interface SaleItem {
  productId: string
  quantity: string
  unitPrice: string
  product?: Product
}

export default function VentasPage() {
  const { toast } = useToast()
  const [productos, setProductos] = useState<Product[]>([])
  const [clientes, setClientes] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    customerId: '',
    notes: ''
  })
  const [items, setItems] = useState<SaleItem[]>([])
  const [newItem, setNewItem] = useState<SaleItem>({
    productId: '',
    quantity: '',
    unitPrice: ''
  })

  useEffect(() => {
    loadProductos()
    loadClientes()
  }, [])

  const loadProductos = async () => {
    try {
      const response = await fetch('/api/productos')
      if (response.ok) {
        const data = await response.json()
        setProductos(data.productos.filter((p: Product) => p.stock > 0))
      }
    } catch (error) {
      console.error('Error loading productos:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadClientes = async () => {
    try {
      const response = await fetch('/api/clientes')
      if (response.ok) {
        const data = await response.json()
        setClientes(data.clientes)
      }
    } catch (error) {
      console.error('Error loading clientes:', error)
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

    const quantity = parseInt(newItem.quantity)
    
    // Verificar stock disponible
    if (quantity > product.stock) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: `Stock insuficiente. Disponible: ${product.stock}, Solicitado: ${quantity}`,
      })
      return
    }

    // Verificar si el producto ya está en la lista
    const existingItemIndex = items.findIndex(i => i.productId === newItem.productId)
    if (existingItemIndex >= 0) {
      const existingItem = items[existingItemIndex]
      const newTotalQuantity = parseInt(existingItem.quantity) + quantity
      
      if (newTotalQuantity > product.stock) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: `Stock insuficiente. Disponible: ${product.stock}, Total solicitado: ${newTotalQuantity}`,
        })
        return
      }

      const updatedItems = [...items]
      updatedItems[existingItemIndex] = {
        ...existingItem,
        quantity: newTotalQuantity.toString(),
        subtotal: (newTotalQuantity * parseFloat(existingItem.unitPrice)).toString()
      }
      setItems(updatedItems)
    } else {
      setItems([...items, {
        ...newItem,
        product
      }])
    }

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

    if (!formData.customerId) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Seleccione un cliente',
      })
      return
    }

    if (items.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Agregue al menos un producto a la venta',
      })
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/ventas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: formData.customerId,
          notes: formData.notes,
          items
        })
      })

      if (response.ok) {
        toast({
          title: 'Venta registrada exitosamente',
          description: 'La venta se ha registrado y el stock se ha actualizado',
        })
        // Reset form
        setFormData({
          customerId: '',
          notes: ''
        })
        setItems([])
        // Reload productos para actualizar stock
        loadProductos()
      } else {
        const error = await response.json()
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error.error || 'Ha ocurrido un error',
        })
      }
    } catch (error) {
      console.error('Error creating sale:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Ha ocurrido un error al registrar la venta',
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
          <h1 className="text-3xl font-bold tracking-tight">Ventas</h1>
          <p className="text-muted-foreground">
            Registrar ventas de productos
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Formulario de venta */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Información de la Venta</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="customer">Cliente *</Label>
                      <Select
                        value={formData.customerId}
                        onValueChange={(value) => setFormData({ ...formData, customerId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccione un cliente" />
                        </SelectTrigger>
                        <SelectContent>
                          {clientes.map((cliente) => (
                            <SelectItem key={cliente.id} value={cliente.id}>
                              {cliente.name}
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
                        placeholder="Notas adicionales sobre la venta..."
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Productos de la Venta</CardTitle>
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
                              {producto.name} - {producto.sku} (Stock: {producto.stock})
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
                          {items.map((item, index) => {
                            const product = productos.find(p => p.id === item.productId)
                            const isLowStock = product && product.stock < 10
                            
                            return (
                              <TableRow key={index}>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <Package className="h-4 w-4 text-muted-foreground" />
                                    <span>{item.product?.name}</span>
                                    {isLowStock && (
                                      <AlertTriangle className="h-4 w-4 text-orange-500" />
                                    )}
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
                            )
                          })}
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
                    <ArrowDownRight className="h-5 w-5 text-blue-600" />
                    Resumen de la Venta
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
                      <span className="text-blue-600">${getTotal().toFixed(2)}</span>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={isSubmitting || items.length === 0}
                  >
                    {isSubmitting ? 'Registrando...' : 'Registrar Venta'}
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
