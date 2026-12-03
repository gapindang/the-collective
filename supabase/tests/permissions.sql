-- Run as database owner against a disposable Supabase development database.
-- Every fixture and change rolls back. No pgTAP dependency.
begin;
create function pg_temp.assert_true(value boolean,message text) returns void language plpgsql as $$begin if not coalesce(value,false) then raise exception 'FAIL: %',message;end if;raise notice 'PASS: %',message;end;$$;
insert into auth.users(id,email) values('a0000000-0000-4000-8000-000000000001','collective-test-a@example.com'),('a0000000-0000-4000-8000-000000000002','collective-test-b@example.com'),('a0000000-0000-4000-8000-000000000003','collective-test-admin@example.com');
insert into public.profiles(id,full_name,username,role) values('a0000000-0000-4000-8000-000000000001','Test A','collective_test_a','member'),('a0000000-0000-4000-8000-000000000002','Test B','collective_test_b','member'),('a0000000-0000-4000-8000-000000000003','Test Admin','collective_test_admin','admin');
insert into public.projects(id,title,slug,description,project_url,platform,created_by,status) values
('b0000000-0000-4000-8000-000000000001','Published test','test-public-fixture','A public project with enough description.','https://example.com','Website','a0000000-0000-4000-8000-000000000001','published'),
('b0000000-0000-4000-8000-000000000002','Draft test A','test-draft-a-fixture','A private draft with enough description.','https://example.com','Website','a0000000-0000-4000-8000-000000000001','draft'),
('b0000000-0000-4000-8000-000000000003','Draft test B','test-draft-b-fixture','Another private draft with description.','https://example.com','Website','a0000000-0000-4000-8000-000000000002','draft');
insert into public.project_images(project_id,image_url,alt_text) values('b0000000-0000-4000-8000-000000000002','https://example.com/draft.jpg','Private draft image');
insert into storage.objects(bucket_id,name) values
('project-media','a0000000-0000-4000-8000-000000000001/b0000000-0000-4000-8000-000000000001/c0000000-0000-4000-8000-000000000001.webp'),
('project-media','a0000000-0000-4000-8000-000000000001/b0000000-0000-4000-8000-000000000002/c0000000-0000-4000-8000-000000000002.webp');

set local role anon;
select pg_temp.assert_true((select count(*)=1 from public.projects where id::text like 'b0000000-%'),'anonymous sees published work only');
select pg_temp.assert_true((select count(*)=0 from public.project_images where project_id='b0000000-0000-4000-8000-000000000002'),'draft gallery records are hidden');
select pg_temp.assert_true((select count(*)=1 from storage.objects where name like 'a0000000-%'),'public storage reads exclude draft images');
select pg_temp.assert_true(not has_function_privilege('anon','public.save_project(uuid,jsonb,text[],jsonb,jsonb)','execute'),'anonymous cannot call save RPC');
select pg_temp.assert_true(not has_function_privilege('anon','public.record_project_view(uuid,text)','execute'),'view counter cannot be called directly with public credentials');
reset role;
set local request.jwt.claim.sub='a0000000-0000-4000-8000-000000000001';
set local request.jwt.claim.role='authenticated';
set local role authenticated;
select pg_temp.assert_true((select count(*)=2 from public.projects where id::text like 'b0000000-%'),'member sees own draft plus published work');
with changed as(update public.projects set title='Attempted change' where id='b0000000-0000-4000-8000-000000000003' returning id) select pg_temp.assert_true((select count(*)=0 from changed),'member cannot edit another creator’s draft');
with changed as(delete from public.projects where id='b0000000-0000-4000-8000-000000000003' returning id) select pg_temp.assert_true((select count(*)=0 from changed),'member cannot delete another creator’s draft');
do $$begin begin update public.projects set is_featured=true where id='b0000000-0000-4000-8000-000000000002';raise exception 'FAIL: feature mutation was allowed';exception when others then if sqlerrm='FAIL: feature mutation was allowed' then raise;end if;raise notice 'PASS: member cannot feature work';end;end;$$;
do $$begin begin update public.profiles set role='admin' where id='a0000000-0000-4000-8000-000000000001';raise exception 'FAIL: role escalation was allowed';exception when insufficient_privilege then raise notice 'PASS: member cannot escalate role';end;end;$$;
select pg_temp.assert_true((select count(*)=2 from storage.objects where name like 'a0000000-%'),'owner can read own public and draft images');
select public.save_project('b0000000-0000-4000-8000-000000000004','{"title":"Atomic saved project","slug":"atomic-save","description":"A new project saved with all of its related records.","project_url":"https://example.com/new","platform":"Website","status":"draft"}'::jsonb,array['Test tag'],'[{"user_id":"a0000000-0000-4000-8000-000000000002","contribution_role":"Designer"}]','[{"image_url":"https://example.com/a.webp","alt_text":"A test image"}]');
select pg_temp.assert_true((select count(*)=1 from public.project_tags where project_id='b0000000-0000-4000-8000-000000000004') and (select count(*)=1 from public.project_collaborators where project_id='b0000000-0000-4000-8000-000000000004') and (select count(*)=1 from public.project_images where project_id='b0000000-0000-4000-8000-000000000004'),'save RPC persists all related records');
do $$begin begin perform public.save_project('b0000000-0000-4000-8000-000000000004','{"title":"Must roll back","description":"A failed change must not modify the existing project.","project_url":"https://example.com/new","platform":"Website","status":"draft"}'::jsonb,array['Test tag'],'[]','[{"image_url":"https://example.com/a.webp","alt_text":""}]');raise exception 'FAIL: invalid save succeeded';exception when check_violation then raise notice 'PASS: invalid related data is rejected';end;end;$$;
select pg_temp.assert_true((select title='Atomic saved project' from public.projects where id='b0000000-0000-4000-8000-000000000004'),'failed save rolls back the complete transaction');
reset role;
set local request.jwt.claim.sub='a0000000-0000-4000-8000-000000000003';
set local role authenticated;
select pg_temp.assert_true((select count(*)=4 from public.projects where id::text like 'b0000000-%'),'administrator sees every fixture project');
select public.set_member_role('a0000000-0000-4000-8000-000000000002','admin');
select pg_temp.assert_true((select role='admin' from public.profiles where id='a0000000-0000-4000-8000-000000000002'),'administrator can promote a member');
select public.set_member_role('a0000000-0000-4000-8000-000000000002','member');
reset role;
set local request.jwt.claim.sub='';
set local request.jwt.claim.role='service_role';
set local role service_role;
select public.record_project_view('b0000000-0000-4000-8000-000000000001',repeat('a',64));
select public.record_project_view('b0000000-0000-4000-8000-000000000001',repeat('a',64));
reset role;
select pg_temp.assert_true((select view_count=1 from public.projects where id='b0000000-0000-4000-8000-000000000001'),'view counter deduplicates repeated visitors');
rollback;
