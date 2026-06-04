import { connectDB, TransactionModel } from "../_lib";

export default async function handler(req: any, res: any) {
  try {
    await connectDB();

    const id = typeof req.query?.id === "string" ? req.query.id : undefined;
    if (!id) {
      return res.status(400).json({ error: "Missing transaction id" });
    }

    if (req.method === "PUT") {
      const updatedTx = await TransactionModel.findByIdAndUpdate(id, req.body, { new: true });
      if (!updatedTx) {
        return res.status(404).json({ error: "Transaction not found" });
      }
      return res.status(200).json(updatedTx);
    }

    if (req.method === "DELETE") {
      const deletedTx = await TransactionModel.findByIdAndDelete(id);
      if (!deletedTx) {
        return res.status(404).json({ error: "Transaction not found" });
      }
      return res.status(200).json({ message: "Transaction deleted successfully" });
    }

    res.setHeader("Allow", "PUT,DELETE");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to process transaction" });
  }
}
