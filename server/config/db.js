const mongoose = require("mongoose");

const CONNECTION_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

async function connectDB(uri) {
  if (!uri) {
    throw new Error("MONGO_URI is not defined. Add it to server/.env");
  }

  mongoose.connection.on("disconnected", function onDisconnected() {
    console.warn("MongoDB disconnected");
  });

  mongoose.connection.on("error", function onError(error) {
    console.error(`MongoDB error: ${error.message}`);
  });

  const connection = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${connection.connection.host}`);
}

function getDBStatus() {
  return CONNECTION_STATES[mongoose.connection.readyState] || "unknown";
}

module.exports = { connectDB, getDBStatus };
