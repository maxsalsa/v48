import type React from "react"
import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "IPSUM - Sistema de Gestión Financiera",
  description: "Control de gastos e ingresos para proyectos de construcción",
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" data-theme="light">
      <body>{children}</body>
    </html>
  )
}
