import dotenv from "dotenv";
import mongoose from "mongoose";
import { categoryLabels, categoryColors, categoryKeywords } from "../src/lib/constants";

dotenv.config({ path: ".env.local", override: true });
dotenv.config({ override: true });

const uri =
  process.env.MONGODB_URI ||
  process.env.MONGODB_URL ||
  process.env.MONGODB_CONNECTION_STRING;

if (!uri) {
  console.error("❌ ERRO: MONGODB_URI não está configurada no .env ou .env.local.");
  process.exit(1);
}

// User Schema (para encontrar usuários cadastrados)
const userSchema = new mongoose.Schema({
  email: { type: String, required: true },
});
const UserModel = mongoose.models.User || mongoose.model("User", userSchema);

// Category Schema
interface Category {
  userId: string;
  categoryId: string;
  label: string;
  color: string;
  icon?: string;
  keywords?: string[];
  isDefault?: boolean;
}

const categorySchema = new mongoose.Schema<Category>(
  {
    userId: { type: String, required: true, index: true },
    categoryId: { type: String, required: true },
    label: { type: String, required: true },
    color: { type: String, required: true },
    icon: { type: String },
    keywords: [{ type: String }],
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

categorySchema.index({ userId: 1, categoryId: 1 }, { unique: true });

const CategoryModel =
  (mongoose.models.Category as mongoose.Model<Category>) ||
  mongoose.model<Category>("Category", categorySchema);

// Ícones padrão mapeados por categoria
const DEFAULT_ICONS: Record<string, string> = {
  alimentacao: "Utensils",
  transporte: "Car",
  moradia: "Home",
  lazer: "Gamepad2",
  saude: "HeartPulse",
  educacao: "GraduationCap",
  vestuario: "Shirt",
  pet: "Dog",
  casa: "Armchair",
  impostos: "Receipt",
  investimentos: "TrendingUp",
  tecnologia: "Laptop",
  beleza: "Sparkles",
  presentes: "Gift",
  outros: "CircleDollarSign",
};

export async function exportCategoriesToDB() {
  console.log("🔌 Conectando ao MongoDB Atlas...");
  await mongoose.connect(uri!);
  console.log("✅ Conectado com sucesso ao banco de dados!");

  const ownerEmail = (process.env.OWNER_EMAIL || "").trim().toLowerCase();
  if (!ownerEmail) {
    console.error("❌ ERRO: OWNER_EMAIL não está configurada no .env ou .env.local.");
    process.exit(1);
  }

  const ownerUser = await UserModel.findOne({ email: ownerEmail }).lean();
  if (!ownerUser) {
    console.error(`❌ ERRO: Usuário proprietário (${ownerEmail}) não encontrado no banco.`);
    process.exit(1);
  }

  const userIds = [String((ownerUser as any)._id)];

  const baseCategories = Object.keys(categoryLabels).map((key) => ({
    categoryId: key,
    label: categoryLabels[key],
    color: categoryColors[key] || "#6b7280",
    icon: DEFAULT_ICONS[key] || "Tag",
    keywords: categoryKeywords[key] || [],
    isDefault: true,
  }));

  console.log(`📋 Total de categorias base para exportar: ${baseCategories.length}`);

  let totalUpserted = 0;
  let totalModified = 0;

  for (const userId of userIds) {
    const bulkOps = baseCategories.map((cat) => ({
      updateOne: {
        filter: { userId, categoryId: cat.categoryId },
        update: {
          $set: {
            userId,
            categoryId: cat.categoryId,
            label: cat.label,
            color: cat.color,
            icon: cat.icon,
            keywords: cat.keywords,
            isDefault: cat.isDefault,
          },
        },
        upsert: true,
      },
    }));

    const result = await CategoryModel.bulkWrite(bulkOps);
    totalUpserted += result.upsertedCount;
    totalModified += result.modifiedCount;
  }

  const totalInCollection = await CategoryModel.countDocuments();

  console.log("\n=======================================================");
  console.log("🎉 EXPORTAÇÃO CONCLUÍDA COM SUCESSO!");
  console.log("=======================================================");
  console.log(`📦 Coleção / Tabela: "categories"`);
  console.log(`➕ Categorias inseridas (novas): ${totalUpserted}`);
  console.log(`🔄 Categorias atualizadas: ${totalModified}`);
  console.log(`📊 Total de registros na tabela "categories": ${totalInCollection}`);
  console.log("=======================================================\n");

  // Exibir amostra no console
  const sample = await CategoryModel.find({}).limit(5).lean();
  console.log("🔍 Amostra dos registros na tabela `categories`:");
  sample.forEach((cat) => {
    console.log(`  - [${cat.categoryId}] ${cat.label} (Cor: ${cat.color}, Ícone: ${cat.icon || 'N/A'}, User: ${cat.userId})`);
  });

  await mongoose.disconnect();
  console.log("\n🔌 Conexão com o banco finalizada.");
}

// Executar quando chamado diretamente
if (import.meta.url.endsWith(process.argv[1]?.replace(/\\/g, "/") || "")) {
  exportCategoriesToDB().catch((err) => {
    console.error("❌ Erro fatal durante a exportação:", err);
    process.exit(1);
  });
}
