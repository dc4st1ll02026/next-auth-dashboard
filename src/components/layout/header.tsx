'use client'

import { Button } from '@/components/ui/button'
import { LogOut, User } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/use-toast'

interface HeaderProps {
  userName?: string
}

export function Header({ userName = 'Usuario' }: HeaderProps) {
  const router = useRouter()
  const { toast } = useToast()

  const handleLogout = () => {
    // Eliminar la sesión del localStorage
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    
    toast({
      title: "Sesión cerrada",
      description: "Has cerrado sesión exitosamente",
    })
    
    router.push('/login')
  }

  return (
    <header className="border-b bg-background">
      <div className="flex h-16 items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">
            Bienvenido, <span className="font-medium text-foreground">{userName}</span>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Cerrar Sesión
          </Button>
        </div>
      </div>
    </header>
  )
}
