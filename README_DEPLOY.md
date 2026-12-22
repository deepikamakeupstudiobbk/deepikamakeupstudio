# Deepika Sharma Makeup Studio & Academy — Deployment Guide

This codebase runs in full-stack mode (`npm run dev` / `npm start`) with built-in server-side storage (`data/studio_state.json` & `data/uploads/`) for website content, services, gallery, certificates, appointment requests, and the AI Chatbot.

---

## 1. Environment Variables
Set these environment variables in your deployment environment:
- `ADMIN_PASSCODE` (Optional — overrides Owner Admin Panel passcode; otherwise set via first-run Admin setup)
- `SESSION_SECRET` (Random secret for signing Admin sessions)
- `GEMINI_API_KEY` (For the multilingual AI Chatbot Assistant)

---

## 2. Google Drive Media References (`deepikamakeupstudibbk@gmail.com`)
1. Upload studio photos or bridal showcase videos to Google Drive.
2. Right-click the file -> **Share** -> set General Access to **Anyone with the link (Viewer)**.
3. Paste the share link under `/admin` -> **Image Gallery** -> **Add Google Drive Photo / Video Reference**.

---

## 3. Build & Start
1. Build with `npm run build`.
2. Start with `npm start` (`tsx server.ts`).
