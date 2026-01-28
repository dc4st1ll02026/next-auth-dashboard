import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Importar bcryptjs de forma que funcione con Node.js
import bcrypt from 'bcryptjs'

export async function POST() {
  try {
    // Verificar si ya existe el administrador
    const existingAdmin = await db.user.findUnique({
      where: { username: 'administrador' }
    })

    if (existingAdmin) {
      return NextResponse.json({ message: 'El administrador ya existe' })
    }

    // Crear hash de la contraseña
    const hashedPassword = await bcrypt.hash('123456', 10)

    // Crear usuario administrador
    const admin = await db.user.create({
      data: {
        username: 'administrador',
        password: hashedPassword,
        name: 'Administrador',
        role: 'ADMIN',
        active: true
      }
    })

    const { password: _, ...adminWithoutPassword } = admin

    return NextResponse.json({
      message: 'Administrador creado exitosamente',
      user: adminWithoutPassword
    })

  } catch (error) {
    console.error('Seed error:', error)
    return NextResponse.json(
      { error: 'Error al crear el administrador' },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const users = await db.user.findMany({
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        active: true,
        createdAt: true
      }
    })

    return NextResponse.json({ users })

  } catch (error) {
    console.error('Get users error:', error)
    return NextResponse.json(
      { error: 'Error al obtener usuarios' },
      { status: 500 }
    )
  }
}
