# Voice Translator Platform 🌍🎙️

A production-oriented real-time voice translation platform built with **React**, **FastAPI**, and **WebSocket** architecture. Record or upload audio, get instant transcript, translation, and synthesized speech output.

## ✨ Features

- 🎙️ **Real-time Recording** - Record audio directly from your browser with high-quality codec support
- 📁 **Audio Upload** - Upload MP3, WAV, M4A files for translation
- 🌐 **Language Detection** - Automatically detects input language with high accuracy
- 🔄 **Live Translation** - Translates to 100+ languages in real-time
- 🔊 **Text-to-Speech** - Synthesized audio in target language with natural pronunciation
- 🔌 **WebSocket Architecture** - Persistent connection for real-time updates and low latency
- 📱 **Responsive Design** - Works seamlessly on desktop and mobile devices
- 🎨 **Modern UI** - Beautiful dark theme with smooth animations and gradients
- ⚡ **Fast Processing** - Optimized pipelines for quick translations

## 🏗️ Architecture

```
Voice Translator
├── Frontend (React + Vite + Tailwind CSS)
│   ├── Real-time Audio Recording
│   ├── WebSocket Manager with Auto-Reconnect
│   └── Component-based UI with Context API
│
└── Backend (FastAPI)
    ├── WebSocket Server
    ├── Speech-to-Text (Faster-Whisper)
    ├── Translation Engine (Deep Translator)
    └── Text-to-Speech (gTTS)
```

## 📊 Core Flow

1. **Record/Upload Audio** → Frontend sends to backend via WebSocket
2. **Speech-to-Text** → Whisper detects language & transcribes
3. **Translation** → Deep Translator converts to target language
4. **Text-to-Speech** → gTTS generates audio in target language
5. **Real-time Update** → Results stream back to frontend

Response structure:
```json
{
  "detected_language": "en",
  "transcript": "Hello, how are you?",
  "translated_text": "Hola, ¿cómo estás?",
  "translated_audio": "base64-encoded-audio-data"
}
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** 16+ (Frontend)
- **Python** 3.8+ (Backend)
- **Git**

### Backend Setup

1. **Clone repository:**
```bash
git clone https://github.com/yourusername/voice-translator.git
cd voice-translator/backend
```

2. **Create virtual environment:**
```bash
python -m venv venv
source venv/bin/activate
# On Windows: venv\Scripts\activate
```

3. **Install dependencies:**
```bash
pip install -r requirements.txt
```

4. **Create `.env` file (optional):**
```bash
touch .env
# Add any environment variables if needed
```

5. **Run backend server:**
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

✅ Backend will be available at `http://localhost:8000`  
✅ WebSocket endpoint: `ws://localhost:8000/ws`  
✅ Health check: `http://localhost:8000/health`

### Frontend Setup

1. **Navigate to frontend:**
```bash
cd voice-translator/frontend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Start development server:**
```bash
npm run dev
```

✅ Frontend will be available at `http://localhost:5173`

## 📦 Project Structure

```
voice-translator/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI application
│   │   ├── api/
│   │   │   └── websocket.py        # WebSocket endpoints
│   │   ├── services/
│   │   │   ├── stt_service.py      # Speech-to-Text service
│   │   │   ├── translation_service.py  # Translation service
│   │   │   └── tts_service.py      # Text-to-Speech service
│   │   ├── core/
│   │   │   ├── config.py           # Configuration
│   │   │   └── logging.py          # Logging setup
│   │   ├── managers/
│   │   │   └── connection_manager.py  # WebSocket connection management
│   │   └── schemas/
│   │       └── message_schema.py   # Message schemas
│   ├── requirements.txt            # Python dependencies
│   ├── Dockerfile                  # Docker configuration
│   └── .gitignore
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                 # Main app component
│   │   ├── main.jsx                # Entry point
│   │   ├── index.css               # Global styles
│   │   ├── constants.js            # Constants (languages, config)
│   │   ├── components/
│   │   │   ├── cards/
│   │   │   │   ├── ConnectionCard.jsx     # Control panel
│   │   │   │   └── ResultsCard.jsx        # Results display
│   │   │   ├── AudioPlayer.jsx            # Audio playback
│   │   │   ├── LanguageSelector.jsx       # Language dropdown
│   │   │   ├── StatusIndicator.jsx        # Connection status
│   │   │   └── UploadAudioButton.jsx      # File upload
│   │   ├── context/
│   │   │   └── TranslatorContext.jsx      # Global state management
│   │   ├── hooks/
│   │   │   ├── useRecorder.js             # Audio recording hook
│   │   │   └── useWebSocket.js            # WebSocket hook
│   │   └── services/
│   │       ├── websocketManager.js        # WebSocket manager
│   │       └── wsProtocol.js              # WebSocket protocol
│   ├── public/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── .gitignore
│   └── index.html
│
├── .gitignore                      # Root .gitignore
└── README.md                       # This file
```

## 🔧 Available Scripts

### Backend
```bash
# Run development server with auto-reload
uvicorn app.main:app --reload

# Run on specific host and port
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Health check
curl http://localhost:8000/health

# WebSocket connection test
# Access http://localhost:8000/docs for Swagger UI
```

### Frontend
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview

# Lint code (if available)
npm run lint
```

## 🐳 Docker Deployment

### Build Docker image
```bash
cd backend
docker build -t voice-translator-api .
```

### Run Docker container
```bash
docker run -p 8000:8000 voice-translator-api
```

### Docker Compose (if available)
```bash
docker-compose up -d
```

## 📋 Dependencies

### Backend (`requirements.txt`)
- **fastapi** - Modern web framework for building APIs
- **uvicorn[standard]** - ASGI server for FastAPI
- **python-dotenv** - Environment variable management
- **faster-whisper** - Fast speech-to-text recognition
- **deep-translator** - Multi-language translation support
- **gtts** - Google Text-to-Speech engine

### Frontend (`package.json`)
- **react** - UI framework
- **react-dom** - React DOM rendering
- **vite** - Lightning-fast build tool
- **tailwindcss** - Utility-first CSS framework
- **autoprefixer** - PostCSS plugin for vendor prefixes
- **clsx** - Utility for conditional classNames
- **@vitejs/plugin-react-swc** - Vite React plugin with SWC compiler

## 🌐 Supported Languages

Supports 100+ languages including:
- **European**: English, Spanish, French, German, Italian, Portuguese, Dutch, Polish, Russian
- **Asian**: Chinese (Simplified/Traditional), Japanese, Korean, Hindi, Thai, Vietnamese, Indonesian
- **Middle Eastern**: Arabic, Hebrew, Persian, Turkish
- **African**: Swahili, Yoruba, Zulu
- And many more...

## 🔒 Security & Best Practices

### Security Considerations
- ✅ Validate audio file sizes on both frontend and backend
- ✅ Implement rate limiting for WebSocket connections
- ✅ Add CORS configuration for production
- ✅ Use HTTPS and WSS (secure WebSocket) in production
- ✅ Implement authentication/authorization as needed
- ✅ Sanitize user input before processing
- ✅ Keep dependencies updated

### Performance Tips
- Use `faster-whisper` model instead of base Whisper for better performance
- Compress audio before sending to reduce bandwidth
- Implement translation caching for repeated translations
- Use CDN for static frontend assets
- Consider model caching and warming in backend

## 🐛 Troubleshooting

### Backend Issues

**Port 8000 already in use:**
```bash
# Use a different port
uvicorn app.main:app --port 8001
```

**Whisper model download fails:**
- Check internet connection
- Verify sufficient disk space (models can be large)
- Manually download model if needed

**WebSocket connection issues:**
- Verify backend is running: `curl http://localhost:8000/health`
- Check firewall settings allow port 8000

### Frontend Issues

**WebSocket connection failed:**
- Ensure backend is running and accessible
- Check that WebSocket URL is correct (should be `ws://localhost:8000`)
- Verify backend port matches frontend configuration

**Audio recording not working:**
- Check browser microphone permissions
- Ensure HTTPS/localhost (required by modern browsers)
- Try a different browser (Chrome/Chromium recommended)

**"No audio available" message:**
- Check file format is supported (MP3, WAV, M4A)
- Verify file is not corrupted
- Try re-recording instead of uploading

## 📈 Scaling & Production

### Horizontal Scaling
1. Use load balancer (Nginx, HAProxy) with sticky sessions for WebSocket
2. Implement Redis for session management
3. Use queue system (Redis + Celery) for processing tasks
4. Deploy multiple backend instances

### Performance Optimization
1. Enable gzip compression
2. Implement caching for translations
3. Use CDN for static assets
4. Monitor and log performance metrics
5. Implement request rate limiting

### Monitoring & Logging
1. Set up ELK stack (Elasticsearch, Logstash, Kibana) for logs
2. Use Prometheus for metrics collection
3. Implement health checks and alerting
4. Monitor WebSocket connection stability

## 🤝 Contributing

We welcome contributions! Here's how to help:

1. **Fork** the repository
2. **Create** a feature branch
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Commit** your changes
   ```bash
   git commit -m 'Add amazing feature'
   ```
4. **Push** to the branch
   ```bash
   git push origin feature/amazing-feature
   ```
5. **Open** a Pull Request

### Contribution Guidelines
- Follow the existing code style
- Add tests for new features
- Update README if needed
- Write clear commit messages

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support & Issues

For issues, questions, or suggestions:
- 📌 Open an issue on GitHub with a clear description
- 🔍 Check existing issues for solutions
- 📧 Contact the maintainers
- 💬 Refer to troubleshooting section above

## 📚 Learning Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [React Documentation](https://react.dev/)
- [Whisper Documentation](https://github.com/openai/whisper)
- [WebSocket Protocol](https://en.wikipedia.org/wiki/WebSocket)
- [Tailwind CSS](https://tailwindcss.com/)
- [Vite Guide](https://vitejs.dev/)

## 🙏 Acknowledgments

- [OpenAI Whisper](https://openai.com/research/whisper) for speech recognition
- [Deep Translator](https://github.com/nidhaloff/deep-translator) for translation
- [gTTS](https://github.com/pndurette/gTTS) for text-to-speech
- [FastAPI](https://fastapi.tiangolo.com/) for the web framework

---

**Built with ❤️ for real-time voice translation**

Last updated: March 2, 2026  
Version: 1.0.0
