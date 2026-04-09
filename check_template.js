const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

async function checkTemplate() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .eq('id', 'e71ae95f-c59b-489b-b6f7-132e4867d280')
    .single();

  if (error) {
    console.error('Error fetching template:', error);
    process.exit(1);
  }

  const result = {
    title: data.title,
    config: data.config,
    master_json: data.master_json
  };

  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

checkTemplate();
