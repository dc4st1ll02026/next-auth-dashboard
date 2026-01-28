import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET - Obtener reportes de stock
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const categoriaId = searchParams.get('categoriaId')

    const where: any = { active: true }
    if (categoriaId) {
      where.categoryId = categoriaId
    }

    // Obtener productos con stock
    const productos = await db.product.findMany({
      where,
      include: {
        category: true
      },
      orderBy: { name: 'asc' }
    })

    // Obtener totales
    const totalStock = await db.product.aggregate({
      where,
      _sum: { stock: true },
      _count: true
    })

    // Productos con stock bajo
    const lowStockProducts = await db.product.findMany({
      where: {
        ...where,
        stock: { lt: 10 }
      },
      include: {
        category: true
      }
    })

    return NextResponse.json({
      productos,
      totales: {
        totalStock: totalStock._sum.stock || 0,
        totalProductos: totalStock._count,
        lowStockCount: lowStockProducts.length
      },
      lowStockProducts
    })

  } catch (error) {
    console.error('Error al obtener reporte de stock:', error)
    return NextResponse.json(
      { error: 'Error al obtener reporte de stock' },
      { status: 500 }
    )
  }
}
