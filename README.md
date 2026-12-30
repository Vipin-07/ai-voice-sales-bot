<div align="center">

# Aria · AI Voice Sales Assistant

**A bilingual browser prototype for practicing product conversations.**

[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel)](https://vercel.com/)

[Live demo](https://ai-voice-sales-bot-mu.vercel.app/) · [Download source ZIP](https://github.com/Vipin-07/ai-voice-sales-bot/archive/refs/heads/main.zip) · [Source](https://github.com/Vipin-07/ai-voice-sales-bot)

</div>

## About

Aria is a browser-based sales conversation prototype. It supports English and Hindi voice or typed input, product setup, transcripts, call controls, optional recording and local call history. The optional Groq integration generates replies and summaries. With no API key, a clearly labeled scripted demo works offline from external AI services.

This is a simulated browser conversation, not a telephone dialer or a measured sales-performance system.

## Features

| Feature | Description |
| --- | --- |
| Conversation | English/Hindi speech recognition, synthesis and typed input fallback |
| Call interface | Timer, transcript, hold, mute, speaker and optional recording |
| Product setup | Configure a fictional product, pitch and price |
| Insights | Estimated, not independently verified, sentiment and intent indicators |
| History | IndexedDB storage, transcript/recording downloads and CSV export |
| Demo mode | Safe scripted replies and summaries without a Groq key |

## Quick start

Node.js 20+ is required. No third-party npm packages are needed.

1. Download the ZIP or clone the repository.
2. Open the extracted project folder and run:

```bash
npm start
```

3. Visit **http://localhost:3000**. For a demo, use fictional responses and type in the transcript field. Enable the microphone first to try voice. Recording is off by default.

Windows users can also double-click `start.bat`.

### Optional AI mode

Copy `.env.example` to `.env.local` and add your own `GROQ_API_KEY`. Restart the local server. The `MODEL` setting is optional and must be a model available to your Groq account. Never commit the key.

## How it works

```text
Browser (voice or text)
        ↓
Local conversation interface
        ↓
POST /api/chat
        ↓
Scripted demo OR configured Groq model
        ↓
Reply, transcript and local summary
```

## Project layout

```text
ai-voice-sales-bot/
├── api/                  Chat and mode-status endpoints
├── docs/                 Walkthrough notes
├── public/
│   ├── index.html        Dashboard
│   └── assets/
│       ├── css/          Styles
│       └── js/           Browser conversation logic
├── tests/                Local smoke tests
├── .env.example
├── package.json
├── server.js             Local Node server
├── start.bat             Windows launcher
├── vercel.json
└── README.md
```

## Tests

```bash
npm test
```

Tests exercise static routes, demo chat and summary, bilingual response handling, and invalid requests without calling Groq.

## Deployment

Use Vercel or a Node-capable host. Set `GROQ_API_KEY` in the server environment only if AI mode is desired. GitHub Pages or Live Server alone cannot run the API.

## Privacy and limitations

- Use fictional customer details for a portfolio demonstration.
- Voice access is optional. Recording is off by default and requires consent.
- Conversation text is sent to Groq in configured AI mode. No-key demo mode uses built-in scripted responses.
- Browser recordings and call history stay on the current device; they are not a central CRM.
- Intent scores are estimates or simulated values, not measured buyer behavior. The app does not contact real customers.

## Contribute

Try the bilingual demo with fictional content; report a reproducible browser, speech or accessibility issue.

[Contribution guide](CONTRIBUTING.md) · [Open issues](https://github.com/Vipin-07/ai-voice-sales-bot/issues)

If this project has been useful to you, consider starring it on GitHub. Feedback and thoughtful contributions are welcome.

## Developer

**Vipin Bhardwaj** · [GitHub](https://github.com/Vipin-07) · [LinkedIn](https://www.linkedin.com/in/vipin-bhardwaj-55a5a93a9/)

Fork or download the code to run and customize your own independent copy.

## License

The original source code is licensed under the [MIT License](LICENSE) within the explicitly stated code-only scope. Branding, screenshots, datasets, model weights, media, third-party materials and other non-code content are excluded. Third-party components retain their own licenses.
