import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET - Obtener todos los ingresos
export async function GET(req: NextRequest) {
  try {
    const ingresos = await db.inboundReceipt.findMany({
      where: { active: true },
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
        supplier: {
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

    return NextResponse.json({ ingresos })

  } catch (error) {
    console.error('Error al obtener ingresos:', error)
    return NextResponse.json(
      { error: 'Error al obtener ingresos' },
      { status: 500 }
    )
  }
}

// POST - Crear un nuevo ingreso
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { reference, supplierId, items, notes } = body

    if (!reference || !supplierId || !items || items.length === 0) {
      return NextResponse.json(
        { error: 'Referencia, proveedor e items son requeridos' },
        { status: 400 }
      )
    }

    // Usar una transacción para asegurar la consistencia
    const result = await db.$transaction(async (tx) => {
      // Crear la operación
      const operation = await tx.operation.create({
        data: {
          type: 'INBOUND',
          reference,
          date: new Date(),
          total: 0, // Se actualizará después
          notes
        }
      })

      // Crear el ingreso
      const inboundReceipt = await tx.inboundReceipt.create({
        data: {
          operationId: operation.id,
          supplierId
        }
      })

      let total = 0

      // Crear los items del ingreso y actualizar el stock
      for (const item of items) {
        const subtotal = item.quantity * item.unitPrice
        total += subtotal

        // Crear el item del ingreso
        await tx.inboundItem.create({
          data: {
            inboundReceiptId: inboundReceipt.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal
          }
        })

        // Actualizar el stock del producto
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity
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
      return await tx.inboundReceipt.findUnique({
        where: { id: inboundReceipt.id },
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
          supplier: {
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

    return NextResponse.json({ ingreso: result }, { status: 201 })

  } catch (error: any) {
    console.error('Error al crear ingreso:', error)
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Ya existe una operación con esa referencia' },
        { status: 400 }
      )
    }
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Proveedor o producto no encontrado' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: 'Error al crear ingreso' },
      { status: 500 }
    )
  }
}
