# 🤖 AI Receptionist

An AI-powered receptionist SaaS application designed to help businesses manage customer interactions, organize business information and provide intelligent customer support.

The application integrates Google Gemini AI with Supabase to deliver context-aware responses using business information, FAQs and saved business memories.

## ✨ Features

### 🤖 AI-Powered Chat
- Intelligent AI customer conversations.
- Context-aware responses using business information.
- Conversation history and persistence.
- Business-specific answers using saved FAQs and memories.
- Graceful error handling and retry support.

### 🧠 Smart Business Memory
- Automatically save relevant business information.
- Explicit memory saving.
- Organize memories by categories.
- Search, edit and delete memories.
- Import and export memory backups.

### 📊 Dashboard
- Business activity overview.
- Statistics for calls, messages, FAQs and contacts.
- Urgent issue tracking.

### 📞 Business Management
- Calls management.
- Messages management.
- FAQ management.
- Contacts management.
- Urgent issues management.

### ⚙️ Settings
- Business profile management.
- Business information configuration.
- AI receptionist settings.

### 🔐 Authentication and Security
- Supabase authentication.
- User-specific data access.
- Row Level Security (RLS).
- Authenticated AI Edge Function requests.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive UI |
| JavaScript | Frontend functionality |
| Vite | Development and build tool |
| Supabase | Backend and database |
| Supabase Auth | User authentication |
| Supabase Edge Functions | AI backend |
| Google Gemini API | AI-powered responses |
| Git & GitHub | Version control |
| Vercel | Deployment |

## 📁 Project Structure

```text
ai-receptionist/
│
├── css/
│   └── style.css
│
├── js/
│   ├── supabase.js
│   ├── app.js
│   └── memories.js
│
├── supabase/
│   └── functions/
│       └── ai-receptionist/
│           ├── index.ts
│           ├── deno.json
│           └── .npmrc
│
├── index.html
├── login.html
├── signup.html
├── dashboard.html
├── calls.html
├── messages.html
├── faqs.html
├── contacts.html
├── urgent.html
├── settings.html
├── memories.html
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 🚀 Getting Started

Follow these instructions to run the project locally.

### 1. Clone the repository

```bash
git clone https://github.com/adityakumar406/ai-receptionist.git
```

### 2. Navigate to the project directory

```bash
cd ai-receptionist
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory.

Add your Supabase credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Get these values from your Supabase project settings.

### 5. Configure Supabase

- Create or configure your Supabase project.
- Set up the required database tables and Row Level Security policies.
- Enable the required authentication settings.
- Configure the AI Edge Function.

### 6. Configure Gemini API

Create a Gemini API key and configure it as a Supabase Edge Function secret.

```bash
npx supabase secrets set GEMINI_API_KEY=your_gemini_api_key
```

Never expose this secret in frontend JavaScript or commit it to GitHub.

### 7. Deploy the Edge Function

```bash
npx supabase functions deploy ai-receptionist
```

### 8. Start the development server

```bash
npm run dev
```

Open the local URL provided by Vite.

## 🏗️ Production Build

To create a production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## 🌐 Deployment

The frontend is configured for deployment using Vercel.

General deployment process:

1. Push the latest code to GitHub.
2. Import or connect the repository to Vercel.
3. Configure the required environment variables.
4. Deploy the application.
5. Configure the Supabase Edge Function and secrets separately.

## 🔒 Security

- Supabase handles user authentication.
- Row Level Security protects user-specific database records.
- The Gemini API key is stored as a server-side secret.
- The AI Edge Function validates authenticated requests.
- Business information is used as context for AI responses.

## 🎯 Project Goals

The main goal of this project is to develop an intelligent, practical and scalable AI receptionist that can help businesses handle customer enquiries and organize their daily communication workflows.

## 📚 Learning Outcomes

Through this project, I am gaining practical experience in:

- Frontend development.
- Backend integration.
- AI API integration.
- Database management.
- Authentication and authorization.
- Edge Functions.
- Error handling and debugging.
- Production builds and deployment.

## 🚧 Future Improvements

- Voice-based AI receptionist.
- Automated call handling.
- WhatsApp integration.
- Advanced analytics and reporting.
- Improved AI conversation capabilities.
- More customization options for businesses.

## 👨‍💻 Author

**Aditya Kumar**

- GitHub: [@adityakumar406](https://github.com/adityakumar406)

---

⭐ If you find this project interesting, consider giving the repository a star!

**Built with curiosity, continuous learning and a passion for AI-powered development.** 🚀
