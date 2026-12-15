import mongoose from "mongoose";

// One database for every feature (GreenCycle + forum + directory + knowledge hub + products).
const connectDB = async () => {
  mongoose.connection.on("connected", () => console.log("Database Connected"));
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
  await mongoose.connect(uri, { dbName: process.env.DB_NAME || "plastic_cycle" });
};

export default connectDB;
