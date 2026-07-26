# 🛍️ EveStore — AI-Powered Smart Retail & Virtual Try-On Platform

> **EveStore** is a full-stack AI-powered smart retail platform developed as our **final graduation project**. It combines immersive shopping with Artificial Intelligence, Augmented Reality, and modern web technologies to deliver an engaging and personalized online fashion shopping experience.

![Homepage](./screenshots/homePage1.png)

---

# 🎯 Project Objectives

EveStore aims to redefine the online fashion shopping experience by integrating Artificial Intelligence and immersive technologies into a modern e-commerce platform. Customers can explore products in 3D, preview them using WebAR, virtually try on outfits using AI, and receive personalized shopping recommendations through a RAG-powered AI assistant. The platform also provides administrators with powerful tools for inventory management, analytics, order processing, and AR content management.

---

# ✨ Features

## 🛒 Customer Experience

- 🤖 AI Virtual Try-On powered by **FASHN AI**
- 👗 Interactive Dressing Room
- 🧠 RAG-powered AI Shopping Assistant using **Groq**
- 🕶️ Interactive 3D Product Viewer
- 📱 WebAR Product Preview
- 🔍 Advanced Search & Product Filtering
- ❤️ Wishlist & Shopping Cart
- 🔐 Secure JWT Authentication

---

## 👩‍💼 Admin Portal

- 📊 KPI & Revenue Dashboard
- 📦 Product Management
- 🗂️ Category & Collection Management
- 📋 Order Tracking & Management
- 📈 Sales Analytics
- 🧊 AR Asset Management
- 👥 User & Session Management

---

# 📸 Project Screenshots

## 🏠 Homepage

| Landing Page | Homepage |
|--------------|----------|
| ![](./screenshots/homePage1.png) | ![](./screenshots/homePage2.png) |

---

## 🛍️ Shopping Experience

| Shop | AI Shopping Assistant |
|------|-----------------------|
| ![](./screenshots/ShopPage.png) | ![](./screenshots/Chatbot.png) |

---

## 🤖 AI Virtual Try-On

| AI Try-On | Dressing Room |
|-----------|---------------|
| ![](./screenshots/AItryOn.png) | ![](./screenshots/dressingroom.png) |

---

## 🕶️ 3D & WebAR

| 3D Product Viewer | WebAR Preview |
|-------------------|---------------|
| ![](./screenshots/3D.png) | ![](./screenshots/AR.jpeg) |

---

## 📊 Admin Dashboard

![](./screenshots/dashboard.png)

---

# 🏗️ System Architecture

![](./screenshots/systemArchitecture.png)

---

# 🛠️ Tech Stack

### Frontend
- React
- Electron
- Context API
- Axios
- HTML5
- CSS3

### Backend
- Node.js
- Express.js
- REST API
- JWT Authentication

### Database
- PostgreSQL
- Prisma ORM

### Artificial Intelligence
- Groq (RAG Shopping Assistant)
- FASHN AI (Virtual Try-On)

### 3D & Augmented Reality
- GLB Models
- MyWebAR

### Payments & Services
- Chargily Payment Gateway
- Email Notifications

---

# 🚀 Getting Started

## Prerequisites

- Node.js v18+
- PostgreSQL

---

## Clone the Repository

```bash
git clone https://github.com/your-username/evestore.git
cd evestore
```

---

## Install Dependencies

```bash
npm install
```

---

## Configure Environment Variables

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/evestore

JWT_SECRET=your_jwt_secret

GROQ_API_KEY=your_groq_api_key

FASHN_API_KEY=your_fashn_api_key
```

---

## Run Database Migrations

```bash
npx prisma migrate dev
```

---

## Start the Development Server

```bash
npm start
```

Then open:

```
http://localhost:3000
```

---

# 🧠 AI Technologies

- Retrieval-Augmented Generation (RAG)
- AI Shopping Assistant
- AI Virtual Try-On
- Personalized Fashion Recommendations
- Intelligent Product Discovery

---

# 🎓 Academic Project

**EveStore** was developed as our **final graduation project** in Computer Science. The project demonstrates the integration of Artificial Intelligence, Augmented Reality, 3D visualization, and modern full-stack web development to create an intelligent and immersive fashion retail platform.

---

# 📄 License

This project is intended for academic and portfolio purposes.
