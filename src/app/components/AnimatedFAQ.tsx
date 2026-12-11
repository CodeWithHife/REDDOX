"use client";

import React, { useState } from "react";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FAQItem[] = [
  {
    id: "fq-1",
    question: "Is REDDOX free to use for our church?",
    answer:
      "Yes. Every core feature — member management, PDF/image roster import, live QR attendance check-in, visitor follow-up, finances, sermon library, reports, and staff role invitations — is completely free with no member limits or card required.",
  },
  {
    id: "fq-2",
    question: "How does live QR entrance attendance work?",
    answer:
      "Generate a live entrance QR code right from your Attendance tab. Worshippers scan it with any phone camera, fill out a quick church check-in form with the REDDOX logo, and appear immediately inside your dashboard attendance feed.",
  },
  {
    id: "fq-3",
    question: "How do staff and department leader invitations work?",
    answer:
      "General Admins can invite ushers, treasurers, media leads, or pastors via a personalized WhatsApp invite link. On their first visit, the invited worker creates an account and lands inside their dedicated role-scoped workspace—only seeing the sections assigned to them.",
  },
  {
    id: "fq-4",
    question: "Can we import an existing church member list quickly?",
    answer:
      "Yes. Inside the Members directory, upload a PDF or photo of your church register or spreadsheet and REDDOX detects and imports the member names, departments, and phone numbers cleanly into your dashboard.",
  },
  {
    id: "fq-5",
    question: "How do we follow up with first-time visitors?",
    answer:
      "When you record a first-time guest in Attendance or Visitors, you can immediately send a personalized WhatsApp welcome message and trigger a 5-day follow-up reminder so no newcomer slips through the cracks.",
  },
  {
    id: "fq-6",
    question: "Can we upload sermons without a YouTube or audio link?",
    answer:
      "Yes. Alongside video/audio links, pastors and media teams can upload sermon PDF outlines or paste written sermon notes directly into the Sermons & Media library.",
  },
  {
    id: "fq-7",
    question: "Does REDDOX work on mobile phones and include support?",
    answer:
      "Yes. Every dashboard section is built to work cleanly on phones, tablets, and desktops. You also get an interactive User Guide inside Settings and direct WhatsApp support whenever your team needs help.",
  },
];

export default function AnimatedFAQ() {
  const [openId, setOpenId] = useState<string | null>("fq-1");

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="normal-faq-wrapper">
      <div className="normal-faq-list">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          const headerId = `faq-h-${item.id}`;
          const contentId = `faq-c-${item.id}`;

          return (
            <div
              key={item.id}
              className={`normal-faq-item ${isOpen ? "open" : ""}`}
            >
              <button
                id={headerId}
                type="button"
                className="normal-faq-question-btn"
                onClick={() => toggleItem(item.id)}
                aria-expanded={isOpen}
                aria-controls={contentId}
              >
                <span className="normal-faq-title">{item.question}</span>
                <span className="normal-faq-plus" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <line x1="12" y1="5" x2="12" y2="19" strokeWidth="2.4" strokeLinecap="round" />
                    <line x1="5" y1="12" x2="19" y2="12" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                </span>
              </button>

              <div
                id={contentId}
                role="region"
                aria-labelledby={headerId}
                className={`normal-faq-body ${isOpen ? "expanded" : "collapsed"}`}
              >
                <div className="normal-faq-inner">
                  <p>{item.answer}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
