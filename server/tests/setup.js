require("dotenv").config();

const mongoose = require("mongoose");

beforeAll(async () => {
  if (!process.env.MONGO_URI_TEST) {
    throw new Error("MONGO_URI_TEST must be set to run API tests.");
  }

  await mongoose.connect(process.env.MONGO_URI_TEST);
});

afterAll(async () => {
  await mongoose.disconnect();
});

async function clearCollections(...models) {
  await Promise.all(models.map((Model) => Model.deleteMany({})));
}

module.exports = { clearCollections };
