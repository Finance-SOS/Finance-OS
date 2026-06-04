import { connectDB, TransactionModel } from "../_lib";

export default async function handler(req: any, res: any) {
  try {
    await connectDB();

    if (req.method === "GET") {
      const transactions = await TransactionModel.find().sort({ date: -1 });
      return res.status(200).json(transactions);
    }

    if (req.method === "POST") {
      const newTx = new TransactionModel(req.body);
      const savedTx = await newTx.save();
      return res.status(201).json(savedTx);
    }

    res.setHeader("Allow", "GET,POST");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to process transactions" });
  }
}
