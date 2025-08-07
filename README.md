![Code Homie Preview Light](/readme-assets/fragments-light.png#gh-light-mode-only)
![Code Homie Preview Dark](/readme-assets/fragments-dark.png#gh-dark-mode-only)

# Code Fragments

A powerful AI-powered code generation and execution platform that brings the capabilities of modern AI coding assistants to your fingertips. Built with security, performance, and extensibility in mind.

## 🚀 What is Code Fragments?

Code Fragments is an advanced implementation inspired by industry-leading platforms like [Anthropic's Claude Artifacts](https://www.anthropic.com/news/claude-3-5-sonnet), Vercel [v0](https://v0.dev), and [GPT Engineer](https://gptengineer.app). It provides a secure, sandboxed environment for AI-generated code execution with real-time streaming and multi-language support.

**Key Differentiators:**
- 🔒 **Enterprise-grade security** with sandboxed code execution
- ⚡ **Real-time streaming** for instant feedback
- 🎯 **Multi-framework support** with custom personas
- 🔧 **Extensible architecture** for custom integrations
- 🌐 **Multiple LLM providers** for flexibility and redundancy

Powered by the robust [E2B SDK](https://github.com/e2b-dev/code-interpreter) for secure code execution.

## ✨ Features & Capabilities

### 🏗️ **Modern Tech Stack**
- **Next.js 14** with App Router and Server Actions
- **shadcn/ui** components with **TailwindCSS** styling
- **Vercel AI SDK** for seamless AI integration
- **Stack Auth** for secure user management
- **PostgreSQL** with Drizzle ORM for robust data persistence

### 🔐 **Secure Code Execution**
- Sandboxed environments powered by [E2B SDK](https://github.com/e2b-dev/code-interpreter)
- Isolated execution contexts for maximum security
- Real-time streaming with live updates
- Support for npm and pip package installation

### 🎯 **Supported Development Stacks**
Easily extensible with custom personas ([learn how](#adding-custom-personas)):
- 🐍 **Python Interpreter** - Data science, scripting, and general programming
- ⚛️ **Next.js** - Full-stack React applications
- 🟢 **Vue.js** - Progressive web applications
- 📊 **Streamlit** - Data visualization and ML dashboards
- 🎨 **Gradio** - Machine learning interfaces

### 🤖 **Multi-Provider LLM Support**
Flexible AI provider integration ([add your own](#adding-custom-llm-models)):
- 🧠 **OpenAI** - GPT-4, GPT-3.5 Turbo
- 🎭 **Anthropic** - Claude 3.5 Sonnet, Claude 3 Haiku
- 🔍 **Google AI** - Gemini Pro, Gemini Flash
- 🌟 **Mistral** - Mistral Large, Mistral 7B
- ⚡ **Groq** - Ultra-fast inference
- 🔥 **Fireworks** - Optimized model serving
- 🤝 **Together AI** - Collaborative AI platform
- 🦙 **Ollama** - Local model execution

### 🚀 **Enterprise Features**
- **Rate limiting** and usage analytics
- **Team collaboration** with shared workspaces
- **Custom branding** and white-label options
- **API access** for programmatic integration
- **Advanced security** with authorized parties configuration

---

**⭐ If you find this project useful, please consider giving it a star!**

## 🚀 Quick Start Guide

### 📋 Prerequisites

Before you begin, ensure you have the following installed:
- **[Git](https://git-scm.com)** - Version control system
- **[Node.js](https://nodejs.org)** (v18 or higher) with npm package manager
- **[E2B API Key](https://e2b.dev)** - For secure code execution
- **LLM Provider API Key** - Choose from OpenAI, Anthropic, Google AI, etc.

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/your-org/code-fragments.git
cd code-fragments
```

### 2️⃣ Install Dependencies

Install all required packages using npm:

```bash
npm install
```

### 3️⃣ Environment Configuration

Create a `.env.local` file in the root directory and configure your environment variables:

```bash
# 🔑 Essential API Keys (Required for Production)
E2B_API_KEY=""                    # Get from https://e2b.dev/
OPENAI_API_KEY=""                 # Get from https://platform.openai.com/

# 🤖 Additional LLM Providers (Optional but Recommended)
ANTHROPIC_API_KEY=""              # Get from https://console.anthropic.com/
GROQ_API_KEY=""                   # Get from https://console.groq.com/
FIREWORKS_API_KEY=""              # Get from https://fireworks.ai/
TOGETHER_API_KEY=""               # Get from https://api.together.xyz/
GOOGLE_AI_API_KEY=""              # Get from https://makersuite.google.com/
MISTRAL_API_KEY=""                # Get from https://console.mistral.ai/
XAI_API_KEY=""                    # Get from https://console.x.ai/

# 🔐 Authentication (Stack Auth - Required)
STACK_PROJECT_ID=""               # Get from https://app.stack-auth.com/
STACK_SECRET_SERVER_KEY=""        # Get from https://app.stack-auth.com/
STACK_PUBLISHABLE_CLIENT_KEY=""   # Get from https://app.stack-auth.com/
NEXT_PUBLIC_STACK_URL="https://app.stack-auth.com"

# 🗄️ Database (PostgreSQL - Required)
DATABASE_URL=""                   # PostgreSQL connection string (Neon, Supabase, etc.)
DIRECT_URL=""                     # Direct database connection (if using connection pooling)

# 🌐 Application Settings
NEXT_PUBLIC_SITE_URL="https://codehomie.chat"           # Your production domain
NEXT_PUBLIC_HIDE_LOCAL_MODELS="true"  # Hide local model options in production
NODE_ENV="production"

# 📊 Analytics (Optional but Recommended)
NEXT_PUBLIC_POSTHOG_KEY=""        # Get from https://posthog.com/
NEXT_PUBLIC_POSTHOG_HOST="https://app.posthog.com"
GA_MEASUREMENT_ID=""              # Google Analytics 4 measurement ID
GA_API_SECRET=""                  # Google Analytics API secret

# ⚡ Rate Limiting (Optional but Recommended)
RATE_LIMIT_MAX_REQUESTS="100"     # Requests per window
RATE_LIMIT_WINDOW="3600"          # Window in seconds (1 hour)
KV_REST_API_URL=""                # Upstash KV REST API URL
KV_REST_API_TOKEN=""              # Upstash KV REST API token

# 🔧 Stack Auth Webhook Security (Optional)
STACK_WEBHOOK_SECRET=""           # Optional webhook secret for additional security

# 🌐 Additional Allowed Origins (Optional)
ADDITIONAL_ALLOWED_ORIGINS=""     # Comma-separated list of additional allowed origins

# 🔧 Feature Toggles (Uncomment to disable)
# NEXT_PUBLIC_NO_API_KEY_INPUT=true             # Hide API key input
# NEXT_PUBLIC_NO_BASE_URL_INPUT=true            # Hide base URL input
# NEXT_PUBLIC_HIDE_LOCAL_MODELS=true            # Hide local models
```

### 4️⃣ Database Setup

Set up your PostgreSQL database:

```bash
# Run database migrations
npm run db:setup
npm run db:migrate
```

### 5️⃣ Start Development Server

Launch the development server:

```bash
npm run dev
```

Your application will be available at `http://localhost:3000` 🎉

### 6️⃣ Production Build

When ready for production:

```bash
npm run build
npm start
```

## 🛠️ Advanced Configuration

### 🎭 Adding Custom Personas

Extend Code Homie XXXIL with custom development environments:

1. **Install E2B CLI** and authenticate:
   ```bash
   npm install -g @e2b/cli
   e2b auth login
   ```

2. **Create a new template directory**:
   ```bash
   mkdir sandbox-templates/my-custom-stack
   cd sandbox-templates/my-custom-stack
   ```

3. **Initialize the template**:
   ```bash
   e2b template init
   ```

4. **Configure the Dockerfile** (`e2b.Dockerfile`):
   ```dockerfile
   # Example: Custom Python ML environment
   FROM python:3.11-slim
   
   # Install system dependencies
   RUN apt-get update && apt-get install -y \
       build-essential \
       curl \
       && rm -rf /var/lib/apt/lists/*
   
   # Install Python packages
   RUN pip3 install --no-cache-dir \
       streamlit \
       pandas \
       numpy \
       matplotlib \
       scikit-learn \
       tensorflow
   
   WORKDIR /home/user
   COPY . /home/user
   ```

5. **Set startup command** in `e2b.toml`:
   ```toml
   start_cmd = "cd /home/user && streamlit run app.py --server.port 8501"
   ```

6. **Deploy the template**:
   ```bash
   e2b template build --name my-custom-stack
   ```

7. **Register in Code Homie** by editing `lib/templates.json`:
   ```json
   {
     "my-custom-stack": {
       "name": "Custom ML Stack",
       "lib": ["streamlit", "pandas", "numpy", "matplotlib", "scikit-learn"],
       "file": "app.py",
       "instructions": "A custom ML environment with pre-installed data science libraries.",
       "port": 8501
     }
   }
   ```

### 🤖 Adding Custom LLM Models

Integrate additional AI providers:

1. **Add model configuration** in `lib/models.json`:
   ```json
   {
     "id": "custom-model-id",
     "name": "Custom Model Name",
     "provider": "Custom Provider",
     "providerId": "custom-provider"
   }
   ```

2. **Configure provider** in `lib/models.ts`:
   ```typescript
   const providerConfigs = {
     // ... existing providers
     'custom-provider': () => createOpenAI({
       apiKey: apiKey || process.env.CUSTOM_PROVIDER_API_KEY,
       baseURL: baseURL || 'https://api.customprovider.com/v1'
     })(modelNameString),
   }
   ```

3. **Add provider logo** (optional):
   - Place logo in `public/thirdparty/logos/`
   - Use SVG format for best results

### 🔧 Environment Variables Reference

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `E2B_API_KEY` | E2B sandbox execution key | ✅ | - |
| `OPENAI_API_KEY` | OpenAI API key | ✅ | - |
| `DATABASE_URL` | PostgreSQL connection string | ✅ | - |
| `STACK_PROJECT_ID` | Stack Auth project ID | ✅ | - |
| `STACK_SECRET_SERVER_KEY` | Stack Auth server key | ✅ | - |
| `STACK_PUBLISHABLE_CLIENT_KEY` | Stack Auth client key | ✅ | - |
| `NEXT_PUBLIC_STACK_URL` | Stack Auth URL | ✅ | https://app.stack-auth.com |
| `NEXT_PUBLIC_SITE_URL` | Production domain | ❌ | `localhost:3000` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | ❌ | `100` |
| `RATE_LIMIT_WINDOW` | Rate limit window (seconds) | ❌ | `3600` |

### 🚀 Deployment Options

#### Vercel (Recommended)
```bash
npm install -g vercel
vercel --prod
```

#### Docker
```bash
docker build -t code-fragments .
docker run -p 3000:3000 code-fragments
```

#### Traditional Hosting
```bash
npm run build
npm start
```

## 🤝 Contributing & Community

We welcome contributions from developers of all skill levels! Code Homie XXXIL is built by the community, for the community.

### 🐛 Bug Reports & Feature Requests

- **Found a bug?** [Open an issue](https://github.com/Tattzy25/Code-Homie-XXXIL/issues/new?template=bug_report.md)
- **Have a feature idea?** [Request a feature](https://github.com/Tattzy25/Code-Homie-XXXIL/issues/new?template=feature_request.md)
- **Need help?** [Start a discussion](https://github.com/Tattzy25/Code-Homie-XXXIL/discussions)

### 🔧 Development Workflow

1. **Fork the repository** and clone your fork
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes** and test thoroughly
4. **Follow our coding standards** (ESLint + Prettier configured)
5. **Commit with conventional commits**: `git commit -m "feat: add amazing feature"`
6. **Push to your fork**: `git push origin feature/amazing-feature`
7. **Open a Pull Request** with a clear description

### 📋 Contribution Guidelines

- **Code Quality**: All code must pass ESLint and Prettier checks
- **Testing**: Add tests for new features and bug fixes
- **Documentation**: Update README and inline docs for new features
- **Security**: Never commit API keys or sensitive information
- **Performance**: Consider performance implications of changes

### 🏆 Recognition

Contributors are recognized in our [Contributors Hall of Fame](https://github.com/Tattzy25/Code-Homie-XXXIL/graphs/contributors) and may be featured in release notes for significant contributions.

---

## 📄 License & Legal

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

### 🔒 Security & Privacy

- **Sandboxed Execution**: All code runs in isolated E2B containers
- **Data Privacy**: User data is encrypted and stored securely
- **API Security**: Rate limiting and authorized parties protection
- **Vulnerability Reporting**: Email security@codehomie.dev for security issues

### 🙏 Acknowledgments

- **[E2B](https://e2b.dev)** - For providing secure code execution infrastructure
- **[Vercel](https://vercel.com)** - For AI SDK and deployment platform
- **[Stack Auth](https://stack-auth.com)** - For authentication and user management
- **[shadcn/ui](https://ui.shadcn.com)** - For beautiful UI components
- **Open Source Community** - For continuous inspiration and contributions

---

<div align="center">

**Built with ❤️ by the Code Homie community**

[⭐ Star us on GitHub](https://github.com/Tattzy25/Code-Homie-XXXIL) • [🐛 Report Issues](https://github.com/Tattzy25/Code-Homie-XXXIL/issues) • [💬 Join Discussions](https://github.com/Tattzy25/Code-Homie-XXXIL/discussions)

</div>
