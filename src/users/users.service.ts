import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpsertUserDto } from './dto/upsert-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  async upsertByWechat(dto: UpsertUserDto) {
    const result = await this.db.query(
      `
      insert into users (
        wx_openid, wx_unionid, nickname, avatar_url, gender, gender_visible, level,
        agreed_terms, profile_complete
      )
      values ($1, $2, $3, $4, $5, $6, $7, true, false)
      on conflict (wx_openid)
      do update set
        wx_unionid = coalesce(excluded.wx_unionid, users.wx_unionid),
        nickname = coalesce(excluded.nickname, users.nickname),
        avatar_url = coalesce(excluded.avatar_url, users.avatar_url),
        gender = coalesce(excluded.gender, users.gender),
        gender_visible = excluded.gender_visible,
        level = coalesce(excluded.level, users.level),
        updated_at = now()
      returning *
      `,
      [
        dto.wxOpenid,
        dto.wxUnionid ?? null,
        dto.nickname ?? null,
        dto.avatarUrl ?? null,
        dto.gender ?? 'unknown',
        dto.genderVisible ?? false,
        dto.level ?? 'beginner',
      ],
    );

    return result.rows[0];
  }

  async findById(id: number) {
    const result = await this.db.query('select * from users where id = $1', [id]);
    const user = result.rows[0];
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateProfile(id: number, dto: UpdateProfileDto) {
    const hasLocation = dto.latitude !== undefined && dto.longitude !== undefined;
    const profileComplete = Boolean(dto.nickname && dto.wechatId);

    const result = await this.db.query(
      `
      update users set
        nickname = coalesce($2, nickname),
        avatar_url = coalesce($3, avatar_url),
        gender = coalesce($4, gender),
        gender_visible = coalesce($5, gender_visible),
        level = coalesce($6, level),
        degree = coalesce($7, degree),
        school = coalesce($8, school),
        major = coalesce($9, major),
        school_visible = coalesce($10, school_visible),
        smoking = coalesce($11, smoking),
        preferred_areas = coalesce($12, preferred_areas),
        preferred_times = coalesce($13, preferred_times),
        wechat_id = coalesce($14, wechat_id),
        phone = coalesce($15, phone),
        last_location_point = case
          when $16::boolean then ST_SetSRID(ST_MakePoint($18::double precision, $17::double precision), 4326)::geography
          else last_location_point
        end,
        last_location_city = coalesce($19, last_location_city),
        last_location_at = case when $16::boolean then now() else last_location_at end,
        profile_complete = profile_complete or $20,
        updated_at = now()
      where id = $1
      returning *
      `,
      [
        id,
        dto.nickname ?? null,
        dto.avatarUrl ?? null,
        dto.gender ?? null,
        dto.genderVisible ?? null,
        dto.level ?? null,
        dto.degree ?? null,
        dto.school ?? null,
        dto.major ?? null,
        dto.schoolVisible ?? null,
        dto.smoking ?? null,
        dto.preferredAreas ?? null,
        dto.preferredTimes ?? null,
        dto.wechatId ?? null,
        dto.phone ?? null,
        hasLocation,
        dto.latitude ?? null,
        dto.longitude ?? null,
        dto.city ?? null,
        profileComplete,
      ],
    );

    const user = result.rows[0];
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async nearbyUsers(currentUserId: number, limit = 20) {
    const result = await this.db.query(
      `
      select u.id, u.nickname, u.avatar_url, u.level, u.smoking,
             u.preferred_areas, u.preferred_times, u.credit_score,
             u.wechat_verified, u.degree, u.games_completed,
             case when u.gender_visible then u.gender else 'unknown' end as gender,
             ST_Distance(u.last_location_point, me.last_location_point) as distance_meters
      from users u
      join users me on me.id = $1
      where u.id != $1
        and u.profile_complete = true
        and u.status = 'active'
        and u.last_location_point is not null
        and me.last_location_point is not null
      order by u.last_location_point <-> me.last_location_point,
               u.credit_score desc,
               u.games_completed desc
      limit $2
      `,
      [currentUserId, limit],
    );

    return result.rows;
  }
}
