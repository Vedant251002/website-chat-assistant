# Website Chat Assistant

**A chat bubble for any business website. It answers visitors' questions from the business's own pages, says so honestly when it doesn't know, and collects the name and number of anyone who wants a call back.**

![The chat on a clinic's website](docs/screenshots/01-chat-on-website.png)

## In plain English

Most visitors to a small business website have the same questions: prices, timings, location, "do you do this?". If the answer is hard to find, they leave, and the business never knows they were there.

This assistant sits in the corner of the website and answers straight away:

- **Answers from the business's own pages.** Add the website's pages (or type the answers in), and it replies with the exact price, time or detail, and shows which page it came from.
- **Never makes things up.** If the answer isn't on the pages, it says "I'm not sure" and offers a call back instead of guessing.
- **Turns visitors into leads.** When someone wants a call, a booking or a quote, it asks for their name and phone number and puts them on the owner's lead list.
- **Shows what customers ask.** The owner sees every conversation, and a list of questions it couldn't answer, so they know exactly what to add to their website.
- **One line to install.** Works on WordPress, Wix, Shopify or any hand-made website, on computers and phones.
- **AI is optional.** Out of the box it answers by quoting the business's pages, at no cost. With an AI key, it writes friendlier answers, still only from the same pages.

**Who it is for:** clinics, coaching classes, interior designers, real estate agents, hotels, restaurants, salons, repair services and any business that gets questions through its website.

## See it in action

A visitor asks about prices, asks a follow-up, asks something the website doesn't cover, and leaves their number:

![A visitor chatting, then the owner's dashboard](docs/screenshots/demo.gif)

| Owner's overview | Every lead in one list |
|---|---|
| ![Overview](docs/screenshots/03-overview.png) | ![Leads](docs/screenshots/04-leads.png) |

| One conversation | What it knows |
|---|---|
| ![Conversation](docs/screenshots/05-conversation.png) | ![Knowledge](docs/screenshots/06-knowledge.png) |

| On a phone | Adding it to a website |
|---|---|
| ![Phone](docs/screenshots/08-phone.png) | ![Install](docs/screenshots/07-install.png) |

The screenshots use a sample website for a fictional dental clinic, included in this project.

---

## For developers

### Run it locally

```bash
npm install
cp .env.example .env
npm run db:push        # creates the SQLite database
npm run db:seed        # learns the sample clinic website and replays a week of chats
npm run build && npm start   # http://localhost:3000
```

- Owner's dashboard: http://localhost:3000
- Sample website with the chat bubble: http://localhost:3000/demo-site

No account, key or internet connection is needed for the demo.

### Add it to a website

```html
<script src="https://YOUR-APP-ADDRESS/widget.js" data-site-key="YOUR_SITE_KEY" data-color="#0e7490" async></script>
```

The **Add to your website** page shows this line with the right address and key. The widget opens the chat in an iframe, so it never clashes with the website's own styles.

### How it works

| Part | Where |
|---|---|
| Finding the right part of the pages (BM25 search, everyday word matching, follow-up questions) | `src/lib/search.ts` |
| Writing the answer, knowing when not to answer, call-back requests | `src/lib/answer.ts` |
| Reading a website page safely (no private network addresses, redirects checked) | `src/lib/fetchPage.ts` |
| Chat and lead APIs, with a per-visitor message limit | `src/app/api/chat`, `src/app/api/lead`, `src/lib/limit.ts` |
| The embeddable bubble and chat window | `public/widget.js`, `src/components/ChatWindow.tsx` |
| Owner's dashboard | `src/app/(admin)/` |
| Data model | `prisma/schema.prisma` (SQLite; switch the provider to PostgreSQL for production) |

Each answer must match enough of the question's meaning (rare words count more) or the assistant says it doesn't know. A follow-up like "is the crown included?" is read together with the previous question. With an AI key, the model only sees the best-matching parts of the pages and is told to reply "UNKNOWN" if they don't answer the question.

Set `DASHBOARD_PASSWORD` before putting it online. The chat itself stays open to visitors.

### Tests

```bash
npm test
```

Covers real questions against the sample clinic (prices, everyday words, follow-ups, saying "not sure" instead of guessing, call-back requests), splitting and ranking pages, reading HTML, refusing private network addresses, and the message limit.

### Tech

Next.js 14, TypeScript, Tailwind CSS, Prisma with SQLite, Vitest, and a dependency-free widget script.
