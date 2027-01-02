require("dotenv").config();

const mongoose = require("mongoose");

beforeAll(async () => {
  if (!process.env.MONGO_URI_TEST) {
    throw new Error(
      "Database-backed API tests are disabled because MONGO_URI_TEST is not configured. Set MONGO_URI_TEST to an isolated test database to re-enable them.",
    );
  }

  await mongoose.connect(process.env.MONGO_URI_TEST);
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

async function clearCollections(...models) {
  await Promise.all(models.map((Model) => Model.deleteMany({})));
}

module.exports = { clearCollections };
