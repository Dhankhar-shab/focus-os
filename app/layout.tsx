import type { Metadata, Viewport } from 'next'
import { JetBrains_Mono } from 'next/font/google'
import './globals.css'

const jetbrainsMono = JetBrains_Mono({ 
  subsets: ['latin'],
  variable: '--font-mono'
})

export const metadata: Metadata = {
  title: 'FOCUS OS | Infinite Workspace',
  description: 'Interactive pegboard workspace with infinite canvas for productivity. Organize your tasks, track progress, and stay focused with a mindmap-style interface.',
}

export const viewport: Viewport = {
  themeColor: '#0a0a0a',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${jetbrainsMono.variable} font-mono antialiased`} suppressHydrationWarning>
        {children}
      </body>
    </html>
  )
}
