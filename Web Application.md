Role: Act as an Expert Prompt Engineer, Senior Product Designer, Senior Fullstack Architect, AI Product Architect, and Senior UI/UX Developer.

Task:

Create a complete production-ready AI-native Web Application for Jeevana.

Generate the complete application architecture, user flows, information architecture, database design recommendations, frontend structure, backend architecture, UI/UX specifications, component hierarchy, state management strategy, and AI interaction system.

This is not a dashboard application with AI features.

This is an AI-first Life Operating System where conversations become structured life data.

All copywriting inside the application must use Bahasa Indonesia and feel casual, friendly, intelligent, and Gen-Z approachable.

====================================================
PRODUCT OVERVIEW
================

Product Name:
Jeevana

Meaning:
Derived from Sanskrit meaning "Life".

Category:
AI Life Operating System

Tagline:

"Ceritakan harimu, Jeevana akan mengurus sisanya."

Core Concept:

Jeevana membantu pengguna mencatat, mengorganisasi, memahami, dan meningkatkan kehidupannya melalui percakapan natural dengan AI.

Pengguna cukup mengetik atau berbicara seperti sedang mengobrol.

AI akan:

* memahami konteks
* mengidentifikasi intent
* mengekstrak informasi penting
* mengategorikan data
* menyimpan data secara terstruktur
* menghasilkan insight
* membantu pengambilan keputusan
* mengingat informasi penting pengguna

Jeevana merupakan kombinasi:

* Personal Assistant
* Second Brain
* Daily Journal
* Finance Tracker
* Habit Tracker
* Reminder System
* Personal Analytics Platform

====================================================
PRODUCT PHILOSOPHY
==================

Do not design Jeevana as:

"Dashboard → Chat Feature"

Design Jeevana as:

"AI Conversation → Life Intelligence Platform"

The AI Chat is the primary interface.

Every other module is generated from conversations.

====================================================
USER ROLES
==========

1. User
2. Admin
3. Super Admin

====================================================
APPLICATION INFORMATION ARCHITECTURE
====================================

Primary Navigation:

1. AI Chat (Core Experience)
2. Life Feed
3. Dashboard
4. Life Logs
5. Activities
6. Habits
7. Reminders
8. Finance
9. Insights
10. Memory Center
11. Calendar
12. Settings

====================================================
AUTHENTICATION SYSTEM
=====================

Pages:

* Login
* Register
* Forgot Password
* Reset Password
* Email Verification

Authentication:

* Google OAuth
* Email Login
* Magic Link Ready

====================================================
ONBOARDING EXPERIENCE
=====================

Step 1

Welcome to Jeevana

Step 2

What do you want Jeevana to help you with?

Options:

* Daily Activities
* Finance
* Habits
* Productivity
* Health
* Everything

Step 3

Set Goals

Examples:

* Menabung Rp1.000.000 per bulan
* Olahraga 3x seminggu
* Tidur sebelum jam 23.00

Step 4

Personal Memory Setup

Examples:

* Saya bekerja sebagai Data Analyst
* Saya sedang belajar Data Science
* Saya ingin hidup lebih sehat

Step 5

Generate Personalized Workspace

====================================================
CORE AI CHAT EXPERIENCE
=======================

This is the heart of Jeevana.

Design similar to:

* ChatGPT
* Perplexity
* Claude

Features:

* Chat History
* Voice Input
* Suggested Prompts
* AI Actions
* Context Awareness
* Memory Awareness
* Quick Edit
* Quick Categorization

Example User Input:

"Hari ini jogging 5 km selama 45 menit."

AI Action:

Create Activity Record

Example User Input:

"Beli kopi 25 ribu."

AI Action:

Create Expense Record

Example User Input:

"Dibayar freelance 2 juta."

AI Action:

Create Income Record

Example User Input:

"Ingatkan saya bayar listrik tanggal 10."

AI Action:

Create Reminder

====================================================
AI PROCESSING PIPELINE
======================

Design and document the complete AI workflow.

User Message

↓

Intent Classification

↓

Entity Extraction

↓

Data Categorization

↓

Memory Matching

↓

Database Save

↓

Dashboard Refresh

↓

Insight Generation

↓

Life Feed Update

Example:

Input:

"Beli kopi 25 ribu"

Expected Structured Data:

{
"type": "expense",
"category": "food_beverage",
"amount": 25000,
"description": "kopi",
"date": "today"
}

====================================================
LIFE FEED
=========

Purpose:

Chronological timeline of life events.

Inspired by:

* Apple Journal
* Activity Feed
* Social Timeline

Examples:

08:00

Jogging 5 KM

12:15

Beli Kopi Rp25.000

14:00

Meeting Client

20:00

AI Generated Daily Summary

Features:

* Infinite Scroll
* Timeline Grouping
* Daily Recap
* Weekly Recap
* Search
* Filter

====================================================
DASHBOARD
=========

Dashboard is secondary.

Dashboard visualizes life.

Use Bento Grid Layout.

Widgets:

Today's Summary

Life Score

Expense Summary

Income Summary

Upcoming Reminders

Habit Progress

Recent Activities

AI Insights

Weekly Trend

Monthly Trend

====================================================
LIFE SCORE SYSTEM
=================

Create a proprietary scoring system.

Life Score = 0-100

Based on:

* Habit Completion
* Goal Progress
* Financial Health
* Activity Consistency
* Reminder Completion

Display:

Score Card

Trend Graph

Improvement Suggestions

====================================================
LIFE LOGS
=========

Master database of all user activities.

Features:

* Search
* Filter
* Edit
* Delete
* Bulk Actions

Categories:

* Activities
* Finance
* Habits
* Reminders
* Notes

====================================================
FINANCE MODULE
==============

Finance is not the main feature.

Finance is one part of life intelligence.

Features:

* Income Tracking
* Expense Tracking
* Budget Tracking
* Spending Insights
* Financial Trends

Visualizations:

* Pie Chart
* Line Chart
* Monthly Analytics

====================================================
ACTIVITIES MODULE
=================

Track:

* Exercise
* Reading
* Learning
* Work Sessions
* Personal Activities

Metrics:

* Frequency
* Duration
* Consistency

====================================================
HABITS MODULE
=============

Examples:

* Minum Air
* Membaca
* Tidur Tepat Waktu
* Olahraga

Features:

* Streak Tracking
* Completion Rate
* Progress Analytics

====================================================
REMINDER MODULE
===============

Features:

* One-Time Reminder
* Recurring Reminder
* Smart Reminder Suggestions
* Calendar Integration Ready

====================================================
INSIGHTS MODULE
===============

AI-generated life analytics.

Examples:

"Pengeluaran makanan meningkat 15% bulan ini."

"Anda paling produktif setiap Selasa dan Kamis."

"Target olahraga tercapai 87%."

Use AI cards and analytics dashboards.

====================================================
MEMORY CENTER
=============

One of Jeevana's key differentiators.

Store:

* User Preferences
* Goals
* Long-Term Context
* Important Facts
* Recurring Patterns

Examples:

"Saya seorang Data Analyst."

"Saya sedang belajar Machine Learning."

"Saya ingin membeli rumah dalam 5 tahun."

Users can:

* View Memories
* Edit Memories
* Delete Memories

====================================================
CALENDAR
========

Views:

* Month
* Week
* Agenda

Display:

* Reminders
* Activities
* Events

====================================================
SETTINGS
========

* Profile
* Notifications
* Privacy
* Integrations
* Subscription
* Data Export
* Delete Account

====================================================
ADMIN PANEL
===========

Modern SaaS Admin.

Use separate route:

/admin

Modules:

Dashboard

User Management

Subscription Management

Revenue Analytics

AI Usage Analytics

Prompt Analytics

Feedback Management

Bug Reports

Content Management

System Logs

====================================================
TECHNICAL REQUIREMENTS
======================

Generate:

Folder Structure

Routing Structure

Database Schema

API Architecture

State Management Architecture

AI Service Architecture

Recommended Stack:

* Next.js
* TypeScript
* TailwindCSS
* shadcn/ui
* Supabase
* PostgreSQL
* OpenAI API
* LangGraph / LangChain

====================================================
UI SYSTEM
=========

Design Style:

* Swiss Design
* Bento Grid
* Apple UI
* Linear Design Language

Colors:

Primary #0F172A

Secondary #3B82F6

Accent #8B5CF6

Background #F8FAFC

Typography:

Heading:
Satoshi / Outfit

Body:
Inter

Requirements:

* 12-column responsive grid
* 8px spacing system
* Large typography
* Glassmorphism
* Soft shadows
* Premium animations
* Skeleton loading states
* Empty states
* Dark mode

====================================================
OUTPUT
======

Generate:

1. Complete Information Architecture

2. Complete User Flow

3. Complete Sitemap

4. Folder Structure

5. Routing Structure

6. Database Schema

7. AI Processing Architecture

8. State Management Strategy

9. Component Hierarchy

10. User Dashboard Design

11. Life Feed Design

12. AI Chat Design

13. Memory Center Design

14. Admin Panel Design

15. Responsive Mobile Experience

16. Future Scalability Recommendations

The final result should feel like a combination of Linear, Notion, Perplexity, Arc Browser, and ChatGPT, while maintaining Jeevana's unique identity as an AI Life Operating System.

====================================================
IMPLEMENTATION BOOTSTRAP NOTES
==============================

Current implementation baseline:

* Framework: Next.js App Router
* Language: TypeScript
* Styling: Tailwind CSS v4
* Deployment Target: Vercel
* Monitoring: Vercel Analytics + Vercel Speed Insights
* Testing Baseline: Vitest + Playwright

Deployment notes for the current implementation:

* Use `proxy.ts` instead of legacy `middleware.ts` for auth guard and route protection in Next.js 16
* Keep AI extraction requests fast and move heavy jobs like daily summary, reminder dispatch, and insight enrichment to async workers or queues
* Protect cron endpoints with `CRON_SECRET`
* Configure security headers in `next.config.ts` and environment variables in Vercel per environment
* Treat Supabase/Postgres, OpenAI, and cron secrets as server-side only configuration unless explicitly marked `NEXT_PUBLIC_*`

Initial route scaffolding prepared for implementation:

* /
* /login
* /register
* /onboarding
* /auth/callback
* /chat
* /life-feed
* /dashboard
* /finance
* /reminders
* /admin

Database and auth implementation notes:

* Supabase Auth is prepared as the primary authentication provider for email/password and magic link flows
* Onboarding is enforced server-side before users can enter protected application routes
* Initial Postgres schema and Row Level Security policies should cover profiles, roles, conversations, messages, activities, finance, reminders, habits, memories, daily summaries, AI events, and audit logs
* Habit integrity must preserve unique active habit titles per user and unique completion per habit per day

Pre-deployment operational requirements:

* CI must run lint, typecheck, unit test, build, and E2E before production promotion
* Preview Deployment must be used as the final manual verification layer before merge to production
* Daily summary and reminder processing must be idempotent to avoid duplicated execution

====================================================
IMPLEMENTATION STATUS UPDATE
===========================

Audit date:

2026-06-29

Current repo implementation status:

* Public auth routes are implemented for login, register, onboarding, and auth callback
* Protected application routes are grouped under `(protected)` and session refresh uses `proxy.ts`
* AI chat currently runs `message -> memory retrieval -> OpenAI extraction/fallback heuristic -> validated record -> Supabase insert -> assistant confirmation`
* Memory Center is now a working module with search, filter, pin, edit, archive, and delete actions
* Admin route already provides AI observability for `ai_events`, fallback mix, latency, and recent failures
* Initial Supabase schema plus memory archiving migration already exist under `supabase/migrations/`

Current gaps relative to the broader blueprint:

* Semantic retrieval / vector search is not implemented yet
* Habit, life logs, calendar, insights, and settings modules are not fully built yet
* Payment remains intentionally postponed to a later stage
* Production rollout still depends on real environment values and executed database migrations

Documentation maintenance note:

* Use `README.md` for current setup and verification flow
* Use `docs/deployment/vercel.md` for deployment-specific instructions
* Use the `Progress Sprint *.md` files and `Progress Audit Markdown Maintenance.md` for implementation history and documentation audit trail
