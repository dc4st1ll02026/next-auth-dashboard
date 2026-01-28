'use client'

import { AppLayout } from '@/components/layout/app-layout'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import {
  Search,
  Package,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react'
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

interface Category {
  id: string
  name: string
}

interface HistoryItem {
  tipo: string
  referencia: string
  fecha: string
  proveedor?: string
  cliente?: string
  cantidad: number
  precioUnitario: number
  subtotal: number
}

interface ProductHistory {
  producto: Product
  historial: {
    ingresos: HistoryItem[]
    ventas: HistoryItem[]
  }
  totales: {
    totalIngresos: number
    totalVentas: number
    stockActual: number
  }
}

export default function ReportesPage() {
  const { toast } = useToast()
  const [productos, setProductos] = useState<Product[]>([])
  const [categorias, setCategorias] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [productHistory, setProductHistory] = useState<ProductHistory | null>(null)
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false)
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)

  useEffect(() => {
    loadCategorias()
    loadProductos()
  }, [selectedCategory])

  const loadCategorias = async () => {
    try {
      const response = await fetch('/api/categorias')
      if (response.ok) {
        const data = await response.json()
        setCategorias(data.categorias)
      }
    } catch (error) {
      console.error('Error loading categorias:', error)
    }
  }

  const loadProductos = async () => {
    try {
      setIsLoading(true)
      const url = selectedCategory 
        ? `/api/productos?categoriaId=${selectedCategory}`
        : '/api/productos'
      
      const response = await fetch(url)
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

  const handleViewHistory = async (product: Product) => {
    setSelectedProduct(product)
    setIsHistoryDialogOpen(true)
    setIsLoadingHistory(true)
    
    try {
      const response = await fetch(`/api/reportes/producto/${product.id}/historial`)
      if (response.ok) {
        const data = await response.json()
        setProductHistory(data)
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Error al cargar el historial del producto',
        })
      }
    } catch (error) {
      console.error('Error loading product history:', error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Error al cargar el historial del producto',
      })
    } finally {
      setIsLoadingHistory(false)
    }
  }

  const filteredProductos = productos.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalStock = productos.reduce((sum, p) => sum + p.stock, 0)
  const lowStockProducts = productos.filter(p => p.stock < 10)
  const totalValue = productos.reduce((sum, p) => sum + (p.stock * p.price), 0)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reportes</h1>
          <p className="text-muted-foreground">
            Análisis de stock e historial de productos
          </p>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Productos Activos</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{productos.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Stock Total</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalStock}</div>
              <p className="text-xs text-muted-foreground">unidades disponibles</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalValue.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">valor del inventario</p>
            </CardContent>
          </Card>

          <Card className={lowStockProducts.length > 0 ? "border-orange-200 bg-orange-50/50 dark:bg-orange-950/20" : ""}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Stock Bajo</CardTitle>
              <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-900 dark:text-orange-100">
                {lowStockProducts.length}
              </div>
              <p className="text-xs text-orange-700 dark:text-orange-300">
                productos con menos de 10 unidades
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-2 flex-1">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre o SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-[200px]">
            <Select
              value={selectedCategory}
              onValueChange={setSelectedCategory}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todas las categorías" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Todas las categorías</SelectItem>
                {categorias.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Stock Table */}
        <Card>
          <CardHeader>
            <CardTitle>Estado del Stock</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">
                Cargando...
              </div>
            ) : filteredProductos.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No hay productos registrados
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Valor Total</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProductos.map((producto) => {
                    const isLowStock = producto.stock < 10
                    return (
                      <TableRow key={producto.id}>
                        <TableCell className="font-mono">{producto.sku}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{producto.name}</span>
                          </div>
                        </TableCell>
                        <TableCell>{producto.category.name}</TableCell>
                        <TableCell>${producto.price.toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge
                            variant={isLowStock ? "destructive" : "secondary"}
                            className="whitespace-nowrap"
                          >
                            {producto.stock} unidades
                          </Badge>
                        </TableCell>
                        <TableCell>${(producto.stock * producto.price).toFixed(2)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewHistory(producto)}
                          >
                            Ver Historial
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Historial Dialog */}
      <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Historial del Producto
              {selectedProduct && (
                <span className="ml-2 font-normal text-muted-foreground">
                  - {selectedProduct.name}
                </span>
              )}
            </DialogTitle>
            <DialogDescription>
              Historial de ingresos y ventas del producto
            </DialogDescription>
          </DialogHeader>

          {isLoadingHistory ? (
            <div className="py-8 text-center text-muted-foreground">
              Cargando historial...
            </div>
          ) : productHistory ? (
            <div className="space-y-6">
              {/* Resumen */}
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Stock Actual</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{productHistory.totales.stockActual}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Ingresos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">
                      {productHistory.totales.totalIngresos}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Ventas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-600">
                      {productHistory.totales.totalVentas}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Tabs */}
              <Tabs defaultValue="all" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="all">Todos</TabsTrigger>
                  <TabsTrigger value="ingresos">Ingresos</TabsTrigger>
                  <TabsTrigger value="ventas">Ventas</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-4">
                  {[...productHistory.historial.ingresos, ...productHistory.historial.ventas]
                    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                    .map((item, index) => (
                      <Card key={index}>
                        <CardContent className="pt-6">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className={`p-2 rounded-lg ${
                                item.tipo === 'INGRESO'
                                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                              }`}>
                                {item.tipo === 'INGRESO' ? (
                                  <ArrowUpRight className="h-4 w-4" />
                                ) : (
                                  <ArrowDownRight className="h-4 w-4" />
                                )}
                              </div>
                              <div>
                                <p className="font-medium">
                                  {item.tipo === 'INGRESO' ? 'Ingreso' : 'Venta'} #{item.referencia}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {item.tipo === 'INGRESO' ? `Proveedor: ${item.proveedor}` : `Cliente: ${item.cliente}`}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(item.fecha).toLocaleDateString('es-ES', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">
                                {item.cantidad} unidades
                              </p>
                              <p className="text-sm text-muted-foreground">
                                ${item.subtotal.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                </TabsContent>

                <TabsContent value="ingresos" className="space-y-4">
                  {productHistory.historial.ingresos.map((item, index) => (
                    <Card key={index}>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">Ingreso #{item.referencia}</p>
                            <p className="text-sm text-muted-foreground">
                              Proveedor: {item.proveedor}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(item.fecha).toLocaleDateString('es-ES')}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-green-600">
                              +{item.cantidad} unidades
                            </p>
                            <p className="text-sm text-muted-foreground">
                              ${item.subtotal.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>

                <TabsContent value="ventas" className="space-y-4">
                  {productHistory.historial.ventas.map((item, index) => (
                    <Card key={index}>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">Venta #{item.referencia}</p>
                            <p className="text-sm text-muted-foreground">
                              Cliente: {item.cliente}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(item.fecha).toLocaleDateString('es-ES')}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-blue-600">
                              -{item.cantidad} unidades
                            </p>
                            <p className="text-sm text-muted-foreground">
                              ${item.subtotal.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>
              </Tabs>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
