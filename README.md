# LegacyAI OS

<div align="center">
  <img src="/public/newlogo.png" alt="LegacyAI OS Logo" width="200"/>

  **Development Based Computing**

  [![Next.js](https://img.shields.io/badge/Next.js-14.0-black)](https://nextjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.0-06B6D4)](https://tailwindcss.com/)
  [![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
</div>

## 🚀 Overview

LegacyAI OS is a web-based operating system that brings desktop computing to the browser. Built with Next.js 14 and TypeScript, it provides a full-featured desktop environment with AI-powered applications, all running in your web browser.

## ✨ Features

### Desktop Environment
- 🖼️ **Customizable Themes** - Six beautiful themes including Legacy, Warm, Cool, Midnight, Matcha, and Taro
- 🪟 **Window Management** - Draggable, resizable windows with snap-to-edge functionality
- 🎨 **Dynamic Wallpapers** - Choose from gradient backgrounds or custom images
- 🎯 **Smart Window Positioning** - Automatic window arrangement and management

### Applications

#### 🤖 AI Chat
- Multi-provider support (OpenAI, Anthropic, OpenRouter)
- Tool calling and function execution
- Model Context Protocol (MCP) support
- Streaming responses with real-time updates

#### 🧠 Agent Studio
- Design and deploy reusable AI agents
- Custom prompt engineering
- Agent duplication and tuning

#### ⚙️ Automation Studio
- Visual workflow builder
- Multi-step automation pipelines
- Runbook-style execution

#### 💾 Database Browser
- Supabase integration
- SQL query editor
- Visual data exploration
- Table management

#### 📝 Code Editor
- Monaco editor (VS Code engine)
- Syntax highlighting
- AI-assisted coding
- Multiple language support

#### 📁 File Manager
- Project file browsing
- Preview capabilities
- Asset management
- Drag-and-drop support

#### 🎨 Prompt Studio
- Structured prompt experimentation
- Response schema validation
- Template management

#### 🌐 Web Browser
- Proxy-based external site access
- Three viewing modes (Standard, Reader, Source)
- Bookmarks management
- Security indicators

#### 💻 Terminal
- WebContainer-powered terminal
- Browser-based command execution
- Package management
- File system access

#### 🛠️ Tool Registry
- Internal tool documentation
- API management
- Integration configuration

#### ⚙️ Settings & Preferences
- System preferences
- Theme customization
- Wallpaper selection
- Window chrome options

## 🛠️ Technology Stack

- **Framework**: Next.js 14 with Turbopack
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Database**: Supabase
- **AI Integration**: OpenAI, Anthropic, OpenRouter
- **Authentication**: Supabase Auth
- **Payment**: Stripe (optional)
- **Rate Limiting**: Upstash Redis

## 📦 Installation

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase account (for database features)
- API keys for AI providers (optional)

### Setup

1. Clone the repository:
```bash
git clone https://github.com/CaptainPhantasy/LegacyAIOS.git
cd LegacyAIOS
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your configuration:
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key

# AI Providers (optional)
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
OPENROUTER_API_KEY=your_openrouter_key

# Other configurations
ENCRYPTION_KEY=your_32_byte_hex_key
```

4. Run the development server:
```bash
npm run dev
```

Open [http://localhost:3847](http://localhost:3847) in your browser.

## 🚀 Deployment

### Vercel (Recommended)
```bash
npm run build
vercel --prod
```

### Docker
```bash
docker build -t legacyai-os .
docker run -p 3847:3847 legacyai-os
```

## 📝 Development

### Commands
```bash
# Development
npm run dev          # Start dev server with Turbopack

# Type checking
npm run type-check   # Run TypeScript compiler

# Linting
npm run lint        # Run ESLint

# Testing
npm test           # Run tests
npm run test:watch # Watch mode

# Building
npm run build      # Production build
npm start          # Start production server
```

### Project Structure
```
LegacyAI-OS/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   └── apps/              # Application pages
├── components/            # React components
│   ├── apps/             # App-specific components
│   ├── desktop/          # Desktop environment
│   └── icons/            # Icon components
├── lib/                   # Utilities and libraries
│   ├── ai/               # AI integration
│   ├── billing/          # Payment processing
│   ├── database/         # Database utilities
│   └── execution/        # Code execution
├── public/               # Static assets
└── styles/              # Global styles
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- UI components from [Tailwind CSS](https://tailwindcss.com/)
- Icons from [Lucide](https://lucide.dev/)
- Monaco Editor from [Microsoft](https://microsoft.github.io/monaco-editor/)

## 📞 Support

For support, email support@legacyai.space or open an issue on GitHub.

## 🔗 Links

- [Website](https://legacyai.space)
- [Documentation](https://docs.legacyai.space)
- [GitHub](https://github.com/CaptainPhantasy/LegacyAIOS)

---

<div align="center">
  Made with ❤️ by the LegacyAI Team
</div>