-- One-time hosted schema setup. Only coarse office status is public.
create table public.office_agent_status (
  agent_id text primary key check (agent_id in ('jonatan','official','social','compare','plan','qa')),
  display_name text not null check (char_length(display_name) between 1 and 40),
  role text not null check (char_length(role) between 1 and 60),
  status text not null default 'idle' check (status in ('idle','working','reviewing','completed','blocked','offline')),
  stage text not null default 'Available' check (stage in ('Available','Coordinating','Researching','Comparing','Planning','Quality checking','Editing','Verifying','Task complete','Waiting','Offline','Paused','Building office')),
  task_label text not null default '' check (char_length(task_label) <= 120),
  updated_at timestamptz not null default now()
);
alter table public.office_agent_status enable row level security;
revoke all on table public.office_agent_status from public, anon, authenticated;
grant select on table public.office_agent_status to anon, authenticated;
create policy "Read public office status" on public.office_agent_status for select to anon, authenticated using (true);
alter publication supabase_realtime add table public.office_agent_status;
insert into public.office_agent_status (agent_id,display_name,role,status,stage) values
('jonatan','Jonatan','Office manager','idle','Available'),
('official','Atlas','Official sources','idle','Available'),
('social','Mira','Social announcements','idle','Available'),
('compare','Compass','Data comparison','idle','Available'),
('plan','Nova','Edit planning','idle','Available'),
('qa','Sage','Quality assurance','idle','Available');
