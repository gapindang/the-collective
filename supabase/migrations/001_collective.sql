-- Apply once in a new Supabase project. All application objects live in public.
begin;
create extension if not exists pgcrypto;

create function public.valid_http(value text) returns boolean language sql immutable set search_path='' as $$
  select value is null or (length(value)<=2048 and value ~ '^https?://[^/@[:space:]]+([/?#].*)?$' and value !~ '[[:cntrl:]]');
$$;
create function public.valid_socials(value jsonb) returns boolean language sql immutable set search_path='' as $$
  select jsonb_typeof(value)='object' and (select count(*)<=8 and coalesce(bool_and(jsonb_typeof(v)='string' and public.valid_http(v#>>'{}')),true) from jsonb_each(value) e(k,v));
$$;
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check(length(full_name) between 2 and 80),
  username text not null unique check(username ~ '^[a-z0-9_-]{3,40}$'),
  avatar_url text check(public.valid_http(avatar_url)), role text not null default 'member' check(role in ('member','admin')),
  specialization text not null default '' check(length(specialization)<=100), bio text not null default '' check(length(bio)<=1000),
  social_links jsonb not null default '{}' check(public.valid_socials(social_links)),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.categories(id uuid primary key default gen_random_uuid(),name text not null unique check(length(name) between 2 and 60),slug text not null unique check(slug ~ '^[a-z0-9-]+$'),description text not null default '',created_at timestamptz not null default now());
create table public.projects (
  id uuid primary key default gen_random_uuid(), title text not null check(length(title) between 3 and 120),
  slug text not null unique check(slug ~ '^[a-z0-9-]+$' and length(slug)<=140), description text not null check(length(description) between 20 and 10000),
  project_url text not null check(public.valid_http(project_url)),thumbnail_url text check(public.valid_http(thumbnail_url)),
  platform text not null check(platform in ('Figma','Canva','GitHub','Behance','Dribbble','YouTube','Google Drive','Notion','Vercel','Website')),
  category_id uuid references public.categories(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'draft' check(status in ('draft','published','archived')),
  is_featured boolean not null default false,view_count bigint not null default 0 check(view_count>=0),
  completed_at date,published_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.tags(id uuid primary key default gen_random_uuid(),name text not null check(length(name) between 1 and 30),slug text not null unique);
create table public.project_tags(project_id uuid not null references public.projects(id) on delete cascade,tag_id uuid not null references public.tags(id) on delete cascade,primary key(project_id,tag_id));
create table public.project_collaborators(project_id uuid not null references public.projects(id) on delete cascade,user_id uuid not null references public.profiles(id) on delete cascade,contribution_role text not null default 'Collaborator' check(length(contribution_role)<=80),primary key(project_id,user_id));
create table public.project_images(id uuid primary key default gen_random_uuid(),project_id uuid not null references public.projects(id) on delete cascade,image_url text not null check(public.valid_http(image_url)),alt_text text not null check(length(alt_text) between 1 and 200),sort_order int not null default 0 check(sort_order between 0 and 7),created_at timestamptz not null default now(),unique(project_id,sort_order));
create table public.site_settings(id int primary key default 1 check(id=1),site_name text not null check(length(site_name) between 2 and 60),tagline text not null check(length(tagline) between 2 and 100),logo_url text check(public.valid_http(logo_url)),about_description text not null default '' check(length(about_description)<=3000),contact_email text not null default '',social_links jsonb not null default '{}' check(public.valid_socials(social_links)),updated_at timestamptz not null default now());
create table public.team_invitations(email text primary key check(email=lower(email)),invited_by uuid references public.profiles(id) on delete set null,created_at timestamptz not null default now(),accepted_at timestamptz);
create table public.member_rate_limits(user_id uuid not null references public.profiles(id) on delete cascade,action text not null,window_start timestamptz not null default now(),requests int not null default 0,primary key(user_id,action));
create table public.project_view_events(project_id uuid not null references public.projects(id) on delete cascade,visitor text not null,viewed_on date not null default current_date,primary key(project_id,visitor,viewed_on));
create index projects_public_order on public.projects(status,published_at desc);
create index projects_owner on public.projects(created_by,created_at desc);
create index projects_category on public.projects(category_id);
create index project_tags_tag on public.project_tags(tag_id);
create index collaborators_user on public.project_collaborators(user_id);
create index project_images_project on public.project_images(project_id);
create index project_search on public.projects using gin(to_tsvector('simple',title||' '||description));

create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;
create function public.is_member() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=auth.uid()); $$;
create function public.can_read_project(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.projects p where p.id=p_id and (p.status='published' or p.created_by=auth.uid() or public.is_admin())); $$;
create function public.can_edit_project(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.projects p where p.id=p_id and (p.created_by=auth.uid() or public.is_admin())); $$;
create function public.touch_updated_at() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now();return new;end; $$;
create trigger profiles_updated before update on public.profiles for each row execute function public.touch_updated_at();
create trigger settings_updated before update on public.site_settings for each row execute function public.touch_updated_at();
create function public.guard_profile() returns trigger language plpgsql security definer set search_path='' as $$ begin
  if new.id<>old.id or new.created_at<>old.created_at then raise exception 'Immutable profile fields';end if;
  if new.role<>old.role and auth.uid() is not null and not public.is_admin() and coalesce(auth.role(),'')<>'service_role' then raise exception 'Role changes require an administrator';end if;
  return new;
end; $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile();
create function public.guard_project() returns trigger language plpgsql security definer set search_path='' as $$ begin
  if TG_OP='INSERT' then
    if coalesce(auth.role(),'')<>'service_role' and auth.uid() is not null then
      if not public.is_member() or (new.created_by<>auth.uid() and not public.is_admin()) then raise exception 'Not authorized';end if;
      if not public.is_admin() and (new.is_featured or new.view_count<>0) then raise exception 'Restricted project fields';end if;
    end if;
  else
    if new.id<>old.id or new.created_by<>old.created_by or new.created_at<>old.created_at or new.slug<>old.slug then raise exception 'Immutable project fields';end if;
    if new.is_featured<>old.is_featured and not public.is_admin() and coalesce(auth.role(),'')<>'service_role' then raise exception 'Only administrators may feature work';end if;
    if new.view_count<>old.view_count and auth.uid() is not null and coalesce(auth.role(),'')<>'service_role' then raise exception 'View counts are server managed';end if;
  end if;
  if new.status='published' then new.published_at=case when TG_OP='INSERT' then now() else coalesce(old.published_at,now()) end;
  elsif TG_OP='UPDATE' then new.published_at=old.published_at;else new.published_at=null;end if;
  if TG_OP='UPDATE' and new.view_count<>old.view_count then new.updated_at=old.updated_at;else new.updated_at=now();end if;return new;
end; $$;
create trigger projects_guard before insert or update on public.projects for each row execute function public.guard_project();

-- Auth users receive publishing access only after an administrator invitation.
create function public.handle_invited_user() returns trigger language plpgsql security definer set search_path='' as $$ begin
  if exists(select 1 from public.team_invitations where email=lower(new.email) and accepted_at is null) then
    insert into public.profiles(id,full_name,username) values(new.id,left(case when length(coalesce(new.raw_user_meta_data->>'full_name',''))>=2 then new.raw_user_meta_data->>'full_name' when length(split_part(new.email,'@',1))>=2 then split_part(new.email,'@',1) else 'New maker' end,80),'maker_'||replace(new.id::text,'-',''));
    update public.team_invitations set accepted_at=now() where email=lower(new.email);
  end if;return new;
end; $$;
create trigger collective_invited_user after insert on auth.users for each row execute function public.handle_invited_user();

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.project_tags enable row level security;
alter table public.project_collaborators enable row level security;
alter table public.project_images enable row level security;
alter table public.site_settings enable row level security;
alter table public.team_invitations enable row level security;
alter table public.member_rate_limits enable row level security;
alter table public.project_view_events enable row level security;

create policy profiles_read on public.profiles for select to anon,authenticated using(true);
create policy profiles_edit on public.profiles for update to authenticated using(id=auth.uid() or public.is_admin()) with check(id=auth.uid() or public.is_admin());
create policy projects_read on public.projects for select to anon,authenticated using(status='published' or created_by=auth.uid() or public.is_admin());
create policy projects_create on public.projects for insert to authenticated with check(public.is_member() and (created_by=auth.uid() or public.is_admin()));
create policy projects_edit on public.projects for update to authenticated using(public.can_edit_project(id)) with check(public.can_edit_project(id));
create policy projects_delete on public.projects for delete to authenticated using(public.can_edit_project(id));
create policy categories_read on public.categories for select to anon,authenticated using(true);
create policy categories_manage on public.categories for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy tags_read on public.tags for select to anon,authenticated using(exists(select 1 from public.project_tags pt where pt.tag_id=tags.id and public.can_read_project(pt.project_id)));
create policy project_tags_read on public.project_tags for select to anon,authenticated using(public.can_read_project(project_id));
create policy collaborators_read on public.project_collaborators for select to anon,authenticated using(public.can_read_project(project_id));
create policy images_read on public.project_images for select to anon,authenticated using(public.can_read_project(project_id));
create policy settings_read on public.site_settings for select to anon,authenticated using(true);
create policy settings_manage on public.site_settings for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy invitations_manage on public.team_invitations for all to authenticated using(public.is_admin()) with check(public.is_admin());

revoke all on public.profiles,public.projects,public.categories,public.tags,public.project_tags,public.project_collaborators,public.project_images,public.site_settings,public.team_invitations,public.member_rate_limits,public.project_view_events from anon,authenticated;
grant select on public.profiles,public.projects,public.categories,public.tags,public.project_tags,public.project_collaborators,public.project_images,public.site_settings to anon,authenticated;
grant update(full_name,username,avatar_url,specialization,bio,social_links) on public.profiles to authenticated;
grant insert,update,delete on public.projects,public.categories to authenticated;
grant update on public.site_settings to authenticated;
grant select,insert,update,delete on public.team_invitations to authenticated;

-- Atomic project save: the project, tags, collaborators and images succeed together.
create function public.save_project(p_id uuid,p_project jsonb,p_tags text[] default '{}',p_collaborators jsonb default '[]',p_images jsonb default '[]') returns jsonb language plpgsql security definer set search_path='' as $$
declare v_owner uuid;v_slug text;v_tag text;v_tag_id uuid;v_tag_slug text;v_image jsonb;v_collab jsonb;v_index int=0;
begin
  if not public.is_member() then raise exception 'Team membership required';end if;
  select created_by,slug into v_owner,v_slug from public.projects where id=p_id for update;
  if v_owner is not null and v_owner<>auth.uid() and not public.is_admin() then raise exception 'Not your project';end if;
  if coalesce(array_length(p_tags,1),0)>10 or jsonb_typeof(p_images)<>'array' or jsonb_array_length(p_images)>8 or jsonb_typeof(p_collaborators)<>'array' or jsonb_array_length(p_collaborators)>20 then raise exception 'Too many related records';end if;
  if v_owner is null then
    v_slug=left(regexp_replace(lower(p_project->>'slug'),'[^a-z0-9-]','','g'),90)||'-'||left(p_id::text,8);
    insert into public.projects(id,title,slug,description,project_url,thumbnail_url,platform,category_id,created_by,status,completed_at)
      values(p_id,p_project->>'title',v_slug,p_project->>'description',p_project->>'project_url',nullif(p_project->>'thumbnail_url',''),p_project->>'platform',(p_project->>'category_id')::uuid,auth.uid(),p_project->>'status',(p_project->>'completed_at')::date);
  else
    update public.projects set title=p_project->>'title',description=p_project->>'description',project_url=p_project->>'project_url',thumbnail_url=nullif(p_project->>'thumbnail_url',''),platform=p_project->>'platform',category_id=(p_project->>'category_id')::uuid,status=p_project->>'status',completed_at=(p_project->>'completed_at')::date where id=p_id;
  end if;
  delete from public.project_tags where project_id=p_id;
  foreach v_tag in array p_tags loop
    if length(trim(v_tag)) not between 1 and 30 then raise exception 'Invalid tag';end if;
    v_tag_slug=lower(trim(v_tag));
    insert into public.tags(name,slug) values(trim(v_tag),v_tag_slug) on conflict(slug) do update set slug=excluded.slug returning id into v_tag_id;
    insert into public.project_tags(project_id,tag_id) values(p_id,v_tag_id) on conflict do nothing;
  end loop;
  delete from public.project_collaborators where project_id=p_id;
  for v_collab in select value from jsonb_array_elements(p_collaborators) loop
    insert into public.project_collaborators(project_id,user_id,contribution_role) values(p_id,(v_collab->>'user_id')::uuid,coalesce(v_collab->>'contribution_role','Collaborator'));
  end loop;
  delete from public.project_images where project_id=p_id;
  for v_image in select value from jsonb_array_elements(p_images) loop
    insert into public.project_images(project_id,image_url,alt_text,sort_order) values(p_id,v_image->>'image_url',v_image->>'alt_text',v_index);v_index=v_index+1;
  end loop;
  return jsonb_build_object('id',p_id,'slug',v_slug);
end; $$;
create function public.set_member_role(p_id uuid,p_role text) returns void language plpgsql security definer set search_path='' as $$ begin
  if not public.is_admin() or p_role not in ('admin','member') then raise exception 'Administrator required';end if;
  perform pg_advisory_xact_lock(hashtext('collective_roles'));
  if p_role='member' and exists(select 1 from public.profiles where id=p_id and role='admin') and (select count(*) from public.profiles where role='admin')<=1 then raise exception 'Keep at least one administrator';end if;
  update public.profiles set role=p_role where id=p_id;if not found then raise exception 'Member not found';end if;
end; $$;
create function public.consume_member_limit(action_name text) returns void language plpgsql security definer set search_path='' as $$
declare v_count int;v_max int;
begin
  if not public.is_member() then raise exception 'Member required';end if;
  v_max=case action_name when 'metadata' then 12 when 'upload' then 20 when 'invite' then 5 else 0 end;
  if v_max=0 or (action_name='invite' and not public.is_admin()) then raise exception 'Action denied';end if;
  insert into public.member_rate_limits(user_id,action,window_start,requests) values(auth.uid(),action_name,now(),1)
  on conflict(user_id,action) do update set requests=case when public.member_rate_limits.window_start<now()-interval '1 minute' then 1 else public.member_rate_limits.requests+1 end,window_start=case when public.member_rate_limits.window_start<now()-interval '1 minute' then now() else public.member_rate_limits.window_start end returning requests into v_count;
  if v_count>v_max then raise exception 'Rate limit reached. Wait one minute.';end if;
end; $$;
create function public.record_project_view(p_id uuid,p_visitor text) returns void language plpgsql security definer set search_path='' as $$ begin
  if length(p_visitor)<>64 then return;end if;
  insert into public.project_view_events(project_id,visitor) select p_id,p_visitor where exists(select 1 from public.projects where id=p_id and status='published') on conflict do nothing;
  if found then update public.projects set view_count=view_count+1 where id=p_id and status='published';end if;
  delete from public.project_view_events where viewed_on<current_date-7;
end; $$;

-- PostgreSQL grants new functions to PUBLIC by default. Lock every exposed RPC down.
revoke all on function public.save_project(uuid,jsonb,text[],jsonb,jsonb),public.set_member_role(uuid,text),public.consume_member_limit(text),public.record_project_view(uuid,text) from public,anon,authenticated;
grant execute on function public.save_project(uuid,jsonb,text[],jsonb,jsonb),public.set_member_role(uuid,text),public.consume_member_limit(text) to authenticated;
grant execute on function public.record_project_view(uuid,text) to service_role;
revoke all on function public.handle_invited_user(),public.guard_project(),public.guard_profile(),public.touch_updated_at() from public,anon,authenticated;

-- Images are private at rest. Public reads require a currently published parent.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('project-media','project-media',false,5242880,array['image/webp']) on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/webp'];
create policy collective_media_read on storage.objects for select to anon,authenticated using(bucket_id='project-media' and (
  (storage.foldername(name))[1]=auth.uid()::text or public.is_admin() or exists(select 1 from public.projects p where p.id::text=(storage.foldername(name))[2] and p.created_by::text=(storage.foldername(name))[1] and p.status='published')
));
create policy collective_media_insert on storage.objects for insert to authenticated with check(bucket_id='project-media' and public.is_member() and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}/[a-f0-9-]{36}\.webp$' and ((storage.foldername(name))[1]=auth.uid()::text or (public.is_admin() and exists(select 1 from public.projects p where p.id::text=(storage.foldername(name))[2] and p.created_by::text=(storage.foldername(name))[1]))));
create policy collective_media_delete on storage.objects for delete to authenticated using(bucket_id='project-media' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));

insert into public.site_settings(id,site_name,tagline,about_description) values(1,'THE COLLECTIVE','One team. Many ideas.','We’re a collective of designers, developers, and curious thinkers. Different perspectives. Shared ambition. This is where our ideas come together — and go out into the world.');
insert into public.categories(name,slug) values('UI/UX Design','ui-ux'),('Web Development','web-development'),('Graphic Design','graphic-design'),('Motion','motion'),('Game Development','game-development'),('Educational Media','educational-media');
commit;
