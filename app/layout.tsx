import type { Metadata, Viewport } from 'next'
import { Rubik, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const rubik = Rubik({ 
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({ 
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Focus OS | Premium Productivity Workspace',
  description: 'A premium infinite canvas workspace for managing tasks, tracking progress, and maintaining focus. Experience Apple-level UI/UX design with smooth animations and professional performance.',
  keywords: ['productivity', 'task management', 'focus', 'workspace', 'infinite canvas'],
}

export const viewport: Viewport = {
  themeColor: '#0f0f0f',
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark bg-background scroll-smooth">
      <body className={`${rubik.variable} ${jetbrainsMono.variable} font-sans antialiased`} suppressHydrationWarning>
        {children}
      </body>
    </html>
  )
}
