# LegacyAI OS Applications

Comprehensive documentation for all 32 applications in LegacyAI OS.

## Table of Contents

- [AI Applications](#ai-applications)
  - [AI Chat](#ai-chat)
  - [Agent Studio](#agent-studio)
  - [Prompt Studio](#prompt-studio)
- [Automation](#automation)
  - [Automation Studio](#automation-studio)
  - [Tool Registry](#tool-registry)
- [Data & Development](#data--development)
  - [Database Browser](#database-browser)
  - [Code Editor](#code-editor)
  - [Terminal](#terminal)
- [Files & Content](#files--content)
  - [File Explorer](#file-explorer)
  - [File Manager](#file-manager)
  - [Image Viewer](#image-viewer)
  - [Markdown Viewer](#markdown-viewer)
  - [Video Player](#video-player)
  - [Music Player](#music-player)
- [Communication](#communication)
  - [Chat](#chat)
  - [Email](#email)
  - [Contacts](#contacts)
- [Productivity](#productivity)
  - [Calendar](#calendar)
  - [Tasks](#tasks)
  - [Notes](#notes)
  - [Notepad](#notepad)
- [Utilities](#utilities)
  - [Calculator](#calculator)
  - [Clock](#clock)
  - [Weather](#weather)
  - [Voice Recorder](#voice-recorder)
  - [Screenshot Tool](#screenshot-tool)
- [System](#system)
  - [System Monitor](#system-monitor)
  - [Process Manager](#process-manager)
  - [System Preferences](#system-preferences)
  - [Workspace Settings](#workspace-settings)
  - [App Store](#app-store)
  - [Help](#help)
- [Internet](#internet)
  - [Web Browser](#web-browser)

---

## AI Applications

### AI Chat

**Category**: AI
**Icon**: Bot
**Window Size**: 1100×720px

#### Purpose
Multi-provider AI assistant with tool calling capabilities and Model Context Protocol (MCP) support.

#### Key Features
- **Multi-Provider Support**: OpenAI, Anthropic (Claude), OpenRouter
- **Tool Calling**: Execute functions and interact with system tools
- **Streaming Responses**: Real-time AI responses with token streaming
- **Model Context Protocol**: MCP integration for enhanced context
- **Conversation History**: Persistent chat history
- **Model Selection**: Switch between different AI models
- **System Prompts**: Customize AI behavior

#### AI Capabilities
- Natural language understanding
- Function calling and tool use
- Multi-turn conversations
- Context-aware responses
- Token usage tracking

#### Keyboard Shortcuts
- `Cmd/Ctrl + Enter` - Send message
- `Cmd/Ctrl + K` - Clear conversation
- `Cmd/Ctrl + ,` - Open settings

#### Integration Points
- Event Bus: Emits `ai.response` events
- WebContainer: Can execute terminal commands via tools
- File System: Can read/write files through MCP

---

### Agent Studio

**Category**: Workspace
**Icon**: Bot
**Window Size**: 1280×720px

#### Purpose
Design, duplicate, and tune reusable AI agents with custom prompts and configurations.

#### Key Features
- **Agent Builder**: Visual interface for creating AI agents
- **Template Library**: Pre-built agent templates
- **Agent Duplication**: Clone and modify existing agents
- **Configuration Management**: Fine-tune agent parameters
- **Agent Testing**: Test agents before deployment
- **Version Control**: Track agent changes

#### AI Capabilities
- Custom system prompts
- Model selection per agent
- Temperature and parameter tuning
- Tool assignment
- Context window management

#### Keyboard Shortcuts
- `Cmd/Ctrl + N` - New agent
- `Cmd/Ctrl + S` - Save agent
- `Cmd/Ctrl + T` - Test agent

#### Integration Points
- Event Bus: Emits `agent.created`, `agent.updated` events
- Tool Registry: Access to system tools
- AI Chat: Deploy agents for testing

---

### Prompt Studio

**Category**: AI
**Icon**: FileText
**Window Size**: 1280×760px

#### Purpose
Experiment with structured prompts and response schemas for AI development.

#### Key Features
- **Prompt Templates**: Create reusable prompt templates
- **Schema Validation**: JSON schema for response validation
- **Variable Substitution**: Dynamic prompt variables
- **Response Testing**: Test prompts with different models
- **Export/Import**: Share prompt configurations
- **Version History**: Track prompt iterations

#### AI Capabilities
- Structured output validation
- Multi-model testing
- Response comparison
- Token estimation
- Cost calculation

#### Keyboard Shortcuts
- `Cmd/Ctrl + Enter` - Run prompt
- `Cmd/Ctrl + S` - Save template
- `Cmd/Ctrl + E` - Export template

#### Integration Points
- AI Chat: Use prompts in conversations
- Agent Studio: Import prompts for agents
- Event Bus: Emits `prompt.executed` events

---

## Automation

### Automation Studio

**Category**: Automation
**Icon**: Workflow
**Window Size**: 1400×800px

#### Purpose
Author multi-step workflows and runbook-style automations with visual builder.

#### Key Features
- **Visual Workflow Builder**: Drag-and-drop interface
- **Multi-Step Pipelines**: Chain multiple actions
- **Conditional Logic**: If/then/else branching
- **Error Handling**: Retry and fallback mechanisms
- **Scheduling**: Time-based automation triggers
- **Manual Triggers**: On-demand execution
- **Workflow Library**: Pre-built automation templates

#### AI Capabilities
- Natural language workflow creation
- AI-powered step suggestions
- Intelligent error recovery
- Workflow optimization recommendations

#### Keyboard Shortcuts
- `Cmd/Ctrl + N` - New workflow
- `Cmd/Ctrl + R` - Run workflow
- `Cmd/Ctrl + S` - Save workflow

#### Integration Points
- Event Bus: Listens to all events for triggers
- Tool Registry: Access to system tools
- WebContainer: Execute code in workflows
- AI Chat: Natural language workflow creation

---

### Tool Registry

**Category**: Automation
**Icon**: Wrench
**Window Size**: 1100×700px

#### Purpose
Register and document internal tools used by automations and AI agents.

#### Key Features
- **Tool Catalog**: Browseable tool directory
- **Schema Documentation**: JSON schema for each tool
- **Example Payloads**: Usage examples
- **Tool Testing**: Test tools with sample data
- **Access Control**: Tool permission management
- **API Documentation**: Auto-generated docs

#### AI Capabilities
- AI-powered tool discovery
- Automatic schema generation
- Natural language tool search
- Usage pattern analysis

#### Keyboard Shortcuts
- `Cmd/Ctrl + F` - Search tools
- `Cmd/Ctrl + N` - Register new tool
- `Cmd/Ctrl + T` - Test tool

#### Integration Points
- AI Chat: Tools available for function calling
- Automation Studio: Tools available in workflows
- Agent Studio: Tools assignable to agents
- Event Bus: Emits `tool.registered`, `tool.executed` events

---

## Data & Development

### Database Browser

**Category**: Data
**Icon**: Database
**Window Size**: 1280×760px

#### Purpose
Inspect Supabase tables, run SQL queries, and visualize data relationships.

#### Key Features
- **Table Explorer**: Browse database schema
- **SQL Editor**: Write and execute queries
- **Data Viewer**: Tabular data display with pagination
- **Query History**: Track executed queries
- **Export Data**: CSV/JSON export
- **Visual Schema**: Database relationship diagrams
- **Row Level Security**: RLS policy viewer

#### AI Capabilities
- Natural language to SQL translation
- Query optimization suggestions
- Schema analysis
- Data insights generation

#### Keyboard Shortcuts
- `Cmd/Ctrl + Enter` - Execute query
- `Cmd/Ctrl + S` - Save query
- `Cmd/Ctrl + E` - Export results

#### Integration Points
- Supabase: Direct database connection
- Event Bus: Emits `query.executed` events
- AI Chat: Natural language queries

---

### Code Editor

**Category**: Development
**Icon**: Code
**Window Size**: 1280×760px

#### Purpose
Monaco-powered code editor with syntax highlighting and AI assistance.

#### Key Features
- **Monaco Editor**: VS Code engine
- **Syntax Highlighting**: 100+ languages
- **IntelliSense**: Code completion
- **Multi-File Support**: Tab-based editing
- **Find & Replace**: Advanced search
- **Code Formatting**: Auto-formatting
- **Diff Viewer**: Compare changes

#### AI Capabilities
- AI code completion
- Code explanation
- Bug detection
- Refactoring suggestions
- Documentation generation

#### Keyboard Shortcuts
- `Cmd/Ctrl + S` - Save file
- `Cmd/Ctrl + F` - Find
- `Cmd/Ctrl + /` - Toggle comment
- `Cmd/Ctrl + Space` - Trigger autocomplete

#### Integration Points
- WebContainer: Read/write files
- File Manager: File navigation
- Terminal: Execute code
- Event Bus: Emits `file.saved` events

---

### Terminal

**Category**: Development
**Icon**: Terminal
**Window Size**: 1120×680px

#### Purpose
Browser-based terminal powered by WebContainer for executing commands.

#### Key Features
- **WebContainer**: In-browser Node.js runtime
- **Package Management**: npm/yarn support
- **File System Access**: Full filesystem operations
- **Command History**: Up/down arrow navigation
- **Tab Completion**: Path and command completion
- **Multiple Instances**: Multiple terminal windows
- **Command Blocking**: Security restrictions on dangerous commands

#### AI Capabilities
- AI command suggestions
- Error explanation
- Command translation (natural language to shell)

#### Keyboard Shortcuts
- `Ctrl + C` - Cancel command
- `Ctrl + L` - Clear screen
- `Up/Down` - Command history
- `Tab` - Autocomplete

#### Integration Points
- WebContainer: Direct container access
- File Explorer: Navigate filesystem
- Code Editor: Open files
- Event Bus: Emits `command.executed` events

---

## Files & Content

### File Explorer

**Category**: Files
**Icon**: FolderTree
**Window Size**: 800×600px

#### Purpose
Browse WebContainer filesystem with tree view and file operations.

#### Key Features
- **Tree View**: Hierarchical file browser
- **File Operations**: Create, rename, delete
- **Folder Navigation**: Expandable tree structure
- **File Preview**: Quick file content preview
- **Search**: Find files by name
- **Drag & Drop**: Move files between folders
- **Context Menu**: Right-click operations

#### AI Capabilities
- AI-powered file organization
- Smart file naming suggestions
- Duplicate detection

#### Keyboard Shortcuts
- `Cmd/Ctrl + N` - New file/folder
- `Delete` - Delete selected
- `F2` - Rename
- `Cmd/Ctrl + F` - Search

#### Integration Points
- WebContainer: Filesystem access
- Code Editor: Open files for editing
- Terminal: Navigate to folder
- Event Bus: Emits `file.created`, `file.deleted` events

---

### File Manager

**Category**: Files
**Icon**: Folder
**Window Size**: 1200×720px

#### Purpose
Browse project files, preview content, and manage assets with advanced features.

#### Key Features
- **Grid/List View**: Multiple view modes
- **File Preview**: Image, text, markdown preview
- **Bulk Operations**: Multi-select and batch actions
- **Sorting & Filtering**: Advanced file organization
- **Favorites**: Bookmark frequently used files
- **Recent Files**: Access history
- **File Properties**: Size, modified date, permissions

#### AI Capabilities
- AI file categorization
- Content-based search
- Smart recommendations

#### Keyboard Shortcuts
- `Cmd/Ctrl + A` - Select all
- `Space` - Quick preview
- `Cmd/Ctrl + C/V` - Copy/paste
- `Cmd/Ctrl + F` - Search

#### Integration Points
- WebContainer: Filesystem access
- Image Viewer: Open images
- Video Player: Open videos
- Event Bus: Emits `file.opened` events

---

### Image Viewer

**Category**: Utilities
**Icon**: Image
**Window Size**: 800×700px

#### Purpose
View and analyze images with AI-powered object detection and description.

#### Key Features
- **Image Display**: High-quality image rendering
- **Zoom Controls**: Zoom in/out, fit to window
- **Pan**: Click and drag to pan
- **Rotation**: Rotate images
- **Image Info**: Dimensions, size, format
- **Slideshow**: Browse multiple images
- **Export**: Save processed images

#### AI Capabilities
- Object detection
- Image description generation
- Scene understanding
- Text extraction (OCR)
- Content moderation

#### Keyboard Shortcuts
- `+/-` - Zoom in/out
- `0` - Reset zoom
- `R` - Rotate
- `Left/Right` - Previous/Next image

#### Integration Points
- File Manager: Open from file browser
- AI Chat: Analyze images with AI
- Event Bus: Emits `image.loaded` events

---

### Markdown Viewer

**Category**: Utilities
**Icon**: FileText
**Window Size**: 900×700px

#### Purpose
Preview markdown files with live rendering, GitHub Flavored Markdown support, and syntax highlighting.

#### Key Features
- **Live Preview**: Real-time markdown rendering
- **GFM Support**: GitHub Flavored Markdown
- **Syntax Highlighting**: Code blocks with language detection
- **Table of Contents**: Auto-generated TOC
- **Dark/Light Theme**: Theme-aware rendering
- **Export HTML**: Export as HTML file
- **Print**: Print formatted document

#### AI Capabilities
- AI markdown generation
- Content summarization
- Format improvement suggestions

#### Keyboard Shortcuts
- `Cmd/Ctrl + P` - Print
- `Cmd/Ctrl + E` - Export HTML
- `Cmd/Ctrl + R` - Refresh

#### Integration Points
- File Manager: Open markdown files
- Code Editor: Edit markdown source
- Event Bus: Emits `markdown.rendered` events

---

### Video Player

**Category**: Utilities
**Icon**: Video
**Window Size**: 800×600px

#### Purpose
HTML5 video player with custom controls, subtitles, and playback features.

#### Key Features
- **Video Playback**: MP4, WebM, OGG support
- **Custom Controls**: Play, pause, seek, volume
- **Fullscreen**: Immersive viewing mode
- **Playback Speed**: 0.25x to 2x speed
- **Subtitles**: SRT/VTT subtitle support
- **Keyboard Controls**: Comprehensive shortcuts
- **Picture-in-Picture**: PiP mode support

#### AI Capabilities
- AI-powered subtitle generation
- Scene detection
- Content summarization
- Automatic chapter detection

#### Keyboard Shortcuts
- `Space` - Play/pause
- `F` - Fullscreen
- `M` - Mute/unmute
- `Left/Right` - Seek ±10s
- `Up/Down` - Volume ±10%

#### Integration Points
- File Manager: Open video files
- Event Bus: Emits `video.playing`, `video.ended` events

---

### Music Player

**Category**: Utilities
**Icon**: Music
**Window Size**: 400×500px

#### Purpose
HTML5 audio player with playlist support, custom controls, and visualization.

#### Key Features
- **Audio Playback**: MP3, WAV, OGG support
- **Playlist Management**: Create and manage playlists
- **Shuffle & Repeat**: Playback modes
- **Volume Control**: Master volume adjustment
- **Progress Bar**: Seek to any position
- **Now Playing**: Current track display
- **Queue Management**: Upcoming tracks

#### AI Capabilities
- AI-powered playlist generation
- Music recommendation
- Genre classification
- Mood detection

#### Keyboard Shortcuts
- `Space` - Play/pause
- `N` - Next track
- `P` - Previous track
- `S` - Shuffle toggle
- `R` - Repeat toggle

#### Integration Points
- File Manager: Import music files
- Event Bus: Emits `track.playing`, `track.ended` events

---

## Communication

### Chat

**Category**: Internet
**Icon**: MessageSquare
**Window Size**: 500×700px

#### Purpose
Real-time messaging within LegacyAI OS with channels and presence indicators.

#### Key Features
- **Real-time Messaging**: Instant message delivery
- **Channels**: Public and private channels
- **Direct Messages**: One-on-one conversations
- **Presence Indicators**: Online/offline status
- **Typing Indicators**: See when others are typing
- **Message History**: Persistent chat history
- **File Sharing**: Share files in chat

#### AI Capabilities
- AI message suggestions
- Sentiment analysis
- Smart replies
- Message translation

#### Keyboard Shortcuts
- `Enter` - Send message
- `Shift + Enter` - New line
- `Cmd/Ctrl + K` - Quick channel switch

#### Integration Points
- Supabase Realtime: Real-time sync
- Event Bus: Emits `message.sent`, `message.received` events

---

### Email

**Category**: Internet
**Icon**: Mail
**Window Size**: 900×700px

#### Purpose
Email client with inbox, compose, and AI-powered smart replies.

#### Key Features
- **Inbox**: View and organize emails
- **Compose**: Rich text email composition
- **Folders**: Organize with folders/labels
- **Search**: Full-text email search
- **Attachments**: Send and receive files
- **Templates**: Email templates
- **Filters**: Auto-sorting rules

#### AI Capabilities
- Smart reply suggestions
- Email summarization
- Priority inbox (AI sorting)
- Spam detection
- Auto-categorization

#### Keyboard Shortcuts
- `C` - Compose new email
- `R` - Reply
- `F` - Forward
- `Cmd/Ctrl + Enter` - Send
- `Delete` - Delete email

#### Integration Points
- Contacts: Access contact list
- File Manager: Attach files
- Event Bus: Emits `email.sent`, `email.received` events

---

### Contacts

**Category**: Workspace
**Icon**: Users
**Window Size**: 700×600px

#### Purpose
Manage contact information with AI-powered enhancements and vCard support.

#### Key Features
- **Contact List**: Searchable contact directory
- **Contact Details**: Name, email, phone, address
- **Groups**: Organize contacts into groups
- **Import/Export**: vCard support
- **Search**: Find contacts quickly
- **Favorites**: Star important contacts
- **History**: Contact interaction history

#### AI Capabilities
- AI contact enrichment
- Duplicate detection and merge
- Smart contact suggestions
- Relationship mapping

#### Keyboard Shortcuts
- `Cmd/Ctrl + N` - New contact
- `Cmd/Ctrl + F` - Search
- `Delete` - Delete contact
- `E` - Edit contact

#### Integration Points
- Email: Use contacts in email
- Chat: Start conversations
- Calendar: Add to events
- Event Bus: Emits `contact.created`, `contact.updated` events

---

## Productivity

### Calendar

**Category**: Utilities
**Icon**: Calendar
**Window Size**: 900×700px

#### Purpose
Schedule events with AI-powered natural language creation and smart reminders.

#### Key Features
- **Month/Week/Day Views**: Multiple calendar views
- **Event Creation**: Click to create events
- **Recurring Events**: Daily, weekly, monthly patterns
- **Reminders**: Notification reminders
- **Event Colors**: Color-coded events
- **Search Events**: Find events quickly
- **Import/Export**: iCal format support

#### AI Capabilities
- Natural language event creation ("Meeting with John tomorrow at 2pm")
- Smart scheduling suggestions
- Conflict detection
- Travel time estimation
- Meeting summaries

#### Keyboard Shortcuts
- `N` - New event
- `T` - Today
- `D` - Day view
- `W` - Week view
- `M` - Month view

#### Integration Points
- Contacts: Add attendees
- Email: Email invites
- Tasks: Link tasks to events
- Event Bus: Emits `event.created`, `event.reminder` events

---

### Tasks

**Category**: Workspace
**Icon**: CheckSquare
**Window Size**: 600×700px

#### Purpose
Task management with AI-powered natural language creation and smart due dates.

#### Key Features
- **Task List**: Simple task management
- **Subtasks**: Break down complex tasks
- **Due Dates**: Set deadlines
- **Priority Levels**: High, medium, low
- **Tags**: Organize with tags
- **Filters**: View by status, priority, tags
- **Recurring Tasks**: Repeat patterns

#### AI Capabilities
- Natural language task creation
- Smart due date parsing
- Priority suggestion
- Task breakdown (subtask generation)
- Productivity insights

#### Keyboard Shortcuts
- `N` - New task
- `Space` - Toggle complete
- `E` - Edit task
- `Delete` - Delete task

#### Integration Points
- Calendar: Link to events
- Event Bus: Emits `task.created`, `task.completed` events
- Automation: Task-based triggers

---

### Notes

**Category**: Workspace
**Icon**: StickyNote
**Window Size**: 800×600px

#### Purpose
Rich text note-taking with tagging, folders, and AI enhancements.

#### Key Features
- **Rich Text Editor**: Formatting, lists, links
- **Folders**: Organize notes in folders
- **Tags**: Multi-tag support
- **Search**: Full-text search
- **Templates**: Note templates
- **Favorites**: Star important notes
- **Version History**: Track note changes

#### AI Capabilities
- AI note summarization
- Smart tagging suggestions
- Content generation
- Note linking recommendations
- Writing assistance

#### Keyboard Shortcuts
- `Cmd/Ctrl + N` - New note
- `Cmd/Ctrl + S` - Save note
- `Cmd/Ctrl + F` - Search
- `Cmd/Ctrl + B/I/U` - Bold/Italic/Underline

#### Integration Points
- AI Chat: Enhance notes with AI
- File Manager: Export notes
- Event Bus: Emits `note.created`, `note.updated` events

---

### Notepad

**Category**: Workspace
**Icon**: FileText
**Window Size**: 600×400px

#### Purpose
Lightweight plain text editor with AI-powered enhancements.

#### Key Features
- **Plain Text**: Simple text editing
- **Word Count**: Character and word count
- **Line Numbers**: Optional line numbering
- **Find & Replace**: Text search
- **Auto-Save**: Automatic saving
- **Export**: Save as .txt file
- **Print**: Print text

#### AI Capabilities
- AI text generation
- Grammar and spelling check
- Text summarization
- Format conversion

#### Keyboard Shortcuts
- `Cmd/Ctrl + S` - Save
- `Cmd/Ctrl + F` - Find
- `Cmd/Ctrl + P` - Print
- `Cmd/Ctrl + A` - Select all

#### Integration Points
- File Manager: Open text files
- AI Chat: Enhance text
- Event Bus: Emits `text.saved` events

---

## Utilities

### Calculator

**Category**: Utilities
**Icon**: Calculator
**Window Size**: 1100×720px

#### Purpose
Scientific calculator with AI-powered natural language math solving.

#### Key Features
- **Basic Operations**: +, -, ×, ÷
- **Scientific Functions**: sin, cos, tan, log, exp
- **Constants**: π, e
- **Memory Functions**: M+, M-, MR, MC
- **History**: Calculation history
- **Keyboard Input**: Full keyboard support
- **Expression Parsing**: Complex expressions

#### AI Capabilities
- Natural language math ("What is 15% of 200?")
- Step-by-step solutions
- Unit conversion
- Math problem solving
- Formula explanation

#### Keyboard Shortcuts
- `0-9` - Number input
- `+, -, *, /` - Operations
- `Enter` - Calculate
- `Escape` - Clear
- `C` - Clear entry

#### Integration Points
- AI Chat: Natural language queries
- Event Bus: Emits `calculation.performed` events

---

### Clock

**Category**: Utilities
**Icon**: Clock
**Window Size**: 400×350px

#### Purpose
World clock, timer, stopwatch, and alarm with notifications.

#### Key Features
- **World Clock**: Multiple time zones
- **Timer**: Countdown timer with presets
- **Stopwatch**: Precision timing with laps
- **Alarm**: Multiple alarms with snooze
- **Pomodoro**: Focus timer (25/5 pattern)
- **Notifications**: System notifications
- **Time Format**: 12/24 hour support

#### AI Capabilities
- Natural language time queries
- Smart timer suggestions
- Productivity insights

#### Keyboard Shortcuts
- `Space` - Start/stop timer/stopwatch
- `R` - Reset
- `L` - Lap (stopwatch)
- `N` - New alarm

#### Integration Points
- System Notifications: Desktop alerts
- Event Bus: Emits `timer.completed`, `alarm.triggered` events

---

### Weather

**Category**: Utilities
**Icon**: Cloud
**Window Size**: 500×600px

#### Purpose
Current weather conditions and 5-day forecast with location search.

#### Key Features
- **Current Weather**: Real-time conditions
- **5-Day Forecast**: Extended forecast
- **Hourly Forecast**: 24-hour outlook
- **Location Search**: Find any location
- **Favorites**: Save locations
- **Weather Icons**: Visual conditions
- **Detailed Metrics**: Temperature, humidity, wind, pressure

#### AI Capabilities
- Natural language weather queries
- Weather insights
- Activity suggestions based on weather
- Forecast summarization

#### Keyboard Shortcuts
- `Cmd/Ctrl + L` - Search location
- `Cmd/Ctrl + R` - Refresh weather
- `F` - Add to favorites

#### Integration Points
- Geolocation API: Auto-detect location
- Weather API: Real-time data
- Event Bus: Emits `weather.updated` events

---

### Voice Recorder

**Category**: Utilities
**Icon**: Mic
**Window Size**: 800×600px

#### Purpose
Record audio with waveform visualization, playback, and AI transcription.

#### Key Features
- **Audio Recording**: Browser microphone access
- **Waveform Display**: Real-time visualization
- **Playback Controls**: Play recorded audio
- **Save Recordings**: Export as audio files
- **Recording List**: Manage recordings
- **Duration Display**: Recording length
- **Audio Quality**: Configurable bitrate

#### AI Capabilities
- AI transcription (speech-to-text)
- Speaker identification
- Sentiment analysis
- Audio summarization
- Noise reduction

#### Keyboard Shortcuts
- `Space` - Start/stop recording
- `P` - Play/pause playback
- `S` - Save recording
- `Delete` - Delete recording

#### Integration Points
- File Manager: Save audio files
- AI Chat: Transcribe recordings
- Event Bus: Emits `recording.started`, `recording.stopped` events

---

### Screenshot Tool

**Category**: Utilities
**Icon**: Camera
**Window Size**: 1200×700px

#### Purpose
Capture screenshots with annotation tools, save or copy to clipboard.

#### Key Features
- **Screen Capture**: Capture current view
- **Annotation Tools**: Draw, text, arrows, shapes
- **Crop**: Crop captured image
- **Color Picker**: Select colors
- **Save/Export**: PNG, JPG export
- **Clipboard**: Copy to clipboard
- **Undo/Redo**: Edit history

#### AI Capabilities
- AI-powered image enhancement
- Automatic annotation suggestions
- Text extraction from screenshots
- Image optimization

#### Keyboard Shortcuts
- `Cmd/Ctrl + Shift + S` - Take screenshot
- `Cmd/Ctrl + S` - Save
- `Cmd/Ctrl + C` - Copy to clipboard
- `Cmd/Ctrl + Z/Y` - Undo/redo

#### Integration Points
- File Manager: Save screenshots
- Image Viewer: View screenshots
- Event Bus: Emits `screenshot.captured` events

---

## System

### System Monitor

**Category**: System
**Icon**: Activity
**Window Size**: 700×500px

#### Purpose
Monitor CPU, memory, network, and storage usage in real-time with live charts.

#### Key Features
- **CPU Usage**: Real-time CPU monitoring
- **Memory Usage**: RAM utilization tracking
- **Network Activity**: Upload/download rates
- **Storage Info**: Disk space usage
- **Live Charts**: Animated performance graphs
- **Process List**: Running processes
- **Resource Alerts**: Usage notifications

#### AI Capabilities
- Performance anomaly detection
- Resource optimization suggestions
- Predictive resource planning
- Usage pattern analysis

#### Keyboard Shortcuts
- `Cmd/Ctrl + R` - Refresh
- `F5` - Toggle refresh
- `P` - Show processes

#### Integration Points
- Process Manager: Detailed process info
- Event Bus: Emits `resource.warning` events
- WebContainer: Container metrics

---

### Process Manager

**Category**: System
**Icon**: List
**Window Size**: 600×500px

#### Purpose
View and manage running applications and processes.

#### Key Features
- **Process List**: All running apps
- **Resource Usage**: CPU, memory per app
- **End Process**: Force close applications
- **Process Details**: Detailed info
- **Sort & Filter**: Organize processes
- **Auto Refresh**: Live updates
- **Process Tree**: Parent-child relationships

#### AI Capabilities
- Process optimization suggestions
- Resource leak detection
- Anomaly detection

#### Keyboard Shortcuts
- `Delete` - End selected process
- `Cmd/Ctrl + R` - Refresh
- `F5` - Toggle auto-refresh

#### Integration Points
- System Monitor: Detailed metrics
- Event Bus: Emits `process.ended` events
- Window Manager: Close windows

---

### System Preferences

**Category**: System
**Icon**: Settings
**Window Size**: 900×640px

#### Purpose
Customize wallpaper, window chrome, themes, and saved layouts.

#### Key Features
- **Theme Selection**: 6 built-in themes (Legacy, Warm, Cool, Midnight, Matcha, Taro)
- **Wallpaper**: Gradient or custom image
- **Window Chrome**: Toggle title bars
- **Layout Management**: Save/load window layouts
- **Keyboard Shortcuts**: Customize shortcuts
- **Accessibility**: Accessibility options
- **Performance**: Performance settings

#### AI Capabilities
- AI-powered theme recommendations
- Productivity layout suggestions
- Accessibility assistance

#### Keyboard Shortcuts
- `Cmd/Ctrl + ,` - Open preferences
- `Cmd/Ctrl + S` - Save layout
- `Cmd/Ctrl + L` - Load layout

#### Integration Points
- Desktop: Apply theme/wallpaper
- Window Manager: Layout management
- Event Bus: Emits `theme.changed`, `layout.saved` events

---

### Workspace Settings

**Category**: Workspace
**Icon**: Settings
**Window Size**: 1100×720px

#### Purpose
Manage billing, credits, API keys, and secure configuration.

#### Key Features
- **Billing Dashboard**: Usage and costs
- **Credit Management**: Purchase credits
- **API Keys**: Manage API credentials
- **Usage Analytics**: Token usage tracking
- **Organization Settings**: Team settings
- **Security**: 2FA, session management
- **Integrations**: External service config

#### AI Capabilities
- Cost optimization suggestions
- Usage pattern analysis
- Budget alerts

#### Keyboard Shortcuts
- `Cmd/Ctrl + ,` - Open settings
- `Cmd/Ctrl + B` - Billing
- `Cmd/Ctrl + K` - API keys

#### Integration Points
- Stripe: Payment processing
- Supabase: Database config
- Event Bus: Emits `settings.updated` events

---

### App Store

**Category**: System
**Icon**: Store
**Window Size**: 900×700px

#### Purpose
Discover, install, and manage applications within LegacyAI OS.

#### Key Features
- **App Catalog**: Browse available apps
- **Categories**: Filter by category
- **Search**: Find apps by name/keyword
- **App Details**: Screenshots, description
- **Install/Uninstall**: Manage apps
- **Updates**: App update notifications
- **Ratings**: User reviews

#### AI Capabilities
- AI app recommendations
- Smart search
- Personalized suggestions
- Usage-based recommendations

#### Keyboard Shortcuts
- `Cmd/Ctrl + F` - Search
- `I` - Install selected app
- `U` - Uninstall selected app

#### Integration Points
- Window Registry: Register new apps
- Event Bus: Emits `app.installed`, `app.uninstalled` events

---

### Help

**Category**: System
**Icon**: HelpCircle
**Window Size**: 800×700px

#### Purpose
System documentation, keyboard shortcuts, FAQ, and AI-powered help queries.

#### Key Features
- **Documentation**: Comprehensive system docs
- **Keyboard Shortcuts**: Full shortcut reference
- **FAQ**: Frequently asked questions
- **Search**: Search documentation
- **Tutorials**: Step-by-step guides
- **Video Guides**: Tutorial videos
- **Contact Support**: Get help

#### AI Capabilities
- Natural language help queries
- Context-aware suggestions
- Troubleshooting assistant
- Documentation generation

#### Keyboard Shortcuts
- `F1` - Open help
- `Cmd/Ctrl + F` - Search help
- `Cmd/Ctrl + H` - Help for current app

#### Integration Points
- All Apps: Context-sensitive help
- AI Chat: Natural language queries
- Event Bus: Emits `help.viewed` events

---

## Internet

### Web Browser

**Category**: Internet
**Icon**: Globe
**Window Size**: 1280×800px

#### Purpose
Browse the web with proxy-based external site access, multiple viewing modes, and security features.

#### Key Features
- **Web Browsing**: Access external websites
- **Three Viewing Modes**:
  - Standard: Full website rendering
  - Reader: Clean, distraction-free reading
  - Source: View HTML source code
- **Bookmarks**: Save favorite sites
- **History**: Browse history
- **Security Indicators**: HTTPS/HTTP badges
- **Navigation**: Back, forward, refresh
- **Address Bar**: URL input with autocomplete

#### AI Capabilities
- AI-powered content summarization
- Reader mode enhancement
- Smart bookmarking
- Phishing detection
- Content translation

#### Keyboard Shortcuts
- `Cmd/Ctrl + L` - Focus address bar
- `Cmd/Ctrl + R` - Refresh
- `Cmd/Ctrl + D` - Bookmark
- `Cmd/Ctrl + [/]` - Back/forward
- `Cmd/Ctrl + T` - New tab (planned)

#### Integration Points
- Proxy Server: External site access
- File Manager: Download files
- Event Bus: Emits `page.loaded`, `bookmark.added` events

---

## Integration Architecture

### Event Bus

All apps integrate with the global Event Bus for inter-app communication. Key event types:

- **File Events**: `file.created`, `file.saved`, `file.deleted`
- **AI Events**: `ai.response`, `agent.created`, `prompt.executed`
- **Task Events**: `task.created`, `task.completed`
- **Contact Events**: `contact.created`, `contact.updated`
- **System Events**: `theme.changed`, `layout.saved`, `resource.warning`
- **Media Events**: `video.playing`, `track.ended`, `recording.stopped`

### WebContainer Integration

Apps that integrate with WebContainer:
- Terminal (direct access)
- File Explorer (filesystem operations)
- Code Editor (file read/write)
- Automation Studio (code execution)

### AI Provider Integration

Apps with AI capabilities:
- AI Chat (multi-provider)
- Agent Studio (custom agents)
- Prompt Studio (experimentation)
- Calculator (natural language math)
- Calendar (natural language events)
- Tasks (smart parsing)
- Notes (content generation)
- Image Viewer (vision AI)
- Voice Recorder (transcription)
- Help (natural language queries)

### Supabase Integration

Apps using Supabase:
- Database Browser (direct queries)
- Chat (Realtime)
- Email (storage)
- Contacts (storage)
- Calendar (storage)
- Tasks (storage)
- Notes (storage)
- Workspace Settings (config)

---

## Disabled Apps

### Maps
**Status**: Temporarily disabled due to Turbopack/Leaflet CSS compatibility issues

**Planned Features**:
- Interactive maps with OpenStreetMap
- Location search
- Directions
- Favorite places
- Custom markers

### PDF Viewer
**Status**: Temporarily disabled due to Turbopack/PDF.js dynamic import compatibility

**Planned Features**:
- PDF document viewing
- Zoom and navigation
- Search within PDFs
- Print support
- Annotation tools

---

## Development Guidelines

### Adding New Apps

1. **Create App Component**: `/app/apps/[app-name]/page.tsx`
2. **Register in Window Registry**: Add to `/components/desktop/window-registry.tsx`
3. **Add Icon**: Create icon in `/components/icons/app-icons.ts`
4. **Define Events**: Add event types to `/lib/events/types.ts`
5. **Implement Event Handlers**: Use Event Bus for communication
6. **Add Documentation**: Update this file

### App Best Practices

- Use TypeScript for type safety
- Implement keyboard shortcuts for accessibility
- Emit events for important actions
- Follow the established UI patterns
- Optimize for performance
- Handle errors gracefully
- Support dark/light themes
- Make apps responsive

### Testing Apps

- Write unit tests for business logic
- Test keyboard shortcuts
- Test event emissions
- Test AI integrations
- Test WebContainer operations
- Test error handling

---

## Version History

- **v1.0.0** (Phase 1-2): Initial 15 core apps
- **v2.0.0** (Phase 3-4): Added 17 new apps (32 total)
  - New AI apps: Agent Studio, Prompt Studio
  - New productivity apps: Calendar, Tasks, Notes, Contacts
  - New utilities: Clock, Weather, Voice Recorder, Screenshot
  - New communication apps: Chat, Email
  - New system apps: System Monitor, Process Manager, App Store, Help

---

## Future Roadmap

### Planned Features
- Maps app (re-enable when Turbopack compatible)
- PDF Viewer (re-enable when Turbopack compatible)
- Multi-tab support in Web Browser
- Collaborative editing in Code Editor
- Video conferencing in Chat
- Mobile companion apps

### Experimental Features
- AR/VR interface
- Voice-first navigation
- Gesture controls
- Neural interface (future)

---

**Last Updated**: 2025-09-30
**Documentation Version**: 2.0.0
**Total Apps**: 32 (30 active, 2 disabled)
