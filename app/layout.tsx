import type React from "react"
import type { Metadata } from "next"
import { buildSoftwareApplicationJsonLd } from "@/lib/safeExport.mjs"
import "./globals.css"

const appJsonLd = buildSoftwareApplicationJsonLd({
  name: "IPSUM — Sistema de Gestión Financiera para Construcción (v48)",
  url: "https://v48-pi.vercel.app",
  description:
    "Control de gastos, ingresos, plantillas de partidas y rentabilidad para proyectos de construcción.",
  featureList: [
    "Balance financiero mensual y anual de obra",
    "Registro de movimientos, proyectos y plantillas reutilizables",
    "Gráficos ejecutivos y exportación segura CSV / %PDF-1.4 con sello SHA-256",
  ],
})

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
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }}
        />
        {children}
      </body>
    </html>
  )
}
