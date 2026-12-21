const connectDB = require("./config/db");
const app = require("./app");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.warn("Warning: JWT_SECRET is not set in server/.env");
  }
  await connectDB();
  if (!process.env.VERCEL) {
    app.listen(PORT, () => {
      console.log(`Server started on port ${PORT}`);
    });
  }
};

startServer();

module.exports = app;
