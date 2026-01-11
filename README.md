# IPSUM - Sistema de Gestión Financiera

Sistema de control de gastos e ingresos para proyectos de construcción.

## Requisitos

- Node.js 18 o superior
- npm o yarn

## Instalación

1. Descarga y descomprime el proyecto

2. Abre una terminal en la carpeta del proyecto

3. Instala las dependencias:

```bash
npm install
```

4. Ejecuta el proyecto en modo desarrollo:

```bash
npm run dev
```

5. Abre tu navegador en: http://localhost:3000

## Estructura del Proyecto

```
├── app/
│   ├── page.tsx           # Dashboard principal
│   ├── layout.tsx         # Layout general
│   ├── globals.css        # Estilos globales
│   ├── movimientos/       # Gestión de movimientos
│   ├── plantillas/        # CRUD de plantillas
│   ├── graficos/          # Estadísticas y gráficos
│   └── proyectos/         # Gestión de proyectos
├── components/
│   └── app-header.tsx     # Header reutilizable
├── lib/
│   └── data.ts            # Datos de ejemplo
└── package.json
```

## Tecnologías

- Next.js 14
- React 18
- Tailwind CSS 3
- DaisyUI 4
- TypeScript

## Despliegue en Vercel

1. Sube el proyecto a GitHub
2. Conecta el repositorio en vercel.com
3. Vercel detectará automáticamente la configuración
