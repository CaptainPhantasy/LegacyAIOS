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

LegacyAI OS is a web-based operating system that brings desktop computing to the browser. Built with Next.js 14 and TypeScript, it provides a full-featured desktop environment with 32 AI-powered applications, all running in your web browser.

**Latest Update (Phase 3 & 4 Complete)**: Now featuring 32 fully integrated applications including AI Chat, Agent Studio, Automation, Database Browser, and 28 more specialized tools for productivity, development, and system management.

## ✨ Features

### Desktop Environment
- 🖼️ **Customizable Themes** - Six beautiful themes including Legacy, Warm, Cool, Midnight, Matcha, and Taro
- 🪟 **Window Management** - Draggable, resizable windows with snap-to-edge functionality
- 🎨 **Dynamic Wallpapers** - Choose from gradient backgrounds or custom images
- 🎯 **Smart Window Positioning** - Automatic window arrangement and management

### Applications (32 Total)

#### 🤖 AI & Automation (5 apps)
- **AI Chat** - Multi-provider AI assistant with tool calling and MCP support
- **Agent Studio** - Design and deploy reusable AI agents
- **Prompt Studio** - Experiment with structured prompts and schemas
- **Automation Studio** - Visual workflow builder with multi-step pipelines
- **Tool Registry** - Document and manage internal tools

#### 💻 Development & Data (3 apps)
- **Code Editor** - Monaco editor with AI-assisted coding
- **Database Browser** - Supabase integration with SQL query editor
- **Terminal** - WebContainer-powered browser terminal

#### 📁 Files & Content (5 apps)
- **File Manager** - Project file browsing with preview
- **File Explorer** - WebContainer filesystem tree view
- **Image Viewer** - View images with AI-powered analysis
- **Video Player** - HTML5 video with subtitles and custom controls
- **Music Player** - Audio player with playlist support

#### 📝 Productivity (5 apps)
- **Calendar** - Events with AI natural language creation
- **Tasks** - Task management with smart due dates
- **Notes** - Rich text note-taking with tagging
- **Notepad** - Lightweight plain text editor
- **Markdown Viewer** - Live markdown preview with GFM support

#### 💬 Communication (3 apps)
- **Chat** - Real-time messaging with channels
- **Email** - Email client with AI smart replies
- **Contacts** - Contact management with AI enhancements

#### 🔧 Utilities (6 apps)
- **Calculator** - Scientific calculator with AI natural language math
- **Clock** - World clock, timer, stopwatch, and alarms
- **Weather** - Current conditions and 5-day forecast
- **Voice Recorder** - Audio recording with AI transcription
- **Screenshot Tool** - Capture and annotate screenshots
- **Web Browser** - Proxy-based browsing with multiple view modes

#### ⚙️ System (5 apps)
- **System Monitor** - Real-time CPU, memory, network monitoring
- **Process Manager** - View and manage running applications
- **System Preferences** - Theme, wallpaper, and layout customization
- **Workspace Settings** - Billing, credits, and API key management
- **App Store** - Discover and manage applications
- **Help** - Documentation, shortcuts, and AI-powered help

## 🎯 Phase 3 & 4 Completion Highlights

### New Capabilities Added
- **17 New Applications** - Expanded from 15 to 32 total apps
- **Event Bus System** - Type-safe inter-app communication
- **Enhanced AI Integration** - Natural language support across 12+ apps
- **WebContainer Integration** - Browser-based code execution
- **Real-time Features** - Chat, presence, and live updates
- **Advanced UI** - Drag-and-drop, multi-view, rich text editing

### Architecture Improvements
- Global Event Bus for app communication
- Unified AI provider abstraction
- WebContainer filesystem integration
- Modular app architecture
- Type-safe event system
- Performance optimizations

### Known Limitations
- **Maps App**: Temporarily disabled (Turbopack/Leaflet CSS compatibility)
- **PDF Viewer**: Temporarily disabled (Turbopack/PDF.js compatibility)

Both will be re-enabled when Turbopack compatibility is resolved.

## 🛠️ Technology Stack

- **Framework**: Next.js 14 with Turbopack
- **Language**: TypeScript 5.0
- **Styling**: Tailwind CSS 3.0
- **State Management**: Zustand
- **Database**: Supabase (PostgreSQL)
- **AI Integration**: OpenAI, Anthropic Claude, OpenRouter
- **Code Editor**: Monaco Editor (VS Code engine)
- **Terminal**: WebContainer (StackBlitz)
- **Real-time**: Supabase Realtime
- **Authentication**: Supabase Auth
- **Payment**: Stripe (optional, disabled in beta)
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

Keep these values in local or deployment environment configuration only. Never
commit provider keys, database credentials, or generated environment files.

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
├── app/                      # Next.js app directory
│   ├── api/                 # API routes
│   │   ├── ai/             # AI provider endpoints
│   │   ├── auth/           # Authentication
│   │   ├── billing/        # Stripe integration
│   │   └── db/             # Database operations
│   └── apps/                # Application pages (32 apps)
├── components/              # React components
│   ├── apps/               # App-specific components
│   ├── desktop/            # Desktop environment & window manager
│   └── icons/              # Icon components
├── lib/                     # Utilities and libraries
│   ├── ai/                 # AI integration layer
│   ├── billing/            # Payment processing
│   ├── database/           # Database utilities
│   ├── events/             # Event Bus system
│   ├── execution/          # WebContainer integration
│   └── webcontainer/       # Terminal execution
├── docs/                    # Documentation
│   └── APPS.md             # Comprehensive app documentation
├── tests/                   # Test suites
│   └── e2e/                # End-to-end tests
├── public/                  # Static assets
└── styles/                 # Global styles
```

## 📚 Documentation

- **[App Documentation](docs/APPS.md)** - Comprehensive guide to all 32 applications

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
