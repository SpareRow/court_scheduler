-- Local dev seed data: 6 courts (2 support 90-minute bookings) + club settings.

insert into club_settings (id) values (true);

insert into courts (name, sort_order) values
  ('Court 1', 1),
  ('Court 2', 2),
  ('Court 3', 3),
  ('Court 4', 4),
  ('Court 5', 5),
  ('Court 6', 6);

insert into court_durations (court_id, duration_minutes)
  select id, d.duration_minutes
  from courts, unnest(array[60, 120]) as d(duration_minutes);

-- Court 1 and Court 2 are the two designated 90-minute courts.
insert into court_durations (court_id, duration_minutes)
  select id, 90 from courts where name in ('Court 1', 'Court 2');
