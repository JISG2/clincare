import { resetDb } from "../src/lib/store/db";

/**
 * Regenera por completo los datos ficticios del demo.
 * Uso: pnpm db:reset
 */
async function main() {
  const db = await resetDb();
  console.log("Datos de demostración restaurados.");
  console.log(`  Clínica:   ${db.clinic.name}`);
  console.log(`  Pacientes: ${db.patients.length}`);
  console.log(`  Citas:     ${db.appointments.length}`);
  console.log(`  Movimientos: ${db.ledgerEntries.length}`);
}

main().catch((error) => {
  console.error("No se pudo restaurar la demo:", error);
  process.exit(1);
});
