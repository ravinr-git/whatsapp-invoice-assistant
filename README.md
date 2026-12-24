# WhatsApp Invoice Assistant

An AI assistant that reads invoices, checks them, logs them in a Google Sheet, and tells you on WhatsApp which ones need a look. You can also ask it questions, or send it a photo of a paper bill.

Built with n8n, Google Drive, Google Sheets, WhatsApp Cloud API and OpenRouter.

[![Five screens from the demo video](docs/preview.jpg)](docs/demo.mp4)

**[Watch the 52-second demo](docs/demo.mp4)**
https://github.com/user-attachments/assets/83d2be43-c329-4a70-8102-65ae094d7c36

## How it started

I was following Ed Donner's AI course when one lesson sent a push notification. I thought, "Why not a WhatsApp message?" That one thought became this.

I picked invoices because the problem is real: the same bill can arrive twice in two different layouts, and a wrong GST amount is easy to miss.

## What it does

- **Reads any layout:** typed PDFs, scanned PDFs, and photos of paper bills.
- **Checks every invoice:** duplicates, GST, line items, totals, dates and currency.
- **Sends one alert per batch**, listing only the invoices that need attention.
- **Answers questions on WhatsApp**, such as "Which invoices are faulty?"
- **Sends a daily summary** at 7 pm, and an alert if a workflow fails.

In the demo recording, it processed 10 sample invoices in under 3 minutes and flagged 6.

## How it works

```mermaid
flowchart LR
    A[Drive folder] --> B[Invoice Intake]
    P[WhatsApp photo or PDF] --> C[Invoice Chat]
    B --> D[Process One Invoice]
    C --> D
    D --> E{File type}
    E -->|Typed PDF| F[Extract text]
    E -->|Scan or photo| G[AI reads the image]
    F --> H[AI picks out the fields]
    G --> H
    H --> I[Fixed rules check them]
    I --> J[(Google Sheet)]
    D --> K[WhatsApp alert or reply]
    Q[WhatsApp question] --> C
    C --> L[Invoice Lookup]
    J --> L
    L --> M[WhatsApp answer]
    J --> S[Daily Summary]
```

**The main design choice: AI does the reading, and fixed rules do the checking.** The AI is told to copy what is printed and never correct it. Plain JavaScript then does the maths, so the same invoice data always gets the same result.

| Workflow | Job |
|---|---|
| `1-process-one-invoice` | Reads, checks, logs and files one invoice |
| `2-invoice-lookup` | Filters the log and works out counts and totals |
| `3-invoice-intake` | Watches the folder and sends one alert per batch |
| `4-invoice-chat` | Answers questions and accepts photos or PDFs |
| `5-daily-summary` | Sends the day's summary |
| `6-invoice-error-alert` | Sends a message when a workflow fails |

## Statuses

`OK`, `Duplicate`, `GST mismatch`, `Line items mismatch`, `Total mismatch`, `Missing invoice number`, `Missing date`, `Future date`, `Old date`, `Foreign currency`, `Not an invoice`, `Scanned, needs review`

## Testing

```
npm install
npm test
```

This runs 70 cases against the checking code taken directly from the workflow file. It needs no AI, internet connection or n8n once installed.

I also tested the full assistant on 10 new invoices in layouts it had not seen. **On the first run, 9 of 10 statuses and 67 of 70 details were correct.** I fixed what it missed, and all 10 then passed. The first-run score is the fairer guide to how it handles something new.

## What I learned

- **AI can skip a step it was told never to skip.** The chat once repeated an old answer instead of reading the sheet, even though its instructions said not to. The sheet is now read before the AI sees the question, so the step can't be skipped.
- **Fixing one thing can break another.** That fix made it say an invoice had no payment terms when it did. Retesting older questions caught it.
- **A real photo is harder than a sample.** A sideways shop bill was misread by the low-cost model. The GST check flagged it.

## Limits

- Photos use a low-cost model that can misread sideways or creased bills. The checks catch wrong amounts, but **not a wrong item name**. For real use, change the model in the `Read photo` node to a stronger one.
- The rules are written for Indian GST invoices. Others are logged but flagged as `Foreign currency`.
- Credit notes are flagged as `Not an invoice`, and their amounts are not subtracted.
- It flags invoices for a person to check. It does not approve or pay anything.
- This is a portfolio project tested on sample data, and has not been used in a live business.

## Set it up

You need n8n, a Google Cloud project with the Drive and Sheets APIs turned on, a Meta app with WhatsApp Cloud API, and an OpenRouter account with credit.

1. **Sheet:** make a Google Sheet with a tab called `Invoices` and import `template/invoice-log-template.csv`.
2. **Drive folders:** make three, for new invoices, processed invoices, and files sent on WhatsApp.
3. **Import the workflows** from `workflows/`, in number order.
4. **Add your credentials** to each Google, WhatsApp and OpenRouter node.
5. **Replace the placeholders:**

| Placeholder | Replace with |
|---|---|
| `YOUR_GOOGLE_SHEET_ID` | The ID in your sheet's web address |
| `YOUR_INBOX_FOLDER_ID` | Folder for new invoices |
| `YOUR_PROCESSED_FOLDER_ID` | Folder for finished invoices |
| `YOUR_WHATSAPP_FOLDER_ID` | Folder for files sent on WhatsApp |
| `YOUR_PHONE_NUMBER_ID` | Phone number ID from your Meta app |
| `YOUR_WHATSAPP_NUMBER` | Your number with country code, digits only, such as `919876543210` |
| `PROCESS_ONE_INVOICE_WORKFLOW_ID` | Select your imported workflow in the node |
| `INVOICE_LOOKUP_WORKFLOW_ID` | Select your imported workflow in the node |

6. **Turn on failure alerts:** in the settings of workflows 2 to 5, choose `Invoice Error Alert` as the error workflow.
7. **Let WhatsApp reach n8n:** if n8n runs on your own computer, start ngrok with `docs/ngrok-policy.example.yml` and set n8n's `WEBHOOK_URL` to your ngrok address. Open that address in a browser and **make sure the n8n editor is blocked**.
8. **Publish all six**, then drop a file from `sample-invoices/` into your inbox folder.

**Good to know**
- `Process One Invoice` starts with a node called `Google Drive Trigger`. It is really started by other workflows, and the name is kept because the code refers to it.
- The chat answers only the number you list in the two filter nodes of `Invoice Chat`.
- While a Google Cloud app is in Testing mode, its login expires after 7 days.
- Invoice text is sent to the AI provider you choose through OpenRouter. Check that this is acceptable before using real documents.

## Sample data

Every company, GSTIN and amount in `sample-invoices/` is made up. Some invoices contain deliberate mistakes.

## Contact

Built by **Ravin R**, with help from Claude for code, testing and debugging.

Want something like this for your business? [Message me on LinkedIn](https://www.linkedin.com/in/ravin-r).
