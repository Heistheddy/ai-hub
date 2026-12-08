# AI Hub — Open, Customizable Multi-Project LLM Assistant

An open-source, plug-and-play **LLM Assistant Hub** powered by Google Gemini (`@google/genai`).  
Built so **anyone** can fork it, customize the prompts/tools/branding, deploy it once (e.g. on Vercel), and embed it into **any website or web app**—whether it's Next.js, React, WordPress, PHP, or plain HTML.

---

## Why Use This?

- **Works on any website:** Drop a single `<script>` tag into any site (`public/widget.js` uses Shadow DOM so it never clashes with your site's CSS), or call `POST /api/chat` from any frontend or backend.
- **Multi-project from one deployment:** Configure multiple websites/businesses inside `src/lib/projects.ts` and route requests using `projectId`.
- **Two security-separated modes:**
  - **Customer Support & FAQ Mode (`mode: "customer"`):** Publicly answers FAQs, pricing, policies, and verified single-order lookups.
  - **Owner Business Insights Mode (`mode: "owner"`):** Protected by role verification (`src/lib/auth.ts`). Only verified owners/admins can query live revenue, expenses, inventory alerts, and customer insights—public visitors and standard staff are blocked.
- **Fully customizable & extendable:** Change the AI's personality, add your own FAQs, connect your own database/APIs via Gemini tool calling (`src/lib/tools.ts`), or swap the model in `src/lib/gemini.ts`.

---

## Quick Start (Run Locally or Fork & Customize)

### 1. Clone & Install

```bash
git clone https://github.com/Heistheddy/ai-hub.git
cd ai-hub
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Add your **free Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey):

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
AI_HUB_ADMIN_SECRET=choose_a_strong_passcode
```

*(Optional)* Add your Supabase credentials if you want live database lookups and owner business insights.

### 3. Start the Server

```bash
npm run dev
```

Open `http://localhost:3000` to test your assistant in the built-in playground and copy your embed snippet.

---

## How to Customize It for Your Own Website

Everything is modular so you can adapt it to any business or use case:

| What you want to change | File to edit |
|---|---|
| **Add your website, brand color, allowed domains, system prompt, & FAQs** | `src/lib/projects.ts` |
| **Add or edit AI tools / connect your own database or external APIs** | `src/lib/tools.ts` |
| **Change the LLM model, temperature, or swap AI providers** | `src/lib/gemini.ts` |
| **Customize owner/admin authentication rules** | `src/lib/auth.ts` |
| **Customize the floating chat widget look & behavior** | `public/widget.js` |
| **Customize the AI Hub dashboard UI** | `src/app/page.tsx` |

### Adding a New Website in `src/lib/projects.ts`

Add a new entry inside the `PROJECTS` object:

```ts
'my-store': {
  id: 'my-store',
  name: 'My Store',
  tagline: '24/7 Shopping & Order Assistant',
  brandColor: '#10b981',
  currency: 'USD ($)',
  allowedOrigins: ['https://mystore.com', 'https://www.mystore.com'],
  systemInstructions: `You are the helpful AI assistant for My Store...`,
  samplePrompts: {
    customer: ['What is your return policy?', 'How long does shipping take?'],
    owner: ['How are sales doing this week?'],
  },
  faqs: [
    {
      topic: 'Shipping',
      question: 'How fast do you ship?',
      answer: 'Orders ship within 24 hours with tracking.',
    },
  ],
}
```

---

## Integrate Into Any Website

### Option 1: Drop-In Floating Widget (HTML, PHP, WordPress, cPanel, Shopify, etc.)

Paste this single script tag before `</body>` on any website:

```html
<script
  src="https://your-ai-hub-url.vercel.app/widget.js"
  data-project="my-store"
  data-title="My Store AI"
  data-color="#10b981"
></script>
```

### Option 2: Direct REST API (`POST /api/chat`)

Call the endpoint from React, Next.js, Vue, mobile apps, or backend servers:

```js
const response = await fetch('https://your-ai-hub-url.vercel.app/api/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    // Optional for Owner mode:
    // Authorization: `Bearer ${accessToken}`,
  },
  body: JSON.stringify({
    projectId: 'my-store',
    mode: 'customer', // 'customer' or 'owner'
    message: 'What is your return policy?',
    history: [],
  }),
});

const data = await response.json();
console.log(data.reply);
```

---

## Deploy for Free on Vercel

1. Fork or push this repository to your GitHub account.
2. Import the repository into [Vercel](https://vercel.com).
3. Add `GEMINI_API_KEY` (and any optional database/admin variables) in **Project Settings -> Environment Variables**.
4. Click **Deploy** and embed `https://your-project.vercel.app/widget.js` on as many websites as you want!

---

## Contributing & Modifications

Forks, pull requests, and custom modifications are welcome! Feel free to adapt this project for personal or commercial websites under the [MIT License](./LICENSE).
