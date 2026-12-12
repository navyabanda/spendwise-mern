SpendWise — MERN Stack Personal Expense & Budget Tracker

1. Project Name and Description

SpendWise is a full-stack personal expense and budget tracking web application built using the MERN stack (MongoDB, Express.js, React.js, and Node.js). It helps users track daily expenses across categories, search or filter transactions, and monitor their remaining monthly budget in real time.

2. Features and Functionality

Full CRUD Operations: Create, view, edit, and delete expense records persisted in MongoDB.

Budget Overview Dashboard: Automatically calculates total spending, remaining monthly balance, and percentage of budget used.

Search & Category Filtering: Filter transactions by category or search by title and notes.

Input Validation & Error Handling: Validates required fields and positive numeric amounts on both the frontend and backend, displaying clear notifications.

3. Technologies Used

Frontend: React.js (Vite), Tailwind CSS, Axios, Lucide React

Backend: Node.js, Express.js

Database: MongoDB & Mongoose ODM

AI Development Assistant: CodeZero / Code0 VS Code Extension

4. Application Architecture

The project follows a clean client-server structure:

spendwise-mern/
├── backend/
│   ├── controllers/     # Request handling & business logic (expenseController.js)
│   ├── models/          # Mongoose schemas & validation rules (Expense.js)
│   ├── routes/          # RESTful Express API endpoints (expenseRoutes.js)
│   ├── .env.example     # Environment variable template
│   └── server.js        # Express app setup, middleware & MongoDB connection
├── frontend/
│   └── src/
│       ├── services/    # Centralized Axios API client (api.js)
│       ├── App.jsx      # Main dashboard, form & transaction list UI
│       └── main.jsx     # React entry point
├── screenshots/         # App & workflow screenshots
├── .gitignore           # Ignored files and folders
└── README.md            # Project documentation


Data Flow: React (App.jsx) sends HTTP requests via Axios (api.js) to Express REST routes (/api/expenses), which invoke controller functions to query or update MongoDB through Mongoose models and return JSON responses.

5. Setup and Installation Instructions

Prerequisites

Node.js (v18+ recommended)

MongoDB Atlas URI or local MongoDB instance

Installation Steps

Clone the repository:

git clone https://github.com/navyabanda/spendwise-mern.git
cd spendwise-mern


Install backend dependencies:

cd backend
npm install


Configure environment variables:
Create a .env file inside backend/ based on .env.example:

PORT=5000
MONGO_URI=your_mongodb_connection_string


Install frontend dependencies:

cd ../frontend
npm install


6. Instructions to Run the Application

Start the backend server (from backend/):

node server.js


The API server runs on http://localhost:5000.

Start the frontend development server (from frontend/):

npm run dev


Open http://localhost:5173 in your browser.

7. Screenshots / Demonstration

Dashboard & Summary Cards: ![Dashboard](./screenshots/dashboard.png)

8. AI Development Experience (CodeZero / Code0)

During development, I used the AI coding assistant inside VS Code to review schema validations, check controller edge cases, inspect frontend API integration, and test endpoints before pushing the project to GitHub.

9. Specific Tasks Completed Using AI Assistance

Mongoose Schema Validation Review (backend/models/Expense.js): Checked field requirements, positive amount validation, string trimming, and category options, then verified invalid payloads are rejected properly.

Controller Error & Edge-Case Check (backend/controllers/expenseController.js): Reviewed try/catch handling and invalid ID / missing record responses for GET, POST, PUT, and DELETE routes.

Frontend API Connection Review (frontend/src/App.jsx): Checked how App.jsx connects to http://localhost:5000/api/expenses, handles loading/error states, and updates UI state after create, edit, and delete actions.

10. Known Limitations

Single-User Mode: User authentication/login is not yet implemented; all expenses share one workspace.

Budget Persistence: The monthly budget input starts at a default value on reload while expense records persist in MongoDB.