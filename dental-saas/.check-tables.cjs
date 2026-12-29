const { createClient } = require('@supabase/supabase-js');

// Usar las keys que ya tenemos en .env.example
const supabase = createClient(
  'https://yqjjfzmobpcsrpxbbelf.supabase.co',
  'sb_publishable_J7MaV0a4wfWVgGiyXonaBg_1UCfAvps'
);

async function main() {
  console.log('🔍 Verificando tablas en Supabase...\n');
  
  // 1. Contar tablas
  const { count, error: e1 } = await supabase.from('clinics').select('*', { count: 'exact', head: true });
  console.log('1. Query a "clinics":', e1 ? 'Error: ' + e1.message : 'OK - ' + (count || 0) + ' rows');
  
  // 2. Ver tablas del schema
  const { error: e2 } = await supabase.rpc('rpc_open_cash', { p_amount_cents: 0 });
  console.log('2. RPC rpc_open_cash:', e2 ? 'Error: ' + e2.message : 'OK');
  
  // 3. Intentar obtener un paciente (prueba RLS)
  const { data: patients, error: e3 } = await supabase.from('patients').select('*').limit(1);
  console.log('3. Query patients:', e3 ? 'Error: ' + e3.message : 'OK - ' + (patients ? patients.length + ' rows' : 'null'));
  
  // 4. Ver tablas vía información schema
  console.log('\n📊 Si quieres ver todas las tablas en el SQL Editor de Supabase, ejecuta esta consulta SQL:');
  console.log('```sql');
  console.log('SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = \'public\' ORDER BY table_name;');
  console.log('```');
}

main();
