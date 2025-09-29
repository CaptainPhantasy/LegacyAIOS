import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/components/auth-provider'
import { WorkspaceChrome } from '@/components/workspace-chrome'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'LegacyAI OS',
  description: 'AI-powered operating system',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="bg-slate-950">
      <body className={`${inter.className} bg-slate-950 text-slate-100`}>
        <AuthProvider>
          <WorkspaceChrome>
            {children}
          </WorkspaceChrome>
        </AuthProvider>
      </body>
    </html>
  )
}
