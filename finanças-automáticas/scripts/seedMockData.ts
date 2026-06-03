import dotenv from "dotenv";
import mongoose from "mongoose";
import { generateMockTransactions } from "../src/lib/mockData.ts";

dotenv.config({ path: ".env.local" });
dotenv.config();

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("MONGODB_URI is not set. Configure it in .env.local or .env.");
  process.exit(1);
}

const transactionSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    category: { type: String, required: true },
    type: { type: String, required: true },
    totalInstallments: { type: Number },
    currentInstallment: { type: Number },
    totalAmount: { type: Number },
    isFixed: { type: Boolean },
  },
  { timestamps: true }
);

const TransactionModel =
  mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);

async function seedMockData() {
  await mongoose.connect(uri);

  const mockTransactions = generateMockTransactions();

  const operations = mockTransactions.map((tx) => {
    const { id, ...doc } = tx;

    return {
      updateOne: {
        filter: {
          date: doc.date,
          description: doc.description,
          amount: doc.amount,
          category: doc.category,
          type: doc.type,
          totalInstallments: doc.totalInstallments ?? null,
          currentInstallment: doc.currentInstallment ?? null,
          totalAmount: doc.totalAmount ?? null,
          isFixed: doc.isFixed ?? null,
        },
        update: { $setOnInsert: doc },
        upsert: true,
      },
    };
  });

  const result = await mongoose.connection
    .collection("transactions")
    .bulkWrite(operations as any, { ordered: false });

  console.log(`Inserted: ${result.upsertedCount}`);
  console.log(`Already existing: ${mockTransactions.length - result.upsertedCount}`);
  console.log(`Total processed: ${mockTransactions.length}`);
}

seedMockData()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error("Failed to seed mock data:", error);
    await mongoose.disconnect();
    process.exit(1);
  });
