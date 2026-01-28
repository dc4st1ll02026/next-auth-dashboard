import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET - Obtener todas las ventas
export async function GET(req: NextRequest) {
  try {
    const ventas = await db.sale.findMany({
      include: {
        operation: {
          select: {
            id: true,
            type: true,
            reference: true,
            date: true,
            total: true,
            notes: true
          }
        },
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true
              }
            }
          }
        }
      },
      orderBy: {
        operation: {
          date: 'desc'
        }
      }
    })

    return NextResponse.json({ ventas })

  } catch (error) {
    console.error('Error al obtener ventas:', error)
    return NextResponse.json(
      { error: 'Error al obtener ventas' },
      { status: 500 }
    )
  }
}

// POST - Crear una nueva venta
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { reference, customerId, items, notes } = body

    if (!reference || !customerId || !items || items.length === 0) {
      return NextResponse.json(
        { error: 'Referencia, cliente e items son requeridos' },
        { status: 400 }
      )
    }

    // Verificar que haya stock disponible para todos los productos
    for (const item of items) {
      const product = await db.product.findUnique({
        where: { id: item.productId }
      })

      if (!product) {
        return NextResponse.json(
          { error: `Producto con ID ${item.productId} no encontrado` },
          { status: 404 }
        )
      }

      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `No hay suficiente stock para el producto ${product.name}. Stock disponible: ${product.stock}, Solicitado: ${item.quantity}` },
          { status: 400 }
        )
      }
    }

    // Usar una transacción para asegurar la consistencia
    const result = await db.$transaction(async (tx) => {
      // Crear la operación
      const operation = await tx.operation.create({
        data: {
          type: 'OUTBOUND',
          reference,
          date: new Date(),
          total: 0, // Se actualizará después
          notes
        }
      })

      // Crear la venta
      const sale = await tx.sale.create({
        data: {
          operationId: operation.id,
          customerId
        }
      })

      let total = 0

      // Crear los items de la venta y actualizar el stock
      for (const item of items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId }
        })

        if (!product) {
          throw new Error(`Producto no encontrado: ${item.productId}`)
        }

        const subtotal = product.price * item.quantity
        total += subtotal

        // Crear el item de la venta
        await tx.saleItem.create({
          data: {
            saleId: sale.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: product.price,
            subtotal
          }
        })

        // Actualizar el stock del producto
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity
            }
          }
        })
      }

      // Actualizar el total de la operación
      await tx.operation.update({
        where: { id: operation.id },
        data: { total }
      })

      // Retornar el resultado completo
      return await tx.sale.findUnique({
        where: { id: sale.id },
        include: {
          operation: {
            select: {
              id: true,
              type: true,
              reference: true,
              date: true,
              total: true,
              notes: true
            }
          },
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true
            }
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true
                }
              }
            }
          }
        }
      })
    })

    return NextResponse.json({ venta: result }, { status: 201 })

  } catch (error: any) {
    console.error('Error al crear venta:', error)
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Ya existe una operación con esa referencia' },
        { status: 400 }
      )
    }
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Cliente o producto no encontrado' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Error al crear venta' },
      { status: 500 }
    )
  }
}
