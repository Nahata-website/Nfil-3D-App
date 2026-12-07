create extension if not exists pg_net;
select cron.schedule(
  'woo-sync-hourly',
  '0 * * * *',
  $job$
  select net.http_post(
    url := 'https://fkxgxmvqkgrecmflsrwm.supabase.co/functions/v1/woo-sync',
    headers := '{"Authorization":"Bearer sb_publishable_qc36EpE-pMjEe0GhjPxH6g_mDN1BpEP","Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $job$
);
