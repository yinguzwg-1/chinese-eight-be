create extension if not exists postgis;

create table if not exists users (
  id serial primary key,
  wx_openid varchar(64) unique not null,
  wx_unionid varchar(64),
  nickname varchar(32),
  avatar_url text,
  gender varchar(10) not null default 'unknown',
  gender_visible boolean not null default false,
  level varchar(20) not null default 'beginner',
  degree varchar(20),
  school varchar(100),
  major varchar(100),
  school_visible boolean not null default false,
  smoking varchar(10) not null default 'never',
  preferred_areas text[],
  preferred_times text[],
  wechat_id varchar(64),
  wechat_verified boolean not null default false,
  phone varchar(20),
  credit_score integer not null default 80,
  games_completed integer not null default 0,
  no_show_count integer not null default 0,
  location_change_count integer not null default 0,
  last_location_point geography(point, 4326),
  last_location_city varchar(50),
  last_location_at timestamp with time zone,
  profile_complete boolean not null default false,
  agreed_terms boolean not null default true,
  status varchar(20) not null default 'active',
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists games (
  id serial primary key,
  creator_id integer not null references users(id),
  start_time timestamp with time zone not null,
  confirm_deadline timestamp with time zone not null,
  location_mode varchar(20) not null default 'negotiable',
  location_text varchar(200),
  location_point geography(point, 4326),
  allow_location_change boolean not null default true,
  fee_mode varchar(20) not null default 'aa',
  creator_level_snapshot varchar(20) not null default 'beginner',
  accept_beginners boolean not null default true,
  smoking_rule varchar(20) not null default 'no_smoking',
  same_school_priority boolean not null default false,
  wechat_verified_priority boolean not null default true,
  wechat_confirm_required boolean not null default true,
  expire_minutes integer not null default 30,
  matched_user_id integer references users(id),
  matched_at timestamp with time zone,
  status varchar(20) not null default 'draft',
  published_at timestamp with time zone,
  completed_at timestamp with time zone,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists game_applications (
  id serial primary key,
  game_id integer not null references games(id),
  applicant_id integer not null references users(id),
  status varchar(20) not null default 'pending',
  applied_at timestamp with time zone not null default now(),
  responded_at timestamp with time zone,
  application_expire_at timestamp with time zone,
  wechat_confirm_due_at timestamp with time zone,
  reject_reason text,
  unique(game_id, applicant_id)
);

create table if not exists contact_reveals (
  id serial primary key,
  game_id integer not null references games(id),
  viewer_id integer not null references users(id),
  target_id integer not null references users(id),
  reveal_type varchar(20) not null default 'wechat',
  revealed_at timestamp with time zone not null default now(),
  expires_at timestamp with time zone,
  unique(game_id, viewer_id, target_id, reveal_type)
);

create index if not exists idx_games_status_start on games(status, start_time);
create index if not exists idx_games_creator on games(creator_id);
create index if not exists idx_games_matched_user on games(matched_user_id);
create index if not exists idx_games_location on games using gist(location_point);
create index if not exists idx_users_location on users using gist(last_location_point);
create index if not exists idx_applications_game on game_applications(game_id);
create index if not exists idx_applications_applicant on game_applications(applicant_id);
