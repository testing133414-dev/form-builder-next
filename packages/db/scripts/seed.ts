import { seedThemes } from "./seed-themes";
import { seedForms } from "./seed-forms";

async function main() {
  console.log("🌱 Seeding FormCraft...\n");

  await seedThemes();
  console.log("");
  await seedForms();

  console.log("\n🎉 Seeding complete! FormCraft is ready to go.");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});

