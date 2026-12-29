import { readDb } from "../src/lib/store/db";

/**
 * Crea el archivo de demo si no existe y muestra un resumen.
 * Uso: pnpm db:seed
 */
async function main() {
  const db = await readDb();
  console.log("Demo lista.");
  console.log(`  Clínica:   ${db.clinic.name}`);
  console.log(`  Usuarios:  ${db.users.length}`);
  console.log(`  Pacientes: ${db.patients.length}`);
  console.log(`  Citas:     ${db.appointments.length}`);
  console.log(`  Movimientos: ${db.ledgerEntries.length}`);
  console.log(`  Mensajes:  ${db.whatsappMessages.length}`);
  console.log("");
  console.log("Accesos:");
  console.log("  admin@demo.mx / demo123");
  console.log("  recepcion@demo.mx / demo123");
}

main().catch((error) => {
  console.error("No se pudo generar la demo:", error);
  process.exit(1);
});
