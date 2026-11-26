# ♻️ Smart Food Waste Management System

A full-stack web application designed to reduce food waste by connecting food donors with people who can use surplus food. The platform allows users to list available food, explore listings, and claim food through a simple web interface.

## 🌟 Overview

Food that is still safe to consume often goes to waste. This project aims to make surplus food sharing easier by providing a digital platform where donors can list excess food and potential recipients can discover it.

## ✨ Features

- **Food Listing** – Add surplus food with name, quantity, donor details, and location.
- **Food Discovery** – Browse and search available food listings.
- **Location-Based Selection** – Select food pickup locations using a map.
- **Food Claiming** – Allow users to request/claim listed food.
- **Expiry Management** – Include expiry time for food listings.
- **Responsive Interface** – Web interface built using React.

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Frontend tooling | Vite, JavaScript, CSS |
| Backend | Java, Spring Boot |
| API | REST API |
| Database | MySQL |
| ORM | Spring Data JPA / Hibernate |
| Tools | Eclipse, VS Code, Postman, Git, GitHub |

## 🏗️ Project Structure

```text
Smart-Food-Waste-Management/
│
├── food waste api/
│   └── food-waste-api/
│       ├── src/
│       ├── pom.xml
│       └── mvnw.cmd
│
├── food-waste-frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## ⚙️ Running the Project Locally

### 1. Clone the repository

```bash
git clone https://github.com/kumethayashwanth123/smart-food-waste-management.git
```

### 2. Backend Setup

- Open the `food-waste-api` project in Eclipse.
- Create a MySQL database named `food_waste_db`.
- Configure your MySQL username and password in the Spring Boot environment settings.
- Run `FoodWasteApiApplication.java`.
- The backend runs on:

```text
http://localhost:8081
```

### 3. Frontend Setup

Navigate to the frontend folder:

```bash
cd food-waste-frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

Open the local URL shown in your terminal by Vite.

## 🎯 Project Goal

To encourage food sharing, reduce avoidable food waste, and make surplus food easier to discover and distribute through a web-based platform.

## 👨‍💻 Developed By

**Kumetha Yashwanth**

B.Tech – Computer Science Engineering (Artificial Intelligence & Machine Learning)

GitHub: [kumethayashwanth123](https://github.com/kumethayashwanth123)
